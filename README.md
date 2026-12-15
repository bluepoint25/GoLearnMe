# 🌍 Let’s Study

> **Vamos a estudiar. Alguien en el mundo quiere enseñarte, gratis.**
> ONG digital que conecta a personas que necesitan aprender con voluntarios de cualquier país que hablen su idioma. Conversan por chat y se ven por videollamada.

🌐 **Demo en línea:** https://main.d3vw5m9exotasl.amplifyapp.com
⚙️ **API:** https://p8njrkrm6k.execute-api.us-east-1.amazonaws.com/health

> El proyecto nació como *GoLearnMe* (solo Chile). Los recursos de AWS mantienen el prefijo `golearnme-` para no recrear tablas ni usuarios.

---

## 💡 El problema

Una clase particular cuesta entre 10 y 30 dólares la hora. Para millones de estudiantes, trabajadores y migrantes eso es una barrera, y muchas veces el problema no es solo el dinero: **no hay nadie cerca que hable su idioma y sepa del tema**. Al mismo tiempo, en todo el mundo hay profesores, ingenieros, médicos y músicos dispuestos a regalar una hora a la semana.

## ✅ La solución

**Let’s Study** funciona como una ONG: cualquiera puede postular, pero **un equipo revisa y aprueba cada cuenta** antes de que pueda escribir a otras personas o aparecer en la búsqueda.

| Quien busca ayuda (estudiante) | Quien enseña (voluntario) |
|---|---|
| Al registrarse cuenta **qué quiere aprender, cuál es su problema y cuánto sabe** (nada, básico, intermedio, avanzado) | Cuenta su profesión, dónde trabaja, modalidad y **todos los idiomas que habla** |
| Elige su país **tocando el mapa del mundo** | Indica su país; aparece en el mapa cuando la ONG lo aprueba |
| Ve primero a voluntarios que **hablan su idioma** y luego a los de su país | Puede **pausar** su voluntariado cuando quiera |
| Chatea y hace la clase por **videollamada** dentro de la página | Ve qué necesita el estudiante antes de responder |

**Flujo de admisión (ONG)**

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: se registra y cuenta su necesidad / su perfil
    PENDIENTE --> APROBADO: el equipo ONG aprueba
    PENDIENTE --> RECHAZADO: el equipo ONG rechaza con una nota
    RECHAZADO --> PENDIENTE: corrige su perfil y lo reenvía
    APROBADO --> PENDIENTE: cambia de rol (estudiante ⇄ voluntario)
```

Mientras la cuenta está pendiente, la persona puede completar su perfil, pero **no puede abrir chats** y, si es voluntario, **no aparece en la búsqueda** (la API lo exige, no solo la interfaz).

**Accesibilidad e idiomas**
- Botones **A− / A+** que agrandan todo el texto (escala la tipografía raíz, sin romper el diseño).
- **Alto contraste**: fondo negro y texto blanco, con colores revisados para lectura.
- Interfaz en **español e inglés**; los nombres de 250 países y 24 idiomas (incluidos quechua, guaraní, mapudungun y criollo haitiano) se traducen con `Intl.DisplayNames` del navegador, sin descargar diccionarios.
- Navegación con teclado, enlace "saltar al contenido", `aria-*` y `prefers-reduced-motion`.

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
    L --> DDB[(Amazon DynamoDB<br/>users · conversations<br/>messages + señales con TTL<br/>reviews · stats)]
    COG -.->|grupo ong-admins| APIGW
    L -->|URL firmada| S3[(Amazon S3<br/>fotos de perfil)]
    U -->|PUT directo de la imagen| S3
    CFN[AWS CloudFormation<br/>infraestructura como código] -.-> APIGW & L & DDB & S3 & COG
    L --> CW[Amazon CloudWatch<br/>logs]
```

### Servicios de AWS utilizados

