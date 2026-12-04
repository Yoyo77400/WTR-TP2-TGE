import { ADMIN_NAMESPACE, ROOMS, findOpenPoll, polls, toPollState } from "./state.js";
import type { AppServer, Poll } from "./types.js";

const MIN_CHOICES = 2;
const MAX_CHOICES = 4;

let nextPollId = 1;

export function registerAdminNamespace(io: AppServer): void {
  const adminNamespace = io.of(ADMIN_NAMESPACE);

  adminNamespace.use((socket, next) => {
    const token: unknown = socket.handshake.auth.token;

    if (typeof token !== "string" || token !== process.env.ADMIN_TOKEN) {
      next(new Error("Token animateur invalide"));
      return;
    }
    next();
  });

  adminNamespace.on("connection", (socket) => {
    socket.emit("room:list", ROOMS);
    socket.emit("poll:list", polls.map(toPollState));

    socket.on("poll:open", (draft, ack) => {
      const question = draft.question.trim();
      const choices = draft.choices.map((choice) => choice.trim()).filter((choice) => choice !== "");

      if (!ROOMS.includes(draft.room)) {
        ack({ ok: false, reason: "Salle inconnue" });
        return;
      }
      if (question === "") {
        ack({ ok: false, reason: "Question obligatoire" });
        return;
      }
      if (choices.length < MIN_CHOICES || choices.length > MAX_CHOICES) {
        ack({ ok: false, reason: `Il faut entre ${MIN_CHOICES} et ${MAX_CHOICES} choix` });
        return;
      }
      if (new Set(choices).size !== choices.length) {
        ack({ ok: false, reason: "Les choix doivent être différents" });
        return;
      }
      if (findOpenPoll(draft.room) !== undefined) {
        ack({ ok: false, reason: "Un sondage est déjà ouvert dans cette salle" });
        return;
      }

      const poll: Poll = { id: nextPollId, room: draft.room, question, choices, open: true };
      nextPollId += 1;
      polls.push(poll);

      const state = toPollState(poll);
      io.to(poll.room).emit("poll:opened", state);
      ack({ ok: true, ...state });
    });

    socket.on("poll:close", ({ pollId }, ack) => {
      const poll = polls.find((candidate) => candidate.id === pollId);

      if (poll === undefined) {
        ack({ ok: false, reason: "Sondage introuvable" });
        return;
      }
      if (!poll.open) {
        ack({ ok: false, reason: "Sondage déjà clos" });
        return;
      }

      poll.open = false;

      const state = toPollState(poll);
      io.to(poll.room).emit("poll:closed", state);
      ack({ ok: true, ...state });
    });
  });
}
