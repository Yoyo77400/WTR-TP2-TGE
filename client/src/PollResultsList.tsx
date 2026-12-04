import type { PollState } from './types.ts'

type PollResultsListProps = {
  state: PollState
  myChoice?: string | null
  onVote?: (choice: string) => void
}

function PollResultsList({ state, myChoice = null, onVote }: PollResultsListProps) {
  const { poll, results } = state
  const canVote = onVote !== undefined && poll.open && myChoice === null

  return (
    <ul>
      {poll.choices.map((choice) => (
        <li key={choice}>
          {choice} : {results[choice] ?? 0} vote(s)
          {choice === myChoice && ' — votre choix'}
          {canVote && (
            <>
              {' '}
              <button type="button" onClick={() => onVote(choice)}>
                Voter
              </button>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

export default PollResultsList
