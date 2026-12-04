export type Poll = {
  id: number
  room: string
  question: string
  choices: string[]
  open: boolean
}

export type Ack<Data extends object = object> = ({ ok: true } & Data) | { ok: false; reason: string }

export type PollDraft = Pick<Poll, 'room' | 'question' | 'choices'>

export type ClientToServerEvents = {
  'room:join': (payload: { room: string }, ack: (response: Ack) => void) => void
  'poll:open': (payload: PollDraft, ack: (response: Ack<{ poll: Poll }>) => void) => void
  'poll:close': (payload: { pollId: Poll['id'] }, ack: (response: Ack<{ poll: Poll }>) => void) => void
}

export type ServerToClientEvents = {
  'room:list': (rooms: readonly string[]) => void
  'room:members': (pseudos: string[]) => void
  'poll:list': (polls: Poll[]) => void
}
