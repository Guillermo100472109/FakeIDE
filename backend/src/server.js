import http from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { loadPersistedState } from "./services/persistenceService.js";
import { registerSocketServer } from "./websocket/socketServer.js";

await loadPersistedState();

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.frontendOrigin,
  },
});

registerSocketServer(io);

server.listen(config.port, () => {
  console.log(`FakeIDE backend listening on http://localhost:${config.port}`);
});
