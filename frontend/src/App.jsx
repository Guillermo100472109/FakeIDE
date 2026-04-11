import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API_BASE = (import.meta.env.VITE_API_BASE ?? "http://localhost:3000").replace(/\/$/, "");
const REFRESH_MS = 1200;

const TEST_EVENTS = [
  { type: "coding", label: "POST coding", tone: "primary" },
  { type: "run", label: "POST run", tone: "success" },
  { type: "error", label: "POST error", tone: "danger" },
  { type: "idle", label: "POST idle", tone: "muted" },
];

function formatTimestamp(timestamp) {
  if (!timestamp) return "Sin datos";
  const normalized = timestamp > 9_999_999_999 ? timestamp : timestamp * 1000;
  return new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(normalized));
}

function eventLabel(type) {
  switch (type) {
    case "coding":
      return "Programando";
    case "run":
      return "Ejecutando";
    case "error":
      return "Error";
    case "idle":
      return "Inactivo";
    case "commit":
      return "Commit";
    case "focus_gain":
      return "Con foco";
    case "focus_lost":
      return "Sin foco";
    case "function_complete":
      return "Funcion completada";
    case "docs_active":
      return "Leyendo docs";
    case "camera_presence":
      return "Camara activa";
    case "system_enabled":
      return "Sistema activado";
    case "system_disabled":
      return "Sistema desactivado";
    default:
      return type ?? "Esperando";
  }
}

async function fetchJson(path, options) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }

  return response.json();
}

function MetricCard({ label, value, hint }) {
  return (
    <article className="metric-card">
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-hint">{hint}</span>
    </article>
  );
}

function EventList({ title, items, emptyText, renderItem }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{title}</h3>
      </div>
      <div className="stack-list">
        {items.length === 0 ? <p className="empty-state">{emptyText}</p> : items.map(renderItem)}
      </div>
    </section>
  );
}

