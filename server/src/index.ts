import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
import { registerAdminNamespace } from "./admin.js";
import { registerParticipantNamespace } from "./participants.js";
import type { AppServer } from "./types.js";

const PORT = 4000;
const CLIENT_ORIGIN = "http://localhost:3000";
const PING_INTERVAL_MS = 5000;
const PING_TIMEOUT_MS = 5000;

const app = express();
const httpServer = createServer(app);
const io: AppServer = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN },
  transports: ["websocket"],
  pingInterval: PING_INTERVAL_MS,
  pingTimeout: PING_TIMEOUT_MS,
});

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

registerParticipantNamespace(io);
registerAdminNamespace(io);

httpServer.listen(PORT, () => {
  console.log(`server listening on port ${PORT}`);
});
