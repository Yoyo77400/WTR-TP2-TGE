import {
  ADMIN_NAMESPACE,
  ROOMS,
  countResults,
  findOpenPoll,
  findVote,
  participants,
  polls,
  sessions,
  toPollState,
  votes,
} from "./state.js";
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
    const rawSessionId: unknown = socket.handshake.auth.sessionId;
    const sessionId = typeof rawSessionId === "string" ? rawSessionId : "";
    const existingParticipant = participants.get(pseudo);
    const existingSession = sessions.get(pseudo);

    // After a network cut the client may come back before the server noticed the old socket died:
    // the same session takes its pseudo back instead of being refused.
    const isSameSession = sessionId !== "" && existingSession?.sessionId === sessionId;
    if (existingParticipant !== undefined && !isSameSession) {
      next(new Error(`Le pseudo « ${pseudo} » est déjà pris`));
      return;
    }

    const participant: Participant = existingParticipant ?? { pseudo, room: null };
    participants.set(pseudo, participant);
    sessions.set(pseudo, { sessionId, socketId: socket.id });
    socket.data.participant = participant;
    if (existingSession !== undefined) {
      io.sockets.sockets.get(existingSession.socketId)?.disconnect(true);
    }
    next();
  });

  io.on("connection", (socket) => {
    const { participant } = socket.data;

    if (participant.room !== null) {
      void socket.join(participant.room);
    }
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

      const openPoll = findOpenPoll(room);
      ack({
        ok: true,
        poll: openPoll === undefined ? null : toPollState(openPoll),
        myChoice: openPoll === undefined ? null : (findVote(openPoll.id, participant.pseudo)?.choice ?? null),
      });
    });

    socket.on("poll:vote", ({ pollId, choice }, ack) => {
      const poll = polls.find((candidate) => candidate.id === pollId);

      if (poll === undefined) {
        ack({ ok: false, reason: "Sondage introuvable" });
        return;
      }
      if (!poll.open) {
        ack({ ok: false, reason: "Sondage clos" });
        return;
      }
      if (participant.room !== poll.room) {
        ack({ ok: false, reason: "Vous n'êtes pas dans la salle de ce sondage" });
        return;
      }
      if (!poll.choices.includes(choice)) {
        ack({ ok: false, reason: "Choix inconnu" });
        return;
      }
      if (findVote(poll.id, participant.pseudo) !== undefined) {
        ack({ ok: false, reason: "Vous avez déjà voté" });
        return;
      }

      votes.push({ pollId: poll.id, pseudo: participant.pseudo, choice });

      const payload = { pollId: poll.id, results: countResults(poll) };
      io.to(poll.room).emit("poll:results", payload);
      io.of(ADMIN_NAMESPACE).emit("poll:results", payload);
      ack({ ok: true });
    });

    socket.on("disconnect", () => {
      if (sessions.get(participant.pseudo)?.socketId !== socket.id) {
        return;
      }
      sessions.delete(participant.pseudo);
      participants.delete(participant.pseudo);
      if (participant.room !== null) {
        emitMembers(participant.room);
      }
    });
  });
}
