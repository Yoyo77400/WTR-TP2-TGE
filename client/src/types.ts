export type Ack<Data extends object = object> = ({ ok: true } & Data) | { ok: false; reason: string }

export type ClientToServerEvents = {
  'room:join': (payload: { room: string }, ack: (response: Ack) => void) => void
}

export type ServerToClientEvents = {
  'room:list': (rooms: readonly string[]) => void
  'room:members': (pseudos: string[]) => void
}
