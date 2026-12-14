# 🎓 GoLearnMe

> **Encuentra a alguien que te enseñe, gratis.**
> Plataforma altruista que conecta a personas que necesitan apoyo para estudiar con profesionales voluntarios de todo Chile.

🌐 **Demo en línea:** https://main.d3hb4loxtywx78.amplifyapp.com
⚙️ **API:** https://7tvhjqr7yc.execute-api.us-east-1.amazonaws.com/health

---

## 💡 El problema

En Chile, una clase particular cuesta entre $10.000 y $25.000 por hora. Para miles de estudiantes, trabajadores y adultos que quieren reconvertirse, eso es una barrera. Al mismo tiempo, hay profesores, ingenieros, abogados, músicos y médicos dispuestos a regalar una hora de su tiempo, pero no existe un lugar simple y confiable para encontrarse.

## ✅ La solución

**GoLearnMe** es una red de voluntariado educativo:

| Para quien busca ayuda (receptor) | Para quien quiere enseñar (voluntario) |
|---|---|
| Busca por **área profesional** (informática, medicina, abogacía, redes, finanzas, comercial, logística, teatro, matemáticas, idiomas, música y más) | Activa su perfil con profesión, **dónde trabaja**, temas y disponibilidad |
| Filtra por **región de Chile** y modalidad (online / presencial) | Decide cuándo y cómo ayudar, y puede pausar cuando quiera |
| Conversa por **chat directo** con el voluntario | Recibe mensajes y coordina la clase |
| Deja **comentarios** sobre la plataforma | Su correo nunca se muestra públicamente |

**Funcionalidades**
- Registro e inicio de sesión con **Amazon Cognito**; cada persona elige si es *voluntario* o *receptor*.
- Menú **hamburguesa desplegable hacia abajo** con Perfil, Voluntario, Mensajes, Configuración y un **carrusel de comentarios**.
- **Contador en vivo** de visitas, personas registradas, voluntarios activos y conexiones de ayuda.
- Búsqueda que **ignora tildes y mayúsculas** (`musica` encuentra *Música*).
- **Chat directo** con aviso de mensajes no leídos.
- Foto de perfil subida **directo del navegador a Amazon S3** con URL firmada.
- Diseño **responsive** (móvil, tablet, escritorio), en celeste y blanco con amarillo para destacar, y accesible (navegación con teclado, `aria-*`, `prefers-reduced-motion`).

---

## 🏗️ Arquitectura (100% serverless en AWS)

```mermaid
flowchart LR
    U[👤 Usuario<br/>navegador / móvil] -->|HTTPS| AMP[AWS Amplify Hosting<br/>React + Vite]
    U -->|SignUp / Login| COG[Amazon Cognito<br/>User Pool]
    COG -.->|Trigger Pre sign-up| LPS[AWS Lambda<br/>Java 21 · autoconfirma]
    U -->|REST + JWT| APIGW[Amazon API Gateway<br/>HTTP API]
    APIGW -->|Valida JWT| COG
    APIGW --> L[AWS Lambda<br/>Java 21 · ApiHandler]
    L --> DDB[(Amazon DynamoDB<br/>users · conversations<br/>messages · reviews · stats)]
    L -->|URL firmada| S3[(Amazon S3<br/>fotos de perfil)]
    U -->|PUT directo de la imagen| S3
    CFN[AWS CloudFormation<br/>infraestructura como código] -.-> APIGW & L & DDB & S3 & COG
    L --> CW[Amazon CloudWatch<br/>logs]
```

### Servicios de AWS utilizados

| Servicio | Uso en GoLearnMe | Por qué |
|---|---|---|
| **AWS Amplify Hosting** | Publica el frontend React con HTTPS y CDN global | URL pública sin administrar servidores; reglas de reescritura para la SPA |
| **Amazon API Gateway (HTTP API)** | 15 rutas REST, CORS y *throttling* | Más barato y rápido que REST API; **valida el JWT de Cognito sin escribir código** |
| **AWS Lambda (Java 21)** | Toda la lógica de negocio + trigger de Cognito | Paga solo por uso; escala de 0 a miles de peticiones |
| **Amazon Cognito** | Registro, login, cambio de contraseña y tokens JWT | Contraseñas nunca pasan por nuestro backend |
| **Amazon DynamoDB** | 5 tablas *on-demand* con índice secundario | Latencia de milisegundos, sin servidores, contadores atómicos |
| **Amazon S3** | Fotos de perfil | Subida directa desde el navegador con URL firmada (la Lambda no mueve bytes) |
| **AWS CloudFormation** | Toda la infraestructura en [`infra/template.yaml`](infra/template.yaml) | Reproducible con un solo comando |
| **Amazon CloudWatch** | Logs de las Lambdas | Monitoreo y depuración |

### Decisiones técnicas (innovación y eficiencia)

- **Costo ≈ $0 en reposo.** Sin EC2 ni bases de datos encendidas 24/7: Lambda, DynamoDB *on-demand* y Amplify cobran por uso. Para un proyecto altruista sin financiamiento, esto es clave.
- **Índice secundario disperso `byArea`.** Solo los voluntarios tienen el atributo `volunteerArea`, así que buscar "Música" es una *Query* directa sobre el índice y no un *Scan* de todos los usuarios. Pausar el voluntariado lo saca del índice automáticamente.
- **Seguridad en capas.** API Gateway rechaza tokens inválidos antes de invocar la Lambda (no se paga por peticiones no autenticadas); el backend verifica que solo los participantes lean un chat; los correos nunca salen en respuestas públicas.
- **Escrituras atómicas.** Abrir una conversación o enviar un mensaje actualiza la bandeja de ambas personas en una **transacción DynamoDB**; los contadores usan `ADD` atómico.
- **Java optimizado para Lambda.** Cliente HTTP liviano (`url-connection-client`), clientes del SDK reutilizados entre invocaciones y `TieredStopAtLevel=1` para reducir el arranque en frío.
- **Frontend sin SDK pesado.** La autenticación habla directo con la API JSON de Cognito (≈100 líneas, 0 dependencias), lo que da un bundle de 95 KB gzip.

