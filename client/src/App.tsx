import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import PollResultsList from './PollResultsList.tsx'
import { SESSION_ID, participantSocket } from './socket.ts'
import type { Poll, PollResults, PollState } from './types.ts'

type ConnectionStatus = 'loggedOut' | 'connected' | 'reconnecting'

function App() {
  const [pseudo, setPseudo] = useState('')
  const [status, setStatus] = useState<ConnectionStatus>('loggedOut')
  const [error, setError] = useState<string | null>(null)
  const [rooms, setRooms] = useState<readonly string[]>([])
  const [currentRoom, setCurrentRoom] = useState<string | null>(null)
  const [members, setMembers] = useState<string[]>([])
  const [pollState, setPollState] = useState<PollState | null>(null)
  const [myChoice, setMyChoice] = useState<string | null>(null)
  const lastRoomRef = useRef<string | null>(null)

  const joinRoom = useCallback((room: string) => {
    participantSocket.emit('room:join', { room }, (response) => {
      if (!response.ok) {
        setError(response.reason)
        return
      }
      lastRoomRef.current = room
      setCurrentRoom(room)
      setPollState(response.poll)
      setMyChoice(response.myChoice)
      setError(null)
    })
  }, [])

  useEffect(() => {
    const handleConnect = () => {
      setStatus('connected')
      setError(null)
      if (lastRoomRef.current !== null) {
        joinRoom(lastRoomRef.current)
      }
    }
    const handleConnectError = (connectError: Error) => {
      setError(connectError.message)
      if (participantSocket.active) {
        return
      }
      lastRoomRef.current = null
      setStatus('loggedOut')
      setCurrentRoom(null)
      setMembers([])
      setPollState(null)
      setMyChoice(null)
    }
    const handleDisconnect = () => setStatus('reconnecting')
    const handlePollOpened = (state: PollState) => {
      setPollState(state)
      setMyChoice(null)
    }
    const handlePollResults = ({ pollId, results }: { pollId: Poll['id']; results: PollResults }) => {
      setPollState((current) => (current?.poll.id === pollId ? { ...current, results } : current))
    }

    participantSocket.on('connect', handleConnect)
    participantSocket.on('connect_error', handleConnectError)
    participantSocket.on('disconnect', handleDisconnect)
    participantSocket.on('room:list', setRooms)
    participantSocket.on('room:members', setMembers)
    participantSocket.on('poll:opened', handlePollOpened)
    participantSocket.on('poll:closed', setPollState)
    participantSocket.on('poll:results', handlePollResults)

    return () => {
      participantSocket.off('connect', handleConnect)
      participantSocket.off('connect_error', handleConnectError)
      participantSocket.off('disconnect', handleDisconnect)
      participantSocket.off('room:list', setRooms)
      participantSocket.off('room:members', setMembers)
      participantSocket.off('poll:opened', handlePollOpened)
      participantSocket.off('poll:closed', setPollState)
      participantSocket.off('poll:results', handlePollResults)
    }
  }, [joinRoom])

  const handleLogin = (event: FormEvent) => {
    event.preventDefault()
    participantSocket.auth = { pseudo, sessionId: SESSION_ID }
    participantSocket.connect()
  }

  const handleVote = (pollId: Poll['id'], choice: string) => {
    participantSocket.emit('poll:vote', { pollId, choice }, (response) => {
      if (!response.ok) {
        setError(response.reason)
        return
      }
      setMyChoice(choice)
      setError(null)
    })
  }

  return (
    <main>
      <h1>Sondages en direct</h1>
      {error !== null && <p role="alert">{error}</p>}

      {status === 'reconnecting' && <p role="status">Connexion perdue, reconnexion en cours…</p>}

      {status === 'loggedOut' && (
        <form onSubmit={handleLogin}>
          <label>
            Pseudo <input value={pseudo} onChange={(event) => setPseudo(event.target.value)} />
          </label>
          <button type="submit">Entrer</button>
        </form>
      )}

      {status !== 'loggedOut' && (
        <>
          <p>Connecté en tant que {pseudo.trim()}</p>

          <h2>Salles</h2>
          <ul>
            {rooms.map((room) => (
              <li key={room}>
                <button type="button" onClick={() => joinRoom(room)} disabled={room === currentRoom}>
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

              <h2>Sondage</h2>
              {pollState === null ? (
                <p>Aucun sondage en cours.</p>
              ) : (
                <>
                  <p>
                    {pollState.poll.question}
                    {!pollState.poll.open && ' — sondage clos, résultats finaux'}
                  </p>
                  <PollResultsList
                    state={pollState}
                    myChoice={myChoice}
                    onVote={(choice) => handleVote(pollState.poll.id, choice)}
                  />
                </>
              )}
            </>
          )}
        </>
      )}
    </main>
  )
}

export default App
