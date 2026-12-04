import { ROOMS, participants } from "./state.js";
import type { AppServer, Participant } from "./types.js";

export function registerParticipantNamespace(io: AppServer): void {
  function pseudosIn(room: string): string[] {
    return [...participants.values()]
      .filter((participant) => participant.room === room)
      .map((participant) => participant.pseudo);
  }

  function emitMembers(room: string): void {
    io.to(room).emit("room:members", pseudosIn(room));
  }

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
}