### Modelo de datos (DynamoDB)

| Tabla | Clave | Contenido |
|---|---|---|
| `golearnme-users` | `userId` (sub de Cognito) · GSI `byArea(volunteerArea)` | Perfil, rol, área, profesión, lugar de trabajo, región |
| `golearnme-conversations` | `userId` + `conversationId` | Bandeja de entrada de cada persona (último mensaje, no leídos) |
| `golearnme-messages` | `conversationId` + `sk` (fecha#id) | Historial ordenado del chat |
| `golearnme-reviews` | `pk="REVIEW"` + `sk` (fecha#id) | Comentarios del carrusel |
| `golearnme-stats` | `id` | Contadores: visitas, usuarios, voluntarios, conexiones, mensajes |

### API REST

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/health` | — | Estado del servicio |
| GET | `/catalog` | — | Áreas, regiones y modalidades |
| GET | `/stats` · POST `/stats/visit` | — | Contadores de uso |
| GET | `/reviews` | — | Últimos comentarios |
| POST | `/reviews` | JWT | Publicar comentario |
| GET | `/volunteers?area=&region=&modality=&q=` | — | Buscar voluntarios |
| GET | `/volunteers/{id}` | — | Perfil público |
| GET / PUT | `/me` | JWT | Ver / editar mi perfil (incluye activar voluntariado) |
| POST | `/me/avatar` | JWT | URL firmada para subir foto a S3 |
| GET / POST | `/conversations` | JWT | Bandeja de entrada / abrir chat |
| GET / POST | `/conversations/{id}/messages` | JWT | Leer (con `?after=` incremental) / enviar mensaje |

---

## 📁 Estructura

```
GoLearnMe/
├── frontend/            React 19 + Vite + React Router
│   └── src/
│       ├── components/  Header (menú hamburguesa), carrusel, tarjetas, contador
│       ├── pages/       Inicio, Buscar, Perfil público, Registro, Perfil, Voluntario, Mensajes, Configuración
│       ├── context/     Sesión del usuario
│       └── lib/         Cliente API, Cognito, catálogo de áreas y regiones
├── backend/             Java 21 + Maven (AWS Lambda)
│   └── src/main/java/cl/golearnme/
│       ├── api/         ApiHandler (router), ApiException
│       ├── auth/        Claims de Cognito, trigger Pre sign-up
│       ├── service/     Usuarios, chat, comentarios, estadísticas, fotos
│       └── data/        Cliente DynamoDB y conversiones
├── infra/
│   ├── template.yaml        CloudFormation (toda la infraestructura)
│   ├── deploy-backend.sh    Compila y despliega el backend
│   ├── deploy-frontend.sh   Compila y publica en Amplify
│   └── seed.mjs             Datos de demostración
└── amplify.yml          Build de Amplify si se conecta el repositorio
```

---

## 🚀 Cómo ejecutarlo

**Requisitos:** Node 20+, Java 21, Maven 3.9, AWS CLI v2 y una cuenta AWS (probado en **AWS Academy Learner Lab**, que usa el rol `LabRole`).

```bash
# 1. Credenciales: en Learner Lab > AWS Details > AWS CLI, copiar a ~/.aws/credentials
export AWS_DEFAULT_REGION=us-east-1

# 2. Backend + infraestructura (Lambda, API Gateway, Cognito, DynamoDB, S3)
bash infra/deploy-backend.sh

# 3. (Opcional) Perfiles y comentarios de demostración
node infra/seed.mjs            # quitar: node infra/seed.mjs --remove

# 4. Frontend en Amplify (crea la app la primera vez e imprime la URL)
bash infra/deploy-frontend.sh
```

**Desarrollo local del frontend**

```bash
cd frontend
cp .env.example .env.local     # completar con las salidas del stack
npm install
npm run dev                    # http://localhost:5173
```

**Pruebas del backend:** `cd backend && mvn test`

---

## 🧪 Datos de demostración

Para que la demo muestre la plataforma con contenido, [`infra/seed.mjs`](infra/seed.mjs) carga **12 perfiles de voluntarios y 6 comentarios ficticios** (marcados con `demo: true` en DynamoDB). Los nombres y lugares de trabajo son inventados. Antes de un lanzamiento real se eliminan con `node infra/seed.mjs --remove`.

## 🔐 Seguridad

- Ninguna credencial está en el repositorio; los scripts usan las credenciales locales de AWS CLI.
- Contraseñas gestionadas por Cognito (mínimo 8 caracteres, minúscula y número).
- Rutas privadas protegidas por el autorizador JWT de API Gateway.
- *Throttling* en la API (50 req/s, ráfaga 100) para evitar abuso.
- Solo los participantes pueden leer una conversación; el correo nunca se expone.

## 🗺️ Próximos pasos

- Chat en tiempo real con **API Gateway WebSocket** (hoy se consulta cada 3 s solo por mensajes nuevos).
- Recomendación inteligente de voluntarios con **Amazon Bedrock** (no disponible en Learner Lab).
- Notificaciones por correo con **Amazon SES** y moderación de comentarios.
- Valoraciones por voluntario y verificación de títulos profesionales.

---

Hecho con 💙 para la hackathon · Proyecto sin fines de lucro
