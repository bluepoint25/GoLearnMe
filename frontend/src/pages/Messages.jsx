import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

const POLL_MS = 3000;

const timeLabel = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
};

export default function Messages() {
  const { conversationId } = useParams();
  const [convs, setConvs] = useState(null);

  const loadInbox = useCallback(() => api.conversations().then(setConvs).catch(() => setConvs([])), []);

  useEffect(() => {
    loadInbox();
    const id = setInterval(loadInbox, 10000);
    return () => clearInterval(id);
  }, [loadInbox]);

  const current = convs?.find((c) => c.conversationId === conversationId);

  return (
    <div className="container page">
      <div className={`chat-layout card ${conversationId ? 'has-active' : ''}`}>
        <aside className="inbox">
          <h1>Mensajes</h1>
          {convs === null && <div className="page-loading"><span className="spinner" /></div>}
          {convs?.length === 0 && (
            <div className="empty">
              <span>💬</span>
              <p>Aún no tienes conversaciones.</p>
              <Link to="/buscar" className="btn btn--primary btn--sm">Buscar un voluntario</Link>
            </div>
          )}
          <ul>
            {convs?.map((c) => (
              <li key={c.conversationId}>
                <Link to={`/mensajes/${c.conversationId}`}
                  className={`inbox__item ${c.conversationId === conversationId ? 'is-active' : ''}`}>
                  <Avatar name={c.otherName} url={c.otherAvatar} size={44} />
                  <div className="inbox__text">
                    <div className="row between">
                      <strong>{c.otherName}</strong>
                      <small className="muted">{timeLabel(c.updatedAt)}</small>
                    </div>
                    <p className="muted">{c.lastMessage || 'Conversación nueva. Escribe el primer mensaje.'}</p>
                  </div>
                  {c.unread > 0 && c.conversationId !== conversationId && <span className="dot-count">{c.unread}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
        <section className="chat">
          {conversationId
            ? <ChatThread key={conversationId} conversationId={conversationId} meta={current} onSent={loadInbox} />
            : <div className="chat__placeholder"><span>👈</span><p>Elige una conversación para comenzar.</p></div>}
        </section>
      </div>
    </div>
  );
}

function ChatThread({ conversationId, meta, onSent }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const lastSk = useRef('');
  const bottom = useRef(null);

  const append = (list) => {
    if (!list.length) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.sk));
      const merged = [...prev, ...list.filter((m) => !seen.has(m.sk))];
      lastSk.current = merged[merged.length - 1].sk;
      return merged;
    });
  };

  useEffect(() => {
    let alive = true;
    api.messages(conversationId)
      .then((list) => alive && append(list))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    const id = setInterval(() => {
      api.messages(conversationId, lastSk.current).then((list) => alive && append(list)).catch(() => {});
    }, POLL_MS);
    return () => { alive = false; clearInterval(id); };
  }, [conversationId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText('');
    setError('');
    try {
      const msg = await api.send(conversationId, value);
      append([msg]);
      onSent?.();
    } catch (err) {
      setError(err.message);
      setText(value);
    }
  };

  const otherId = conversationId.split('_').find((p) => p !== user.userId);

  return (
    <>
      <header className="chat__head">
        <button type="button" className="btn btn--link show-sm" onClick={() => navigate('/mensajes')} aria-label="Volver">←</button>
        <Avatar name={meta?.otherName || '?'} url={meta?.otherAvatar} size={40} />
        <div>
          <strong>{meta?.otherName || 'Conversación'}</strong>
          {meta?.otherArea && <small className="muted chat__area">{meta.otherArea}</small>}
        </div>
        {otherId && <Link className="btn btn--ghost btn--sm push-right" to={`/voluntarios/${otherId}`}>Ver perfil</Link>}
      </header>
      <div className="chat__messages" aria-live="polite">
        {loading && <div className="page-loading"><span className="spinner" /></div>}
        {!loading && messages.length === 0 && (
          <p className="chat__hint">
            👋 Preséntate, cuenta qué necesitas aprender y propón un horario. Recuerda: en GoLearnMe todas las clases son gratis.
          </p>
        )}
        {messages.map((m) => (
          <div key={m.sk} className={`bubble-msg ${m.senderId === user.userId ? 'is-mine' : ''}`}>
            <p>{m.text}</p>
            <time>{timeLabel(m.createdAt)}</time>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      {error && <p className="alert alert--error">{error}</p>}
      <form className="chat__form" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe un mensaje…"
          maxLength={2000} aria-label="Mensaje" />
        <button className="btn btn--primary" disabled={!text.trim()}>Enviar</button>
      </form>
    </>
  );
}
