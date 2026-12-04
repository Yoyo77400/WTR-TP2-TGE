import { useEffect, useState, type FormEvent } from 'react'
import PollResultsList from './PollResultsList.tsx'
import { adminSocket } from './socket.ts'
import type { Poll, PollResults, PollState } from './types.ts'

const MAX_CHOICES = 4
const EMPTY_CHOICES: string[] = Array.from({ length: MAX_CHOICES }, () => '')

type Feedback = { kind: 'success' | 'error'; text: string }

function AdminApp() {
  const [token, setToken] = useState('')
  const [isConnected, setIsConnected] = useState(adminSocket.connected)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [rooms, setRooms] = useState<readonly string[]>([])
  const [polls, setPolls] = useState<PollState[]>([])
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
    const handlePollResults = ({ pollId, results }: { pollId: Poll['id']; results: PollResults }) => {
      setPolls((currentPolls) =>
        currentPolls.map((state) => (state.poll.id === pollId ? { ...state, results } : state)),
      )
    }

    adminSocket.on('connect', handleConnect)
    adminSocket.on('connect_error', handleConnectError)
    adminSocket.on('disconnect', handleDisconnect)
    adminSocket.on('room:list', handleRoomList)
    adminSocket.on('poll:list', setPolls)
    adminSocket.on('poll:results', handlePollResults)

    return () => {
      adminSocket.off('connect', handleConnect)
      adminSocket.off('connect_error', handleConnectError)
      adminSocket.off('disconnect', handleDisconnect)
      adminSocket.off('room:list', handleRoomList)
      adminSocket.off('poll:list', setPolls)
      adminSocket.off('poll:results', handlePollResults)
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
      setPolls((currentPolls) => [...currentPolls, { poll: response.poll, results: response.results }])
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
      setPolls((currentPolls) =>
        currentPolls.map((state) =>
          state.poll.id === pollId ? { poll: response.poll, results: response.results } : state,
        ),
      )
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
            {polls.map((state) => (
              <li key={state.poll.id}>
                {state.poll.room} — {state.poll.question} —{' '}
                {state.poll.open ? (
                  <button type="button" onClick={() => handleClosePoll(state.poll.id)}>
                    Clore
                  </button>
                ) : (
                  'clos'
                )}
                <PollResultsList state={state} />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

export default AdminApp
