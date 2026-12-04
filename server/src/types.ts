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

/** Direct answer to a client action: accepted, or refused with a displayable reason. */
export type Ack<Data extends object = object> = ({ ok: true } & Data) | { ok: false; reason: string };

export type ClientToServerEvents = {
  "room:join": (payload: { room: string }, ack: (response: Ack) => void) => void;
};

export type ServerToClientEvents = {
  "room:list": (rooms: readonly string[]) => void;
  "room:members": (pseudos: string[]) => void;
};

export type InterServerEvents = Record<string, never>;

export type SocketData = {
  participant: Participant;
};
