import type { Server } from "socket.io";

export type Participant = {
  pseudo: string;
  room: string | null;
};

export type Poll = {
  id: number;
  room: string;
  question: string;
  choices: string[];
  open: boolean;
};

export type Vote = {
  pollId: Poll["id"];
  pseudo: Participant["pseudo"];
  choice: string;
};

/** Ties a pseudo to the browser tab that owns it, so that tab can reconnect under the same pseudo. */
export type Session = {
  sessionId: string;
  socketId: string;
};

/** Direct answer to a client action: accepted, or refused with a displayable reason. */
export type Ack<Data extends object = object> = ({ ok: true } & Data) | { ok: false; reason: string };

export type PollDraft = Pick<Poll, "room" | "question" | "choices">;

export type PollResults = Record<string, number>;

export type PollState = {
  poll: Poll;
  results: PollResults;
};

export type JoinedRoom = {
  poll: PollState | null;
  myChoice: Vote["choice"] | null;
};

export type ClientToServerEvents = {
  "room:join": (payload: { room: string }, ack: (response: Ack<JoinedRoom>) => void) => void;
  "poll:open": (payload: PollDraft, ack: (response: Ack<PollState>) => void) => void;
  "poll:close": (payload: { pollId: Poll["id"] }, ack: (response: Ack<PollState>) => void) => void;
  "poll:vote": (payload: Pick<Vote, "pollId" | "choice">, ack: (response: Ack) => void) => void;
};

export type ServerToClientEvents = {
  "room:list": (rooms: readonly string[]) => void;
  "room:members": (pseudos: string[]) => void;
  "poll:list": (polls: PollState[]) => void;
  "poll:opened": (state: PollState) => void;
  "poll:closed": (state: PollState) => void;
  "poll:results": (payload: { pollId: Poll["id"]; results: PollResults }) => void;
};

export type InterServerEvents = Record<string, never>;

export type SocketData = {
  participant: Participant;
};

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
