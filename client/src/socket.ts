import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from './types.ts'

const SERVER_URL = 'http://localhost:4000'
const ADMIN_NAMESPACE = '/admin'

const SOCKET_OPTIONS = { autoConnect: false, transports: ['websocket'] }

export const participantSocket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SERVER_URL, SOCKET_OPTIONS)
export const adminSocket = io(`${SERVER_URL}${ADMIN_NAMESPACE}`, SOCKET_OPTIONS)
