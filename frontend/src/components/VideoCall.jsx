import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { usePrefs } from '../context/PrefsContext';

/*
 * Videollamada directa entre dos navegadores (WebRTC).
 * El audio y el video viajan de persona a persona; la API de Let’s Study solo transporta la
 * oferta y la respuesta (señalización), guardadas en DynamoDB con expiración automática.
 */

const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const POLL_MS = 2500;
const RING_TIMEOUT_MS = 45000;

/** Espera a que el navegador termine de reunir sus rutas de red, así basta con enviar una sola señal. */
const gatherIce = (pc) => new Promise((resolve) => {
  if (pc.iceGatheringState === 'complete') return resolve();
  const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); resolve(); } };
  pc.addEventListener('icegatheringstatechange', done);
  setTimeout(resolve, 4000);
});

export function useVideoCall(conversationId) {
  const [state, setState] = useState('idle'); // idle | calling | incoming | connecting | connected | ended
  const [info, setInfo] = useState({});
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const pc = useRef(null);
  const call = useRef({ id: null, offer: null });
  const stateRef = useRef('idle');
  const lastSk = useRef('');
  const ringTimer = useRef(null);

  const go = (s, extra) => { stateRef.current = s; setState(s); if (extra) setInfo(extra); };

  const cleanup = useCallback(() => {
    clearTimeout(ringTimer.current);
    pc.current?.getSenders().forEach((s) => s.track?.stop());
    pc.current?.close();
    pc.current = null;
    setLocalStream((s) => { s?.getTracks().forEach((tr) => tr.stop()); return null; });
    setRemoteStream(null);
  }, []);

  const end = useCallback((reason, name) => {
    cleanup();
    call.current = { id: null, offer: null };
    go('ended', { reason, name });
  }, [cleanup]);

  const send = (type, sdp) => api.signal(conversationId, { type, callId: call.current.id, sdp }).catch(() => {});

  const connect = async () => {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch {
      throw Object.assign(new Error('camera'), { reason: 'noCamera' });
    }
    setLocalStream(stream);
    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    stream.getTracks().forEach((tr) => peer.addTrack(tr, stream));
    peer.ontrack = (e) => setRemoteStream(e.streams[0]);
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'connected') { clearTimeout(ringTimer.current); go('connected'); }
      if (peer.connectionState === 'failed') { send('bye'); end('failed'); }
    };
    pc.current = peer;
    return peer;
  };

  const start = async (otherName) => {
    if (stateRef.current !== 'idle' && stateRef.current !== 'ended') return;
    call.current = { id: crypto.randomUUID(), offer: null, name: otherName };
    go('calling', { name: otherName });
    try {
      const peer = await connect();
      await peer.setLocalDescription(await peer.createOffer());
      await gatherIce(peer);
      await send('offer', peer.localDescription.sdp);
      ringTimer.current = setTimeout(() => {
        if (stateRef.current === 'calling') { send('bye'); end('noAnswer', otherName); }
      }, RING_TIMEOUT_MS);
    } catch (e) {
      end(e.reason || 'failed');
    }
  };

  const accept = async () => {
    if (stateRef.current !== 'incoming') return;
    go('connecting');
    try {
      const peer = await connect();
      await peer.setRemoteDescription({ type: 'offer', sdp: call.current.offer });
      await peer.setLocalDescription(await peer.createAnswer());
      await gatherIce(peer);
      await send('answer', peer.localDescription.sdp);
    } catch (e) {
      send('bye');
      end(e.reason || 'failed');
    }
  };

  const reject = () => { send('reject'); cleanup(); call.current = { id: null, offer: null }; go('idle'); };
  const hangup = () => { send('bye'); end('ended'); };
  const dismiss = () => go('idle');

  // Escucha señales de la otra persona mientras la conversación está abierta.
  useEffect(() => {
    let alive = true;
    const handle = async (sig) => {
      const s = stateRef.current;
      if (sig.type === 'offer' && (s === 'idle' || s === 'ended')) {
        call.current = { id: sig.callId, offer: sig.sdp };
        go('incoming', { name: sig.fromName });
      } else if (sig.callId !== call.current.id) {
        // señal de una llamada anterior: se ignora
      } else if (sig.type === 'answer' && s === 'calling' && pc.current) {
        go('connecting');
        try { await pc.current.setRemoteDescription({ type: 'answer', sdp: sig.sdp }); } catch { end('failed'); }
      } else if (sig.type === 'reject' && s === 'calling') {
        end('rejected', call.current.name);
      } else if (sig.type === 'bye') {
        if (s === 'incoming') { call.current = { id: null, offer: null }; go('idle'); } else if (s !== 'idle') end('ended');
      }
    };
    const poll = async () => {
      try {
        const list = await api.signals(conversationId, lastSk.current);
        if (!alive || !list.length) return;
        lastSk.current = list[list.length - 1].sk;
        for (const sig of list) await handle(sig);
      } catch { /* la próxima vuelta lo reintenta */ }
    };
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => { alive = false; clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => () => {
    if (pc.current) { send('bye'); cleanup(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, info, localStream, remoteStream, start, accept, reject, hangup, dismiss };
}

function Video({ stream, muted, className, label }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.srcObject = stream || null; }, [stream]);
  return <video ref={ref} className={className} autoPlay playsInline muted={muted} aria-label={label} />;
}

export function CallOverlay({ call }) {
  const { t } = usePrefs();
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const { state, info, localStream, remoteStream } = call;

  useEffect(() => { setMic(true); setCam(true); }, [localStream]);
  const toggle = (kind, on, set) => {
    localStream?.getTracks().filter((tr) => tr.kind === kind).forEach((tr) => { tr.enabled = !on; });
    set(!on);
  };

  if (state === 'idle') return null;

  if (state === 'incoming') {
    return (
      <div className="call-toast" role="alertdialog" aria-label={t('call.incoming', { name: info.name })}>
        <p><strong>{t('call.incoming', { name: info.name })}</strong></p>
        <div className="row">
          <button type="button" className="btn btn--accent" onClick={call.accept}>{t('call.accept')}</button>
          <button type="button" className="btn btn--ghost" onClick={call.reject}>{t('call.reject')}</button>
        </div>
      </div>
    );
  }

  if (state === 'ended') {
    const text = {
      noCamera: t('call.noCamera'), failed: t('call.failed'), rejected: t('call.rejected', { name: info.name }),
      noAnswer: t('call.noAnswer', { name: info.name }),
    }[info.reason] || t('call.ended');
    return (
      <div className="call-toast" role="status">
        <p>{text}</p>
        <button type="button" className="btn btn--ghost btn--sm" onClick={call.dismiss}>OK</button>
      </div>
    );
  }

  const status = state === 'calling' ? t('call.calling', { name: info.name })
    : state === 'connecting' ? t('call.connecting') : t('call.connected', { name: info.name || '' });

  return (
    <div className="call" role="dialog" aria-modal="true" aria-label={status}>
      <div className="call__stage">
        <Video stream={remoteStream} className="call__remote" label={info.name} />
        {!remoteStream && <p className="call__status">{status}</p>}
        <Video stream={localStream} muted className="call__local" label={t('call.you')} />
      </div>
      <div className="call__bar">
        <span className="call__label" aria-live="polite">{status}</span>
        <button type="button" className={`call__btn ${mic ? '' : 'is-off'}`} onClick={() => toggle('audio', mic, setMic)}
          aria-pressed={!mic} aria-label={mic ? t('call.mute') : t('call.unmute')}>{mic ? '🎙️' : '🔇'}</button>
        <button type="button" className={`call__btn ${cam ? '' : 'is-off'}`} onClick={() => toggle('video', cam, setCam)}
          aria-pressed={!cam} aria-label={cam ? t('call.camOff') : t('call.camOn')}>{cam ? '📷' : '🚫'}</button>
        <button type="button" className="btn btn--danger-solid" onClick={call.hangup}>{t('call.hangup')}</button>
      </div>
    </div>
  );
}