export default function App() {
  const videoRef = useRef(null);
  const [mode, setMode] = useState("home");
  const [cameraOn, setCameraOn] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [requestState, setRequestState] = useState("idle");
  const [postFeedback, setPostFeedback] = useState("");
  const [systemToggleBusy, setSystemToggleBusy] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [localMessages, setLocalMessages] = useState([]);
  const [backend, setBackend] = useState({
    state: null,
    events: [],
    messages: [],
    alerts: [],
    rewards: [],
    error: "",
  });

  const refreshDashboard = async () => {
    try {
      const [statePayload, eventsPayload, chatPayload, alertsPayload, rewardsPayload] = await Promise.all([
        fetchJson("/state"),
        fetchJson("/history/events?limit=12"),
        fetchJson("/history/chat?limit=8"),
        fetchJson("/history/alerts?limit=6"),
        fetchJson("/rewards"),
      ]);

      setBackend({
        state: statePayload.state,
        events: [...eventsPayload.events].reverse(),
        messages: [...chatPayload.messages].reverse(),
        alerts: [...alertsPayload.alerts].reverse(),
        rewards: rewardsPayload.rewards,
        error: "",
      });
    } catch (error) {
      setBackend((current) => ({
        ...current,
        error: error.message,
      }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshDashboard();
    const timer = window.setInterval(refreshDashboard, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!postFeedback) return undefined;
    const timer = window.setTimeout(() => setPostFeedback(""), 2400);
    return () => window.clearTimeout(timer);
  }, [postFeedback]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
    } catch {
      setPostFeedback("No se pudo acceder a la camara");
    }
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  };

  const toggleCamera = () => {
    if (cameraOn) stopCamera();
    else startCamera();
  };

  const sendEvent = async (type) => {
    setRequestState(type);
    try {
      await fetchJson("/event", {
        method: "POST",
        body: JSON.stringify({
          type,
          timestamp: Math.floor(Date.now() / 1000),
          project: "FakeIDE Frontend",
          metadata: {
            source: "frontend-debug",
          },
        }),
      });
      setPostFeedback(`POST /event ${type} enviado`);
      await refreshDashboard();
    } catch (error) {
      setPostFeedback(`Fallo en POST /event: ${error.message}`);
    } finally {
      setRequestState("idle");
    }
  };

  const toggleSystem = async () => {
    if (!backend.state) return;
    setSystemToggleBusy(true);
    try {
      await fetchJson("/system/toggle", {
        method: "POST",
        body: JSON.stringify({
          enabled: !backend.state.enabled,
        }),
      });
      await refreshDashboard();
    } catch (error) {
      setPostFeedback(`No se pudo cambiar el sistema: ${error.message}`);
    } finally {
      setSystemToggleBusy(false);
    }
  };

  const redeemReward = async (rewardId) => {
    try {
      await fetchJson("/rewards/redeem", {
        method: "POST",
        body: JSON.stringify({ rewardId }),
      });
      setPostFeedback(`Reward ${rewardId} canjeada`);
      await refreshDashboard();
    } catch (error) {
      setPostFeedback(`No se pudo canjear: ${error.message}`);
    }
  };

  const sendLocalMessage = () => {
    const text = chatInput.trim();
    if (!text) return;
    setLocalMessages((current) => [
      {
        id: `${Date.now()}`,
        author: "Viewer local",
        text,
        timestamp: Date.now(),
      },
      ...current,
    ]);
    setChatInput("");
  };

  const state = backend.state;
  const mergedMessages = useMemo(() => {
    const remote = backend.messages.map((message) => ({
      id: message.id ?? `${message.author}-${message.timestamp}`,
      author: message.author,
      text: message.text,
      timestamp: message.timestamp,
      source: message.source,
    }));
    return [...localMessages, ...remote]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10);
  }, [backend.messages, localMessages]);

  const heroStatus = state?.enabled ? eventLabel(state.lastEventType) : "Sistema apagado";
  const heroMeta = state
    ? `Ultimo update ${formatTimestamp(state.lastEventAt)}`
    : backend.error || "Esperando backend";

  return (
    <div className="app-shell">
      <header className="hero-band">
        <div className="hero-copy">
          <p className="eyebrow">Frontend conectado al backend del plugin</p>
          <h1>FakeIDE Live Control Room</h1>
          <p className="hero-text">
            Visualiza en tiempo casi real los `POST /event` que salen del IDE, inspecciona score y streak,
            y dispara eventos de prueba desde la web para validar la integración completa.
          </p>
        </div>
        <div className="hero-status-card">
          <span className="status-pill">{backend.error ? "Backend con errores" : "Backend online"}</span>
          <strong>{heroStatus}</strong>
          <span>{heroMeta}</span>
          <code>{API_BASE}</code>
        </div>
      </header>

      <nav className="mode-switcher">
        <button className={mode === "home" ? "active" : ""} onClick={() => setMode("home")}>
          Resumen
        </button>
        <button className={mode === "watch" ? "active" : ""} onClick={() => setMode("watch")}>
          Ver stream
        </button>
        <button className={mode === "stream" ? "active" : ""} onClick={() => setMode("stream")}>
          Panel streamer
        </button>
      </nav>

      <main className="dashboard">
        <section className="metrics-grid">
          <MetricCard label="Estado" value={heroStatus} hint={state?.enabled ? "Aceptando eventos" : "Eventos ignorados"} />
          <MetricCard label="Score" value={state?.score ?? "--"} hint={`Delta visible via /event`} />
          <MetricCard label="Viewers" value={state?.viewers ?? "--"} hint="Simulados por backend" />
          <MetricCard label="Streak" value={state?.streak ?? "--"} hint="Racha actual" />
          <MetricCard label="Eventos" value={state?.totalEvents ?? "--"} hint="Total persistido" />
          <MetricCard label="Ultimo POST" value={formatTimestamp(state?.lastEventAt)} hint={state?.lastEventType ? eventLabel(state.lastEventType) : "Sin actividad"} />
        </section>

        {mode === "home" && (
          <section className="layout-grid">
            <section className="panel panel--featured">
              <div className="panel-head">
                <div>
                  <p className="panel-kicker">Monitor de integracion</p>
                  <h2>Los POST del plugin aparecen aqui</h2>
                </div>
                <button className="ghost-button" onClick={refreshDashboard}>
                  Refrescar
                </button>
              </div>
              <p className="panel-copy">
                Si el IDE original manda `coding`, `run`, `error` o `idle`, este panel lo reflejara leyendo el backend.
                Tambien puedes usar el laboratorio de pruebas para forzar eventos manuales.
              </p>
              <div className="event-ribbon">
                {backend.events.slice(0, 4).map((event) => (
                  <div className="event-chip" key={event.id}>
                    <span>{eventLabel(event.type)}</span>
                    <small>{formatTimestamp(event.timestamp)}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>Laboratorio POST</h3>
                <span className="muted-text">{postFeedback || "Listo para probar"}</span>
              </div>
              <div className="button-row">
                {TEST_EVENTS.map((event) => (
                  <button
                    key={event.type}
                    className={`action-button ${event.tone}`}
                    disabled={requestState !== "idle"}
                    onClick={() => sendEvent(event.type)}
                  >
                    {requestState === event.type ? "Enviando..." : event.label}
                  </button>
                ))}
              </div>
              <div className="button-row">
                <button className="outline-button" disabled={!state || systemToggleBusy} onClick={toggleSystem}>
                  {systemToggleBusy ? "Actualizando..." : state?.enabled ? "Apagar sistema" : "Encender sistema"}
                </button>
              </div>
            </section>

            <EventList
              title="Timeline de eventos"
              items={backend.events}
              emptyText={loading ? "Cargando eventos..." : "Todavia no han entrado eventos."}
              renderItem={(event) => (
                <article className="list-card" key={event.id}>
                  <div>
                    <strong>{eventLabel(event.type)}</strong>
                    <p>{event.project || "Sin proyecto"} · delta {event.delta}</p>
                  </div>
                  <time>{formatTimestamp(event.timestamp)}</time>
                </article>
              )}
            />

            <EventList
              title="Alertas backend"
              items={backend.alerts}
              emptyText="Sin alertas."
              renderItem={(alert) => (
                <article className="list-card" key={alert.id}>
                  <div>
                    <strong>{alert.kind}</strong>
                    <p>{alert.text}</p>
                  </div>
                  <time>{formatTimestamp(alert.timestamp)}</time>
                </article>
              )}
            />
          </section>
        )}

        {mode === "watch" && (
          <section className="layout-grid layout-grid--watch">
            <section className="panel panel--stage">
              <div className="fake-stream">
                <div className="fake-stream__header">
                  <span className="live-dot" />
                  <span>Directo activo</span>
                </div>
                <div className="fake-stream__body">
                  <strong>{heroStatus}</strong>
                  <p>{heroMeta}</p>
                </div>
              </div>
            </section>

            <EventList
              title="Chat generado por backend"
              items={mergedMessages}
              emptyText="Sin mensajes."
              renderItem={(message) => (
                <article className="chat-card" key={message.id}>
                  <div className="chat-card__head">
                    <strong>{message.author}</strong>
                    <time>{formatTimestamp(message.timestamp)}</time>
                  </div>
                  <p>{message.text}</p>
                </article>
              )}
            />
          </section>
        )}

        {mode === "stream" && (
          <section className="layout-grid layout-grid--stream">
            <section className="panel panel--stage">
              <div className="camera-shell">
                <video className="camera-feed" ref={videoRef} autoPlay muted playsInline />
                {!cameraOn && <div className="camera-overlay">Camara apagada</div>}
              </div>
              <div className="button-row">
                <button className="action-button primary" onClick={toggleCamera}>
                  {cameraOn ? "Desactivar camara" : "Activar camara"}
                </button>
                <button
                  className={`action-button ${streaming ? "muted" : "danger"}`}
                  onClick={() => setStreaming((current) => !current)}
                >
                  {streaming ? "Cerrar directo" : "Iniciar directo"}
                </button>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>Chat local de pruebas</h3>
              </div>
              <div className="composer">
                <input
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  placeholder="Escribe un mensaje local..."
                />
                <button className="outline-button" onClick={sendLocalMessage}>
                  Enviar
                </button>
              </div>
              <div className="stack-list">
                {mergedMessages.map((message) => (
                  <article className="chat-card" key={message.id}>
                    <div className="chat-card__head">
                      <strong>{message.author}</strong>
                      <time>{formatTimestamp(message.timestamp)}</time>
                    </div>
                    <p>{message.text}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>Tienda</h3>
                <span className="muted-text">Score actual {state?.score ?? 0}</span>
              </div>
              <div className="reward-grid">
                {backend.rewards.map((reward) => (
                  <article className="reward-card" key={reward.id}>
                    <strong>{reward.name}</strong>
                    <p>{reward.description}</p>
                    <span>{reward.cost} pts</span>
                    <button className="outline-button" onClick={() => redeemReward(reward.id)}>
                      Canjear
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </section>
        )}
      </main>
    </div>
  );
}
