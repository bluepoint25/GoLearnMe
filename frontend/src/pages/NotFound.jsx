import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page center">
      <h1>404</h1>
      <p className="lead">Esta página no existe, pero hay mucho por aprender.</p>
      <Link to="/" className="btn btn--primary">Volver al inicio</Link>
    </div>
  );
}
