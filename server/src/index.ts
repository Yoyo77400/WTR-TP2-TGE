import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";

const PORT = 4000;
const CLIENT_ORIGIN = "http://localhost:3000";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN },
  transports: ["websocket"],
});

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

io.on("connection", (socket) => {
  console.log(`socket connected: ${socket.id}`);
});

httpServer.listen(PORT, () => {
  console.log(`server listening on port ${PORT}`);
});
