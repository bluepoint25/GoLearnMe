import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo />
          <p className="muted">
            Conocimiento que se regala. Una red de voluntarios que enseña gratis a quien lo necesita, en todo Chile.
          </p>
        </div>
        <div>
          <h4>Plataforma</h4>
          <Link to="/buscar">Buscar ayuda</Link>
          <Link to="/voluntariado">Ser voluntario</Link>
          <Link to="/#como-funciona">Cómo funciona</Link>
        </div>
        <div>
          <h4>Tu cuenta</h4>
          <Link to="/perfil">Perfil</Link>
          <Link to="/mensajes">Mensajes</Link>
          <Link to="/configuracion">Configuración</Link>
        </div>
        <div>
          <h4>Hecho con</h4>
          <p className="muted small">React + Vite · Java 21 · AWS Lambda · API Gateway · DynamoDB · Cognito · S3 · Amplify</p>
        </div>
      </div>
      <p className="footer__copy">© {new Date().getFullYear()} GoLearnMe · Proyecto altruista sin fines de lucro 💙</p>
    </footer>
  );
}