| Servicio | Uso en GoLearnMe | Por qué |
|---|---|---|
| **AWS Amplify Hosting** | Publica el frontend React con HTTPS y CDN global | URL pública sin administrar servidores; reglas de reescritura para la SPA |
| **Amazon API Gateway (HTTP API)** | 20 rutas REST, CORS y *throttling* | Más barato y rápido que REST API; **valida el JWT de Cognito sin escribir código** |
| **AWS Lambda (Java 21)** | Toda la lógica de negocio + trigger de Cognito | Paga solo por uso; escala de 0 a miles de peticiones |
| **Amazon Cognito** | Registro, login, tokens JWT y **grupo `ong-admins`** para el equipo que aprueba cuentas | Contraseñas nunca pasan por nuestro backend; el rol de administrador viaja firmado dentro del token |
| **Amazon DynamoDB** | 5 tablas *on-demand*, índice secundario y **TTL** | Latencia de milisegundos, contadores atómicos; las señales de videollamada se borran solas a los 10 minutos |
| **Amazon S3** | Fotos de perfil | Subida directa desde el navegador con URL firmada (la Lambda no mueve bytes) |
| **AWS IAM** | Rol propio de la Lambda con mínimo privilegio | Solo puede leer/escribir las tablas de la app y subir avatares; nada más de la cuenta |
| **AWS CloudFormation** | Toda la infraestructura en [`infra/template.yaml`](infra/template.yaml) | Reproducible con un solo comando |
| **Amazon CloudWatch** | Logs de las Lambdas | Monitoreo y depuración |

### Decisiones técnicas (innovación y eficiencia)

- **Costo ≈ $0 en reposo.** Sin EC2 ni bases de datos encendidas 24/7: Lambda, DynamoDB *on-demand* y Amplify cobran por uso. Para un proyecto altruista sin financiamiento, esto es clave.
- **Índice secundario disperso `byArea`.** Solo los voluntarios **aprobados y activos** tienen el atributo `volunteerArea`, así que buscar "Música" es una *Query* directa sobre el índice y no un *Scan* de todos los usuarios. Aprobar, rechazar o pausar a alguien lo mete o lo saca del índice automáticamente.
- **Videollamada sin servidor de video.** El audio y el video viajan directo entre los dos navegadores con **WebRTC**. La API solo transporta la oferta y la respuesta (señalización) como ítems `SIG#` en la tabla de mensajes, con **TTL de DynamoDB** para que se borren solos. Costo de video para la ONG: $0.
- **Emparejamiento por idioma.** La búsqueda ordena por afinidad: comparte idioma (+2) y mismo país (+1). Así una persona en Perú que habla quechua ve primero a quien también lo habla.
- **Errores con código.** La API responde `{error, code}`; el frontend traduce el `code` al idioma de la interfaz.
- **Seguridad en capas.** API Gateway rechaza tokens inválidos antes de invocar la Lambda (no se paga por peticiones no autenticadas); el backend verifica que solo los participantes lean un chat; los correos nunca salen en respuestas públicas.
- **Escrituras atómicas.** Abrir una conversación o enviar un mensaje actualiza la bandeja de ambas personas en una **transacción DynamoDB**; los contadores usan `ADD` atómico.
- **Java optimizado para Lambda.** Cliente HTTP liviano (`url-connection-client`), clientes del SDK reutilizados entre invocaciones y `TieredStopAtLevel=1` para reducir el arranque en frío.
- **Frontend sin SDK pesado.** La autenticación habla directo con la API JSON de Cognito (≈100 líneas, 0 dependencias), y el mapa del mundo se dibuja con d3-geo sin librerías de mapas pesadas (todo el sitio pesa ≈165 KB gzip).

### Modelo de datos (DynamoDB)

