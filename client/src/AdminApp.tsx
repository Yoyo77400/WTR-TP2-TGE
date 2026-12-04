import { useEffect, useState, type FormEvent } from 'react'
import { adminSocket } from './socket.ts'
import type { Poll } from './types.ts'

const MAX_CHOICES = 4
const EMPTY_CHOICES: string[] = Array.from({ length: MAX_CHOICES }, () => '')

type Feedback = { kind: 'success' | 'error'; text: string }

function AdminApp() {
  const [token, setToken] = useState('')
  const [isConnected, setIsConnected] = useState(adminSocket.connected)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [rooms, setRooms] = useState<readonly string[]>([])
  const [polls, setPolls] = useState<Poll[]>([])
  const [room, setRoom] = useState('')
  const [question, setQuestion] = useState('')
  const [choices, setChoices] = useState(EMPTY_CHOICES)

  useEffect(() => {
    const handleConnect = () => {
      setIsConnected(true)
      setFeedback(null)
    }
    const handleConnectError = (connectError: Error) => setFeedback({ kind: 'error', text: connectError.message })
    const handleDisconnect = () => setIsConnected(false)
    const handleRoomList = (roomList: readonly string[]) => {
      setRooms(roomList)
      setRoom(roomList[0] ?? '')
    }

    adminSocket.on('connect', handleConnect)
    adminSocket.on('connect_error', handleConnectError)
    adminSocket.on('disconnect', handleDisconnect)
    adminSocket.on('room:list', handleRoomList)
    adminSocket.on('poll:list', setPolls)

    return () => {
      adminSocket.off('connect', handleConnect)
      adminSocket.off('connect_error', handleConnectError)
      adminSocket.off('disconnect', handleDisconnect)
      adminSocket.off('room:list', handleRoomList)
      adminSocket.off('poll:list', setPolls)
    }
  }, [])

  const handleLogin = (event: FormEvent) => {
    event.preventDefault()
    adminSocket.auth = { token }
    adminSocket.connect()
  }

  const handleChoiceChange = (index: number, value: string) => {
    setChoices(choices.map((choice, choiceIndex) => (choiceIndex === index ? value : choice)))
  }

  const handleOpenPoll = (event: FormEvent) => {
    event.preventDefault()
    adminSocket.emit('poll:open', { room, question, choices }, (response) => {
      if (!response.ok) {
        setFeedback({ kind: 'error', text: response.reason })
        return
      }
      setPolls((currentPolls) => [...currentPolls, response.poll])
      setQuestion('')
      setChoices(EMPTY_CHOICES)
      setFeedback({ kind: 'success', text: `Sondage ouvert dans ${response.poll.room}` })
    })
  }

  const handleClosePoll = (pollId: Poll['id']) => {
    adminSocket.emit('poll:close', { pollId }, (response) => {
      if (!response.ok) {
        setFeedback({ kind: 'error', text: response.reason })
        return
      }
      setPolls((currentPolls) => currentPolls.map((poll) => (poll.id === pollId ? response.poll : poll)))
      setFeedback({ kind: 'success', text: `Sondage clos dans ${response.poll.room}` })
    })
  }

  return (
    <main>
      <h1>Espace animateur</h1>
      {feedback !== null && <p role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.text}</p>}

      {!isConnected && (
        <form onSubmit={handleLogin}>
          <label>
            Token <input type="password" value={token} onChange={(event) => setToken(event.target.value)} />
          </label>
          <button type="submit">Entrer</button>
        </form>
      )}

      {isConnected && (
        <>
          <h2>Ouvrir un sondage</h2>
          <form onSubmit={handleOpenPoll}>
            <p>
              <label>
                Salle{' '}
                <select value={room} onChange={(event) => setRoom(event.target.value)}>
                  {rooms.map((roomName) => (
                    <option key={roomName}>{roomName}</option>
                  ))}
                </select>
              </label>
            </p>
            <p>
              <label>
                Question <input value={question} onChange={(event) => setQuestion(event.target.value)} />
              </label>
            </p>
            {choices.map((choice, index) => (
              <p key={index}>
                <label>
                  Choix {index + 1}{' '}
                  <input value={choice} onChange={(event) => handleChoiceChange(index, event.target.value)} />
                </label>
              </p>
            ))}
            <button type="submit">Ouvrir</button>
          </form>

          <h2>Sondages</h2>
          <ul>
            {polls.map((poll) => (
              <li key={poll.id}>
                {poll.room} — {poll.question} ({poll.choices.join(', ')}) —{' '}
                {poll.open ? (
                  <button type="button" onClick={() => handleClosePoll(poll.id)}>
                    Clore
                  </button>
                ) : (
                  'clos'
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

export default AdminApp
