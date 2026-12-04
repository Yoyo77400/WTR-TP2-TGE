import { useEffect, useState, type FormEvent } from 'react'
import { participantSocket } from './socket.ts'

function App() {
  const [pseudo, setPseudo] = useState('')
  const [isConnected, setIsConnected] = useState(participantSocket.connected)
  const [error, setError] = useState<string | null>(null)
  const [rooms, setRooms] = useState<readonly string[]>([])
  const [currentRoom, setCurrentRoom] = useState<string | null>(null)
  const [members, setMembers] = useState<string[]>([])

  useEffect(() => {
    const handleConnect = () => {
      setIsConnected(true)
      setError(null)
    }
    const handleConnectError = (connectError: Error) => setError(connectError.message)
    const handleDisconnect = () => {
      setIsConnected(false)
      setCurrentRoom(null)
      setMembers([])
    }

    participantSocket.on('connect', handleConnect)
    participantSocket.on('connect_error', handleConnectError)
    participantSocket.on('disconnect', handleDisconnect)
    participantSocket.on('room:list', setRooms)
    participantSocket.on('room:members', setMembers)

    return () => {
      participantSocket.off('connect', handleConnect)
      participantSocket.off('connect_error', handleConnectError)
      participantSocket.off('disconnect', handleDisconnect)
      participantSocket.off('room:list', setRooms)
      participantSocket.off('room:members', setMembers)
    }
  }, [])

  const handleLogin = (event: FormEvent) => {
    event.preventDefault()
    participantSocket.auth = { pseudo }
    participantSocket.connect()
  }

  const handleJoin = (room: string) => {
    participantSocket.emit('room:join', { room }, (response) => {
      if (response.ok) {
        setCurrentRoom(room)
        setError(null)
      } else {
        setError(response.reason)
      }
    })
  }

  return (
    <main>
      <h1>Sondages en direct</h1>
      {error !== null && <p role="alert">{error}</p>}

      {!isConnected && (
        <form onSubmit={handleLogin}>
          <label>
            Pseudo <input value={pseudo} onChange={(event) => setPseudo(event.target.value)} />
          </label>
          <button type="submit">Entrer</button>
        </form>
      )}

      {isConnected && (
        <>
          <p>Connecté en tant que {pseudo.trim()}</p>

          <h2>Salles</h2>
          <ul>
            {rooms.map((room) => (
              <li key={room}>
                <button type="button" onClick={() => handleJoin(room)} disabled={room === currentRoom}>
                  {room}
                </button>
              </li>
            ))}
          </ul>

          {currentRoom !== null && (
            <>
              <h2>Présents dans {currentRoom}</h2>
              <ul>
                {members.map((member) => (
                  <li key={member}>{member}</li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </main>
  )
}

export default App
