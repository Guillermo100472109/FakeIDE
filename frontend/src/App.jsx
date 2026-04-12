import { useEffect, useRef, useState, useCallback } from "react";
import "./App.css";

const SOCKET_URL = import.meta.env.VITE_API_BASE ?? "http://localhost:3000";
const API_BASE = SOCKET_URL.replace(/\/$/, "");

// ─── Estado config ────────────────────────────────────────────────────────────
const STATE_CONFIG = {
  coding: {
    label: "PROGRAMANDO",
    color: "#00d4aa",
    colorRgb: "0,212,170",
    badge: "💻 coding",
    description: "Escribiendo código en vivo",
    overlayEmoji: "💻",
    overlayTitle: "En modo código",
    overlaySubtitle: "El stream está programando",
    ambientClass: "ambient--coding",
  },
  run: {
    label: "EJECUTANDO",
    color: "#f5a623",
    colorRgb: "245,166,35",
    badge: "▶ running",
    description: "Compilando y ejecutando",
    overlayEmoji: "▶",
    overlayTitle: "¡Ejecutando!",
    overlaySubtitle: "Compilación en curso...",
    ambientClass: "ambient--run",
  },
  error: {
    label: "ERROR",
    color: "#ff4444",
    colorRgb: "255,68,68",
    badge: "✖ error",
    description: "Houston, tenemos un problema",
    overlayEmoji: "💥",
    overlayTitle: "ERROR DETECTADO",
    overlaySubtitle: "El chat lo ha visto todo",
    ambientClass: "ambient--error",
  },
  idle: {
    label: "AFK",
    color: "#9b9b9b",
    colorRgb: "155,155,155",
    badge: "⏸ idle",
    description: "El streamer ha desaparecido...",
    overlayEmoji: "😴",
    overlayTitle: "Streamer AFK",
    overlaySubtitle: "El teclado descansa...",
    ambientClass: "ambient--idle",
  },
  default: {
    label: "EN DIRECTO",
    color: "#9147ff",
    colorRgb: "145,71,255",
    badge: "● LIVE",
    description: "Stream activo",
    overlayEmoji: "⚡",
    overlayTitle: "En directo",
    overlaySubtitle: "FakeIDE streaming",
    ambientClass: "ambient--default",
  },
};

const HIGHLIGHTED_EVENTS = new Set(["coding", "run", "error", "idle"]);

function getCfg(type) {
  return STATE_CONFIG[type] || STATE_CONFIG.default;
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts > 9_999_999_999 ? ts : ts * 1000);
  return d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

function roleBadge(role) {
  const map = {
    jefe:               { label: "👔 jefe",      color: "#f5a623" },
    madre:              { label: "💜 madre",      color: "#c084fc" },
    hater:              { label: "💀 hater",      color: "#ff4444" },
    listillo:           { label: "🤓 sabelotodo", color: "#00bcd4" },
    detector_de_fallos: { label: "🐛 QA",         color: "#ff9800" },
    noob:               { label: "🐣 noob",       color: "#8bc34a" },
    caotico:            { label: "🌀 caos",       color: "#e91e63" },
    system:             { label: "⚙ sistema",    color: "#607d8b" },
    viewer:             { label: "👤 tú",         color: "#9147ff" },
  };
  return map[role] || null;
}

function buildViewerAlias() {
  const suffix = Math.floor(Math.random() * 900) + 100;
  return `viewer_${suffix}`;
}

// ─── Hook: Socket.io ──────────────────────────────────────────────────────────
function useSocket(url) {
  const [connected, setConnected]   = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [state, setState]           = useState(null);

  useEffect(() => {
    let socket = null;
    const connect = async () => {
      try {
        const { io } = await import("https://cdn.socket.io/4.7.5/socket.io.esm.min.js");
        socket = io(url, { transports: ["websocket", "polling"] });
        socket.on("connect",       () => setConnected(true));
        socket.on("disconnect",    () => setConnected(false));
        socket.on("state:sync",    (d) => setState(d));
        socket.on("stream:update", (d) => setLastUpdate(d));
      } catch (e) {
        console.warn("Socket.io:", e);
      }
    };
    connect();
    return () => socket?.disconnect();
  }, [url]);

  return { connected, lastUpdate, state };
}

