import cors from "cors";
import express from "express";
import chatRoutes from "./routes/chat.js";
import eventRoutes from "./routes/events.js";
import healthRoutes from "./routes/health.js";
import historyRoutes from "./routes/history.js";
import rewardsRoutes from "./routes/rewards.js";
import stateRoutes from "./routes/state.js";
import systemRoutes from "./routes/system.js";
import { config } from "./config.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: config.frontendOrigin,
    }),
  );
  app.use(express.json());

  app.get("/", (_request, response) => {
    response.json({
      name: "fakeide-backend",
      version: "0.1.0",
      endpoints: [
        "/health",
        "/state",
        "/chat/messages",
        "/event",
        "/rewards",
        "/rewards/redeem",
        "/history/events",
        "/history/chat",
        "/history/alerts",
        "/system/status",
        "/system/toggle",
      ],
    });
  });

  app.use("/health", healthRoutes);
  app.use("/state", stateRoutes);
  app.use("/chat", chatRoutes);
  app.use("/event", eventRoutes);
  app.use("/rewards", rewardsRoutes);
  app.use("/history", historyRoutes);
  app.use("/system", systemRoutes);

  return app;
}
