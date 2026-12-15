import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import Avatar from '../components/Avatar';
import { CallOverlay, useVideoCall } from '../components/VideoCall';
import { countryName, flag } from '../lib/catalog';

const POLL_MS = 3000;

const timeLabel = (iso, lang) => {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(lang, { day: 'numeric', month: 'short' });
};

export default function Messages() {
  const { conversationId } = useParams();
  const { t, lang } = usePrefs();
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
          <h1>{t('chat.title')}</h1>
          {convs === null && <div className="page-loading"><span className="spinner" /></div>}
          {convs?.length === 0 && (
            <div className="empty">
              <p>{t('chat.empty')}</p>
              <Link to="/buscar" className="btn btn--primary btn--sm">{t('chat.find')}</Link>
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
                      <small className="muted">{timeLabel(c.updatedAt, lang)}</small>
                    </div>
                    <p className="muted">{c.lastMessage || t('chat.new')}</p>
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
            : <div className="chat__placeholder"><p>{t('chat.pick')}</p></div>}
        </section>
      </div>
    </div>
  );
}

function ChatThread({ conversationId, meta, onSent }) {
  const { user } = useAuth();
  const { t, lang, errorText } = usePrefs();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [other, setOther] = useState(null);
  const lastSk = useRef('');
  const bottom = useRef(null);
  const call = useVideoCall(conversationId);

  const otherId = conversationId.split('_').find((p) => p !== user.userId);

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
      .catch((e) => alive && setError(errorText(e)))
      .finally(() => alive && setLoading(false));
    const id = setInterval(() => {
      api.messages(conversationId, lastSk.current).then((list) => alive && append(list)).catch(() => {});
    }, POLL_MS);
    return () => { alive = false; clearInterval(id); };
  }, [conversationId, errorText]);

  // Datos de la otra persona: a un voluntario le sirve ver qué necesita aprender el estudiante.
  useEffect(() => {
    if (otherId) api.person(otherId).then(setOther).catch(() => setOther(null));
  }, [otherId]);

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
      setError(errorText(err));
      setText(value);
    }
  };

  const name = other?.name || meta?.otherName || '';
  const busy = ['calling', 'connecting', 'connected'].includes(call.state);

  return (
    <>
      <header className="chat__head">
        <button type="button" className="btn btn--link show-sm" onClick={() => navigate('/mensajes')} aria-label={t('chat.back')}>‹</button>
        <Avatar name={name || '?'} url={other?.avatarUrl || meta?.otherAvatar} size={40} />
        <div className="chat__who">
          <strong>{name}</strong>
          {other?.country && <small className="muted chat__area">{flag(other.country)} {countryName(other.country, lang)}</small>}
        </div>
        <div className="row push-right">
          <button type="button" className="btn btn--accent btn--sm" onClick={() => call.start(name)} disabled={busy || user.status !== 'APROBADO'}>
            {t('call.start')}
          </button>
          {other?.role === 'VOLUNTARIO' && <Link className="btn btn--ghost btn--sm hide-sm" to={`/voluntarios/${otherId}`}>{t('chat.profile')}</Link>}
        </div>
      </header>

      {other?.role === 'RECEPTOR' && other.problem && (
        <details className="chat__need" open>
          <summary>{t('chat.need')}: {t(`area.${other.learnArea}`)} ({t(`level.${other.level}`)})</summary>
          <p>{other.problem}</p>
        </details>
      )}

      <div className="chat__messages" aria-live="polite">
        {loading && <div className="page-loading"><span className="spinner" /></div>}
        {!loading && messages.length === 0 && <p className="chat__hint">{t('chat.hint')}</p>}
        {messages.map((m) => (
          <div key={m.sk} className={`bubble-msg ${m.senderId === user.userId ? 'is-mine' : ''}`}>
            <p>{m.text}</p>
            <time>{timeLabel(m.createdAt, lang)}</time>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      {error && <p className="alert alert--error">{error}</p>}
      <form className="chat__form" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('chat.placeholder')}
          maxLength={2000} aria-label={t('chat.message')} />
        <button className="btn btn--primary" disabled={!text.trim()}>{t('chat.send')}</button>
      </form>
      <CallOverlay call={call} />
    </>
  );
}