| Tabla | Clave | Contenido |
|---|---|---|
| `golearnme-users` | `userId` (sub de Cognito) · GSI `byArea(volunteerArea)` | Perfil, rol, estado ONG (`PENDIENTE`/`APROBADO`/`RECHAZADO`), país, idiomas, necesidad (tema, nivel, problema) o datos de voluntario |
| `golearnme-conversations` | `userId` + `conversationId` | Bandeja de entrada de cada persona (último mensaje, no leídos) |
| `golearnme-messages` | `conversationId` + `sk` (fecha#id) | Historial del chat; señales de videollamada en `SIG#conversationId` con `ttl` |
| `golearnme-reviews` | `pk="REVIEW"` + `sk` (fecha#id) | Comentarios del carrusel |
| `golearnme-stats` | `id` | Contadores: visitas, usuarios, voluntarios, conexiones, mensajes |

### API REST

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/health` | — | Estado del servicio |
| GET | `/catalog` | — | Áreas, idiomas, niveles y modalidades |
| GET | `/stats` · POST `/stats/visit` | — | Contadores de uso |
| GET | `/reviews` | — | Últimos comentarios |
| POST | `/reviews` | JWT | Publicar comentario |
| GET | `/volunteers?area=&country=&lang=&modality=&q=&myCountry=&myLangs=` | — | Buscar voluntarios aprobados, ordenados por idioma y país |
| GET | `/volunteers/{id}` | — | Perfil público |
| GET / PUT | `/me` | JWT | Ver / editar mi perfil (incluye activar voluntariado) |
| POST | `/me/avatar` | JWT | URL firmada para subir foto a S3 |
| GET / POST | `/conversations` | JWT | Bandeja de entrada / abrir chat |
| GET / POST | `/conversations/{id}/messages` | JWT | Leer (con `?after=` incremental) / enviar mensaje (requiere cuenta aprobada) |
| GET / POST | `/conversations/{id}/signal` | JWT | Señalización WebRTC: `offer`, `answer`, `reject`, `bye` |
| GET | `/people/{id}` | JWT | Datos de con quién conversas (a un voluntario le muestra qué necesita aprender el estudiante) |
| GET | `/admin/requests?status=` | JWT + `ong-admins` | Solicitudes por estado, con contadores |
| POST | `/admin/requests/{id}` | JWT + `ong-admins` | Aprobar o rechazar con una nota |

---

## 📁 Estructura

```
Let’s Study/  (carpeta GoLearnMe)
├── frontend/            React 19 + Vite + React Router
│   └── src/
│       ├── components/  Mapa del mundo (d3-geo), videollamada (WebRTC), barra A−/A+, aviso de estado, carrusel
│       ├── pages/       Inicio, Buscar, Registro, Perfil, Voluntariado, Mensajes, Panel ONG, Configuración
│       ├── context/     Sesión y preferencias (idioma, tamaño de texto, contraste)
│       └── lib/         Cliente API, Cognito, catálogo (países ISO, idiomas), textos es/en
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
│   ├── make-admin.sh        Agrega una cuenta al equipo de la ONG
│   └── seed.mjs             Datos de demostración
└── amplify.yml          Build de Amplify si se conecta el repositorio
```

---

## 🚀 Cómo ejecutarlo

**Requisitos:** Node 20+, Java 21, Maven 3.9, AWS CLI v2 y una cuenta AWS. La plantilla crea su propio rol IAM para Lambda con **permisos mínimos** (solo las tablas `golearnme-*` y la carpeta de avatares). En AWS Academy Learner Lab detecta `LabRole` y lo usa automáticamente.

```bash
# 1. Credenciales: aws configure --profile letsstudy  (usuario IAM propio; nunca la cuenta raíz)
#    luego: export AWS_PROFILE=letsstudy
export AWS_DEFAULT_REGION=us-east-1

# 2. Backend + infraestructura (Lambda, API Gateway, Cognito, DynamoDB, S3)
bash infra/deploy-backend.sh

# 3. (Opcional) Perfiles y comentarios de demostración
node infra/seed.mjs            # quitar: node infra/seed.mjs --remove

# 4. Frontend en Amplify (crea la app la primera vez e imprime la URL)
bash infra/deploy-frontend.sh

# 5. Registrarse en la página y luego darse permisos de equipo ONG
bash infra/make-admin.sh tu-correo@ejemplo.com   # cerrar sesión y volver a entrar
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

Para que la demo muestre la plataforma con contenido, [`infra/seed.mjs`](infra/seed.mjs) carga **16 voluntarios aprobados en 16 países y 6 comentarios ficticios** (marcados con `demo: true` en DynamoDB). Los nombres y lugares de trabajo son inventados. Antes de un lanzamiento real se eliminan con `node infra/seed.mjs --remove`.

## 🔐 Seguridad

- Ninguna credencial está en el repositorio; los scripts usan las credenciales locales de AWS CLI.
- Contraseñas gestionadas por Cognito (mínimo 8 caracteres, minúscula y número).
- Rutas privadas protegidas por el autorizador JWT de API Gateway.
- *Throttling* en la API (50 req/s, ráfaga 100) para evitar abuso.
- Solo los participantes pueden leer una conversación o sus señales de videollamada; el correo y las notas de la ONG nunca se exponen.
- Solo cuentas aprobadas pueden iniciar chats; solo el grupo `ong-admins` de Cognito puede aprobar.

## 🗺️ Próximos pasos

- Chat y señalización en tiempo real con **API Gateway WebSocket** (hoy se consulta cada 2–3 s solo por lo nuevo).
- Servidor **TURN** (por ejemplo en EC2 con coturn) para que la videollamada funcione también en redes corporativas que bloquean conexiones directas.
- **Protección de menores**: consentimiento de un adulto responsable, verificación de antecedentes de voluntarios y botón para reportar conductas.
- Recomendación inteligente de voluntarios con **Amazon Bedrock** 
- Notificaciones por correo con **Amazon SES** y moderación de comentarios.
- Valoraciones por voluntario y verificación de títulos profesionales.

---

Hecho con 💙 para la hackathon · Proyecto sin fines de lucro
