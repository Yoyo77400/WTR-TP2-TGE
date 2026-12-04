import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  InterServerEvents,
  Participant,
  ServerToClientEvents,
  SocketData,
} from "./types.js";

const PORT = 4000;
const CLIENT_ORIGIN = "http://localhost:3000";
const ROOMS: readonly string[] = ["Amphi A", "Salle Web", "Salle IA"];

const participants = new Map<Participant["pseudo"], Participant>();

const app = express();
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
  cors: { origin: CLIENT_ORIGIN },
  transports: ["websocket"],
});

function pseudosIn(room: string): string[] {
  return [...participants.values()]
    .filter((participant) => participant.room === room)
    .map((participant) => participant.pseudo);
}

function emitMembers(room: string): void {
  io.to(room).emit("room:members", pseudosIn(room));
}

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

io.use((socket, next) => {
  const rawPseudo: unknown = socket.handshake.auth.pseudo;
  const pseudo = typeof rawPseudo === "string" ? rawPseudo.trim() : "";

  if (pseudo === "") {
    next(new Error("Pseudo obligatoire"));
    return;
  }
  if (participants.has(pseudo)) {
    next(new Error(`Le pseudo « ${pseudo} » est déjà pris`));
    return;
  }

  const participant: Participant = { pseudo, room: null };
  participants.set(pseudo, participant);
  socket.data.participant = participant;
  next();
});

io.on("connection", (socket) => {
  const { participant } = socket.data;

  socket.emit("room:list", ROOMS);

  socket.on("room:join", async ({ room }, ack) => {
    if (!ROOMS.includes(room)) {
      ack({ ok: false, reason: "Salle inconnue" });
      return;
    }

    const previousRoom = participant.room;
    if (previousRoom !== null && previousRoom !== room) {
      await socket.leave(previousRoom);
      participant.room = null;
      emitMembers(previousRoom);
    }

    await socket.join(room);
    participant.room = room;
    emitMembers(room);
    ack({ ok: true });
  });

  socket.on("disconnect", () => {
    participants.delete(participant.pseudo);
    if (participant.room !== null) {
      emitMembers(participant.room);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`server listening on port ${PORT}`);
});
