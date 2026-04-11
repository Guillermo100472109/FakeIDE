import { getStateSnapshot } from "../store/state.js";

let ioInstance = null;

export function registerSocketServer(io) {
  ioInstance = io;

  io.on("connection", (socket) => {
    socket.emit("system:ready", {
      connectedAt: Date.now(),
    });
    socket.emit("state:sync", getStateSnapshot());
  });
}

export function broadcastStreamUpdate(payload) {
  if (!ioInstance) {
    return;
  }

  ioInstance.emit("stream:update", payload);
}

export function broadcastStateSync(payload) {
  if (!ioInstance) {
    return;
  }

  ioInstance.emit("state:sync", payload);
}
