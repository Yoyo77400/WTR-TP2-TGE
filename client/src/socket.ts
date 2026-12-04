import { io } from 'socket.io-client'

const SERVER_URL = 'http://localhost:4000'
const ADMIN_NAMESPACE = '/admin'

// autoConnect is off: a socket connects on form submit, never on component mount.
const SOCKET_OPTIONS = { autoConnect: false, transports: ['websocket'] }

export const participantSocket = io(SERVER_URL, SOCKET_OPTIONS)
export const adminSocket = io(`${SERVER_URL}${ADMIN_NAMESPACE}`, SOCKET_OPTIONS)
