import { useState } from 'react';
import { api } from '../lib/api';

export default function ReviewForm({ onCreated }) {
  const [text, setText] = useState('');
  const [rating, setRating] = useState(5);
  const [status, setStatus] = useState({ loading: false, error: '', ok: false });

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', ok: false });
    try {
      const r = await api.addReview({ text, rating });
      onCreated?.(r);
      setText('');
      setStatus({ loading: false, error: '', ok: true });
    } catch (err) {
      setStatus({ loading: false, error: err.message, ok: false });
    }
  };

  return (
    <form className="review-form" onSubmit={submit}>
      <h3>Deja tu comentario sobre GoLearnMe</h3>
      <div className="rating-input" role="radiogroup" aria-label="Calificación">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} estrellas`}
            className={n <= rating ? 'on' : ''}
            onClick={() => setRating(n)}
          >★</button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="¿Cómo te ha ayudado la plataforma?"
        minLength={10}
        maxLength={400}
        required
        rows={3}
      />
      {status.error && <p className="alert alert--error">{status.error}</p>}
      {status.ok && <p className="alert alert--ok">¡Gracias! Tu comentario ya aparece en el carrusel.</p>}
      <button className="btn btn--accent" disabled={status.loading}>
        {status.loading ? 'Enviando…' : 'Publicar comentario'}
      </button>
    </form>
  );
}