// ─── Hook: Chat con marcado de evento ─────────────────────────────────────────
function useChat(lastUpdate, initMessages) {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (!initMessages?.length) return;
    setMessages(
        [...initMessages].reverse().slice(0, 30).map((m) => ({
          ...m,
          id: m.id || `${m.author}-${m.timestamp}`,
          eventType: null,
          isNew: false,
        }))
    );
  }, []);

  useEffect(() => {
    if (!lastUpdate) return;
    const incoming = lastUpdate.messages || (lastUpdate.message ? [lastUpdate.message] : []);
    if (!incoming.length) return;

    const triggerType  = lastUpdate.event?.type || null;
    const isHighlighted = HIGHLIGHTED_EVENTS.has(triggerType);

    setMessages((prev) => {
      const withoutNew = prev.map((m) => ({ ...m, isNew: false }));
      const newMsgs = incoming.filter(Boolean).map((m) => ({
        ...m,
        id: m.id || `${m.author}-${Date.now()}-${Math.random()}`,
        timestamp: m.timestamp || Date.now(),
        eventType: isHighlighted ? triggerType : null,
        isNew: true,
      }));
      return [...newMsgs, ...withoutNew].slice(0, 80);
    });
  }, [lastUpdate]);

  return messages;
}

function usePrevious(value) {
  const ref = useRef(undefined);
  useEffect(() => { ref.current = value; });
  return ref.current;
}

// ─── Overlay de transición de estado ─────────────────────────────────────────
function StateOverlay({ eventType, trigger }) {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState(eventType);
  const prevTrigger = usePrevious(trigger);

  useEffect(() => {
    if (!trigger || trigger === prevTrigger) return;
    if (!HIGHLIGHTED_EVENTS.has(eventType))  return;

    setCurrent(eventType);
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 2600);
    return () => clearTimeout(t);
  }, [trigger]);

  const cfg = getCfg(current);
  if (!visible) return null;

  return (
      <div
          className={`state-overlay state-overlay--${current}`}
          style={{ "--oc": cfg.colorRgb }}
      >
        <div className="state-overlay__inner">
          <div className="state-overlay__emoji">{cfg.overlayEmoji}</div>
          <div className="state-overlay__title">{cfg.overlayTitle}</div>
          <div className="state-overlay__sub">{cfg.overlaySubtitle}</div>
        </div>
      </div>
  );
}

// ─── Banner de estado (esquina superior izquierda) ────────────────────────────
function StateBanner({ eventType }) {
  const cfg = getCfg(eventType);
  return (
      <div
          className={`state-banner state-banner--${eventType || "default"}`}
          style={{ "--sc": cfg.color, "--scRgb": cfg.colorRgb }}
      >
        <span className="state-banner__dot" />
        <span className="state-banner__badge">{cfg.badge}</span>
        <span className="state-banner__desc">{cfg.description}</span>
      </div>
  );
}

// ─── Toast de alertas ─────────────────────────────────────────────────────────
function AlertToast({ alert }) {
  if (!alert) return null;
  const icons = { warning: "⚠", reward: "🎁", subscription: "⭐", bits: "💎", system: "⚙" };
  return (
      <div className={`alert-toast alert-toast--${alert.kind}`}>
        <span>{icons[alert.kind] || "📢"}</span>
        <span>{alert.text}</span>
      </div>
  );
}

// ─── Mensaje de chat ──────────────────────────────────────────────────────────
function ChatMessage({ msg, onReply }) {
  const badge   = roleBadge(msg.role);
  const cfg     = msg.eventType ? getCfg(msg.eventType) : null;
  const isEvent = !!cfg;

  return (
      <div
          className={[
            "chat-msg",
            isEvent    ? `chat-msg--event chat-msg--${msg.eventType}` : "",
            msg.isNew  ? "chat-msg--new"  : "",
            msg.source === "openai" ? "chat-msg--ai" : "",
          ].filter(Boolean).join(" ")}
          style={isEvent ? { "--ec": cfg.color, "--ecRgb": cfg.colorRgb } : {}}
      >
        {isEvent && (
            <span className="chat-msg__event-pill" title={cfg.label}>
          {cfg.overlayEmoji}
        </span>
        )}
        <div className="chat-msg__body">
          <div className="chat-msg__header">
            {badge && (
                <span className="chat-msg__role" style={{ color: badge.color }}>
              {badge.label}
            </span>
            )}
            <span
                className="chat-msg__author"
                style={{ color: badge?.color || (isEvent ? cfg.color : "#9147ff") }}
            >
            {msg.author}
          </span>
            <button className="chat-msg__reply-btn" onClick={() => onReply?.(msg)}>responder</button>
            <span className="chat-msg__time">{formatTime(msg.timestamp)}</span>
          </div>
          {msg.replyTo && (
              <div className="chat-msg__reply-ref">
                <span className="chat-msg__reply-author">responde a {msg.replyTo.author}</span>
                <span className="chat-msg__reply-text">{msg.replyTo.text}</span>
              </div>
          )}
          <p className="chat-msg__text">{msg.text}</p>
        </div>
      </div>
  );
}

