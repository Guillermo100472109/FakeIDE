# FakeIDE

FakeIDE es un proyecto distribuido para simular una experiencia de streaming mientras programas.

<!-- Plugin description -->
Plugin JetBrains + backend en tiempo real + frontend web para convertir eventos de desarrollo en chat ficticio, puntuación y métricas de audiencia.
<!-- Plugin description end -->

## Estructura

- `src/`: plugin JetBrains basado en IntelliJ Platform.
- `backend/`: servidor Node.js con Express + Socket.IO.
- `docs/`: contratos de integración para el equipo.
- `frontend/`: overlay/vista web (React + Vite).

## Ejecución manual (plugin -> vista web)

1. Levanta el backend (API + Socket.IO) en `http://localhost:3000`:

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

2. Levanta la vista web (Vite) y abre la URL que te imprima (normalmente `http://localhost:5173`):

```bash
cd frontend
npm install
npm run dev
```

3. Arranca un IDE sandbox con el plugin cargado (desarrollo):

```bash
./gradlew runIde
```

4. En el IDE sandbox, abre la tool window `Streamer Status` (menú `View` -> `Tool Windows` -> `Streamer Status`) y verifica que sincroniza con el backend.

5. Genera eventos (escribir código, ejecutar, provocar error, etc.) y mira la vista web en el navegador: deberías ver actualizaciones en tiempo real vía Socket.IO.

## Backend MVP

La base del backend incluye:

- `POST /event` para recibir eventos del plugin
- `GET /health` para comprobar estado
- `GET /state` para sincronizar frontend
- `GET /rewards` para listar cosméticos/recompensas
- `POST /rewards/redeem` para canjear puntos
- `GET /history/events`, `GET /history/chat`, `GET /history/alerts`
- `GET /system/status` y `POST /system/toggle`
- `Socket.IO` para emitir `stream:update`
- `Socket.IO` para emitir `state:sync`
- sistema de puntuación en memoria
- persistencia simple en JSON
- viewers simulados
- sistema de rachas
- historial de chat y alertas
- inventario de recompensas
- generación de mensaje con OpenAI o fallback local

### Eventos soportados

- `coding`
- `idle`
- `run`
- `error`
- `commit`
- `focus_gain`
- `focus_lost`
- `function_complete`
- `docs_active`
- `camera_presence`
- `subscription`
- `bits`

### Payload de entrada

```json
{
  "type": "coding",
  "timestamp": 1710000000,
  "project": "FakeIDE",
  "metadata": {
    "fileName": "Main.kt"
  }
}
```

Ejemplos adicionales:

```json
{
  "type": "camera_presence",
  "timestamp": 1710000100,
  "metadata": {
    "present": true,
    "eyesOnScreen": true,
    "confidence": 0.91
  }
}
```

```json
{
  "type": "function_complete",
  "timestamp": 1710000200,
  "project": "FakeIDE",
  "metadata": {
    "functionName": "processEvent"
  }
}
```

### Evento Socket.IO de salida

```json
{
  "score": 25,
  "viewers": 14,
  "delta": 5,
  "streak": 3,
  "message": {
    "author": "ByteGoblin",
    "role": "hater",
    "personaId": "hater_lagzero",
    "text": "clean code arc unlocked",
    "kind": "chat",
    "source": "fallback"
  },
  "messages": [
    {
      "author": "BugHunterQA",
      "role": "detector_de_fallos",
      "personaId": "qa_bughunter",
      "text": "yo no confiaría sin tests",
      "kind": "chat",
      "source": "openai"
    },
    {
      "author": "LagZero",
      "role": "hater",
      "personaId": "hater_lagzero",
      "text": "eso explotó rapidísimo, impresionante",
      "kind": "chat",
      "source": "fallback"
    }
  ],
  "alerts": [],
  "event": {
    "type": "coding",
    "timestamp": 1710000000,
    "project": "FakeIDE",
    "metadata": {
      "fileName": "Main.kt"
    }
  }
}
```

### Estado completo

`GET /state`

```json
{
  "ok": true,
  "state": {
    "score": 125,
    "viewers": 18,
    "streak": 6,
    "totalEvents": 12,
    "eventHistory": [],
    "inventory": [],
    "chatHistory": [],
    "alertHistory": [],
    "lastEventAt": 1710000200,
    "lastEventType": "function_complete",
    "enabled": true
  }
}
```

### Recompensas

`GET /rewards`

`POST /rewards/redeem`

```json
{
  "rewardId": "neon_cursor"
}
```

### Sistema ON/OFF

`GET /system/status`

`POST /system/toggle`

```json
{
  "enabled": true
}
```

Si `enabled` es `false`, el backend ignora eventos entrantes sin romper la integración.

### Historial

- `GET /history/events?limit=20`
- `GET /history/chat?limit=20`
- `GET /history/alerts?limit=20`

## Arranque del backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
npm test
```

Si configuras `OPENAI_API_KEY`, intentará generar mensajes con OpenAI. Si no, usará mensajes fallback.

## Prueba rápida

```bash
curl -X POST http://localhost:3000/event \
  -H "Content-Type: application/json" \
  -d '{"type":"coding","timestamp":1710000000,"project":"FakeIDE","metadata":{"fileName":"Main.kt"}}'
```

```bash
curl http://localhost:3000/state
```

```bash
curl http://localhost:3000/rewards
```

```bash
curl -X POST http://localhost:3000/system/toggle \
  -H "Content-Type: application/json" \
  -d '{"enabled":true}'
```

## Siguiente integración

- El plugin debe enviar eventos HTTP a `POST /event`.
- El frontend debe escuchar `stream:update` y `state:sync`.
- El frontend debe preferir `messages[]` si existe y usar `message` como compatibilidad.
- El frontend no debe asumir usernames fijos: `author` cambia dinámicamente por rol.
- La web de cámara puede enviar `camera_presence`.
- La tienda del frontend debe usar `GET /rewards` y `POST /rewards/redeem`.
- El botón ON/OFF del plugin o frontend debe usar `POST /system/toggle`.
- El frontend puede hidratar chat y alertas con `/history/chat` y `/history/alerts`.
- Los contratos de integración están resumidos en `docs/integration-contracts.md`.
