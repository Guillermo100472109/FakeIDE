# FakeIDE Integration Contracts

Este documento está pensado para repartir al compañero del plugin y al del frontend. El backend ya implementa estos contratos y ellos deben adaptarse a esto, no al revés.

## Base URL

- Backend local: `http://localhost:3000`
- Socket.IO: `http://localhost:3000`

## 1. Contrato para el plugin

El plugin solo debe detectar eventos del IDE y hacer `POST /event`.

### Endpoint

- `POST /event`

### Payload mínimo

```json
{
  "type": "coding",
  "timestamp": 1710000000
}
```

### Payload recomendado

```json
{
  "type": "coding",
  "timestamp": 1710000000,
  "project": "FakeIDE",
  "metadata": {
    "fileName": "Main.kt",
    "language": "kotlin"
  }
}
```

### Eventos permitidos desde plugin

- `coding`
- `idle`
- `run`
- `error`
- `commit`
- `focus_gain`
- `focus_lost`
- `function_complete`
- `docs_active`

### Ejemplos útiles

```json
{
  "type": "run",
  "timestamp": 1710000300,
  "project": "FakeIDE",
  "metadata": {
    "configuration": "App"
  }
}
```

```json
{
  "type": "error",
  "timestamp": 1710000400,
  "project": "FakeIDE",
  "metadata": {
    "message": "NullPointerException"
  }
}
```

```json
{
  "type": "function_complete",
  "timestamp": 1710000500,
  "project": "FakeIDE",
  "metadata": {
    "functionName": "processEvent"
  }
}
```

### Reglas prácticas para el plugin

- Throttle de `coding`: máximo 1 evento por segundo.
- Enviar `timestamp` como Unix timestamp en segundos.
- No bloquear el hilo del IDE con la petición HTTP.
- Ignorar errores de red silenciosamente o loguearlos sin romper el IDE.
- Si hay botón ON/OFF en el plugin, debe usar `POST /system/toggle`.

### ON/OFF global

- `POST /system/toggle`

```json
{
  "enabled": true
}
```

## 2. Contrato para el frontend

El frontend no necesita conocer el plugin. Solo debe consumir estado HTTP y escuchar Socket.IO.

### Endpoints HTTP

- `GET /state`
- `GET /rewards`
- `POST /rewards/redeem`
- `GET /history/chat?limit=20`
- `GET /history/alerts?limit=20`
- `GET /history/events?limit=20`
- `GET /system/status`

### Socket events

- `system:ready`
- `state:sync`
- `stream:update`

### `state:sync`

Se usa para hidratar o resincronizar toda la UI.

```json
{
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
```

### `stream:update`

Se usa para actualizar chat, score, viewers y notificaciones en tiempo real.

```json
{
  "score": 25,
  "viewers": 14,
  "streak": 3,
  "delta": 5,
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

Notas para frontend:

- `message` se mantiene por compatibilidad.
- `messages[]` es el nuevo formato preferido para pintar chat multiusuario.
- Cada mensaje puede incluir `role` y `personaId` para estilos visuales distintos.
- `author` ya no es fijo por personaje: se genera dinámicamente siguiendo patrones por rol.

### Cámara desde frontend

La webcam debe manejarse desde navegador. El frontend detecta presencia localmente y manda eventos al backend.

Evento recomendado:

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

### Tienda / recompensas

Lista:

- `GET /rewards`

Canje:

- `POST /rewards/redeem`

```json
{
  "rewardId": "neon_cursor"
}
```

## 3. Flujo de integración recomendado

1. Arrancar backend.
2. Frontend hace `GET /state` y se conecta por Socket.IO.
3. Plugin empieza a mandar `POST /event`.
4. Frontend actualiza UI con `stream:update`.
5. Si usáis cámara, la web manda `camera_presence`.

## 4. Checklist por compañero

### Plugin

- Detectar `coding`, `idle`, `run`, `error`, `commit`.
- Añadir `focus_gain` y `focus_lost` si da tiempo.
- Enviar `POST /event`.
- Añadir botón ON/OFF opcional con `POST /system/toggle`.

### Frontend

- Conectar Socket.IO.
- Pintar `chatHistory`, `score`, `viewers`, `streak`.
- Cargar `GET /rewards`.
- Implementar canje con `POST /rewards/redeem`.
- Mostrar `alertHistory`.
- Añadir cámara opcional y emitir `camera_presence`.