// ─── Chat panel ───────────────────────────────────────────────────────────────
function ChatPanel({ messages, score, streak, connected, viewers, viewerName }) {
  const listRef = useRef(null);
  const [input, setInput] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [sending, setSending] = useState(false);
  const all = messages.slice(0, 80);

  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (atBottom) el.scrollTop = el.scrollHeight;
  }, [all.length]);

  const sendMessage = async () => {
    const t = input.trim();
    if (!t || sending) return;

    setSending(true);
    try {
      const response = await fetch(`${API_BASE}/chat/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: viewerName,
          text: t,
          replyToMessageId: replyTo?.id || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("chat_send_failed");
      }

      setInput("");
      setReplyTo(null);
    } catch {
      alert("No se pudo enviar el mensaje al backend");
    } finally {
      setSending(false);
    }
  };

  return (
      <aside className="chat-panel">
        <div className="chat-header">
          <div className="chat-header__titles">
            <span className="chat-title">Chat del stream</span>
            <span className="chat-subtitle">Hablando como {viewerName}</span>
          </div>
          <div className="chat-meta">
          <span className="viewer-count">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
            </svg>
            {(viewers ?? 0).toLocaleString()}
          </span>
            <div className={`conn-dot ${connected ? "conn-dot--on" : ""}`} />
          </div>
        </div>

        <div className="chat-scorebar">
          <div className="chat-score-item">
            <span className="chat-score-label">SCORE</span>
            <span className="chat-score-value">{score ?? 0}</span>
          </div>
          {streak > 0 && (
              <div className="chat-score-item chat-score-item--streak">
                <span className="chat-score-label">RACHA</span>
                <span className="chat-score-value">🔥 {streak}</span>
              </div>
          )}
        </div>

        <div className="chat-messages" ref={listRef}>
          {all.length === 0 && (
              <div className="chat-empty">Esperando mensajes del chat...</div>
          )}
          {all.map((m) => <ChatMessage key={m.id} msg={m} onReply={setReplyTo} />)}
        </div>

        {replyTo && (
            <div className="chat-replybar">
              <div className="chat-replybar__meta">
                <span className="chat-replybar__label">Respondiendo a {replyTo.author}</span>
                <span className="chat-replybar__text">{replyTo.text}</span>
              </div>
              <button className="chat-replybar__close" onClick={() => setReplyTo(null)}>✕</button>
            </div>
        )}

        <div className="chat-input-row">
          <input
              className="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder={replyTo ? `Responder a ${replyTo.author}...` : "Enviar mensaje..."}
          />
          <button className="chat-send" onClick={sendMessage} disabled={sending}>{sending ? "…" : "→"}</button>
        </div>
      </aside>
  );
}

// ─── PiP Cámara ───────────────────────────────────────────────────────────────
function PiPCamera({ stream, onToggle, active }) {
  const videoRef = useRef(null);
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
      <div className={`pip-camera ${active ? "pip-camera--active" : ""}`}>
        {active && stream
            ? <video ref={videoRef} autoPlay muted playsInline className="pip-video" />
            : (
                <div className="pip-placeholder">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" opacity="0.35">
                    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                  </svg>
                  <span>Sin cámara</span>
                </div>
            )
        }
        <button className="pip-toggle" onClick={onToggle}>
          {active ? "📷" : "📷✕"}
        </button>
      </div>
  );
}

// ─── Screenshare ──────────────────────────────────────────────────────────────
function ScreenShare({ stream, onStart, onStop, active }) {
  const videoRef = useRef(null);
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream || null;
  }, [stream]);

  return (
      <div className="screenshare">
        {active && stream
            ? <video ref={videoRef} autoPlay playsInline className="screenshare-video" />
            : (
                <div className="screenshare-placeholder">
                  <div className="screenshare-placeholder__inner">
                    <div className="screenshare-icon">🖥</div>
                    <h2 className="screenshare-title">GuillerDev</h2>
                    <p className="screenshare-sub">Esperando screenshare del IDE...</p>
                    <button className="screenshare-btn" onClick={onStart}>
                      Compartir pantalla
                    </button>
                  </div>
                </div>
            )
        }
        {active && (
            <button className="screenshare-stop" onClick={onStop}>✕ Detener</button>
        )}
      </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const { connected, lastUpdate, state } = useSocket(SOCKET_URL);

  const [cameraStream,  setCameraStream]  = useState(null);
  const [cameraActive,  setCameraActive]  = useState(false);
  const [screenStream,  setScreenStream]  = useState(null);
  const [screenActive,  setScreenActive]  = useState(false);
  const [toastAlert,    setToastAlert]    = useState(null);
  const [initMessages,  setInitMessages]  = useState([]);
  const [viewerName,    setViewerName]    = useState("viewer_000");

  useEffect(() => {
    const savedName = window.localStorage.getItem("fakeide.viewerName");
    if (savedName) {
      setViewerName(savedName);
      return;
    }

    const nextName = buildViewerAlias();
    window.localStorage.setItem("fakeide.viewerName", nextName);
    setViewerName(nextName);
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/history/chat?limit=20`)
        .then((r) => r.json())
        .then((d) => setInitMessages(d.messages || []))
        .catch(() => {});
  }, []);

  const messages = useChat(lastUpdate, initMessages);

  useEffect(() => {
    if (!lastUpdate?.alerts?.length) return;
    const a = lastUpdate.alerts[0];
    if (!a) return;
    setToastAlert(a);
    const t = setTimeout(() => setToastAlert(null), 4000);
    return () => clearTimeout(t);
  }, [lastUpdate]);

  const toggleCamera = useCallback(async () => {
    if (cameraActive) {
      cameraStream?.getTracks().forEach((t) => t.stop());
      setCameraStream(null); setCameraActive(false);
    } else {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setCameraStream(s); setCameraActive(true);
      } catch { alert("No se pudo acceder a la cámara"); }
    }
  }, [cameraActive, cameraStream]);

  const startScreen = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: false });
      setScreenStream(s); setScreenActive(true);
      s.getVideoTracks()[0].addEventListener("ended", () => { setScreenStream(null); setScreenActive(false); });
    } catch { /* cancelado */ }
  }, []);

  const stopScreen = useCallback(() => {
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null); setScreenActive(false);
  }, [screenStream]);

  const currentEvent   = state?.lastEventType || lastUpdate?.event?.type;
  const cfg            = getCfg(currentEvent);
  const overlayTrigger = lastUpdate?.event?.timestamp;

  return (
      <div
          className={`twitch-layout ${cfg.ambientClass}`}
          style={{ "--ac": cfg.colorRgb }}
      >
        {/* ── Topbar ── */}
        <header className="topbar">
          <div className="topbar__left">
          <span className="topbar__logo">
            <span className="topbar__logo-icon">⚡</span>FakeIDE
          </span>
            <div className={`live-badge ${connected ? "live-badge--on" : "live-badge--off"}`}>
              <span className="live-dot" />
              {connected ? "EN DIRECTO" : "OFFLINE"}
            </div>
          </div>
          <div className="topbar__center">
            <span className="topbar__channel">GuillerDev</span>
            <span className="topbar__game" style={{ color: cfg.color }}>{cfg.label}</span>
          </div>
          <div className="topbar__right">
          <span className="viewer-count">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
            </svg>
            {(state?.viewers ?? 0).toLocaleString()}
          </span>
            <div className="topbar-score">
              <span className="topbar-score__label">SCORE</span>
              <span className="topbar-score__val">{state?.score ?? 0}</span>
            </div>
            {(state?.streak ?? 0) > 0 && (
                <div className="topbar-score topbar-score--streak">
                  <span className="topbar-score__label">RACHA</span>
                  <span className="topbar-score__val">🔥{state.streak}</span>
                </div>
            )}
          </div>
        </header>

        {/* ── Main area ── */}
        <div className="main-area">
          <div className="stream-viewport">
            {/* Fondo de ambiente */}
            <div className="stream-ambient" />

            <ScreenShare stream={screenStream} active={screenActive} onStart={startScreen} onStop={stopScreen} />

            {/* Overlay central de transición */}
            <StateOverlay eventType={currentEvent} trigger={overlayTrigger} />

            {/* Overlays esquina superior izquierda */}
            <div className="stream-overlays">
              <StateBanner eventType={currentEvent} />
              {toastAlert && <AlertToast alert={toastAlert} />}
            </div>

            <PiPCamera stream={cameraStream} active={cameraActive} onToggle={toggleCamera} />

            <div className="stream-infobar">
              <div className="stream-infobar__left">
                <span className="stream-infobar__name">GuillerDev</span>
                <span className="stream-infobar__desc">Programando en directo — FakeIDE</span>
              </div>
              <div className="stream-infobar__tags">
                <span className="stream-tag">Programming</span>
                <span className="stream-tag">IntelliJ</span>
                <span className="stream-tag">Kotlin</span>
              </div>
            </div>
          </div>

          <ChatPanel
              messages={messages}
              score={state?.score}
              streak={state?.streak}
              connected={connected}
              viewers={state?.viewers}
              viewerName={viewerName}
          />
        </div>
      </div>
  );
}
