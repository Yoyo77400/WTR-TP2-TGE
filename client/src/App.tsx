import { useEffect, useState } from 'react'
import { participantSocket } from './socket.ts'

function App() {
  const [isConnected, setIsConnected] = useState(participantSocket.connected)

  useEffect(() => {
    const handleConnect = () => setIsConnected(true)
    const handleDisconnect = () => setIsConnected(false)

    participantSocket.on('connect', handleConnect)
    participantSocket.on('disconnect', handleDisconnect)

    return () => {
      participantSocket.off('connect', handleConnect)
      participantSocket.off('disconnect', handleDisconnect)
    }
  }, [])

  return (
    <main>
      <h1>Sondages en direct</h1>
      <p>{isConnected ? 'Connecté au serveur' : 'Déconnecté'}</p>
      <button type="button" onClick={() => participantSocket.connect()} disabled={isConnected}>
        Se connecter
      </button>
    </main>
  )
}

export default App
