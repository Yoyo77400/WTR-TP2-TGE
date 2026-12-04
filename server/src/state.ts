import type { Participant, Poll, PollResults, PollState, Session, Vote } from "./types.js";

export const ADMIN_NAMESPACE = "/admin";
export const ROOMS: readonly string[] = ["Amphi A", "Salle Web", "Salle IA"];

export const participants = new Map<Participant["pseudo"], Participant>();
export const sessions = new Map<Participant["pseudo"], Session>();
export const polls: Poll[] = [];
export const votes: Vote[] = [];

export function findOpenPoll(room: string): Poll | undefined {
  return polls.find((poll) => poll.room === room && poll.open);
}

export function findVote(pollId: Poll["id"], pseudo: Participant["pseudo"]): Vote | undefined {
  return votes.find((vote) => vote.pollId === pollId && vote.pseudo === pseudo);
}

export function countResults(poll: Poll): PollResults {
  const results: PollResults = Object.fromEntries(poll.choices.map((choice) => [choice, 0]));
  for (const vote of votes) {
    if (vote.pollId === poll.id) {
      results[vote.choice] = (results[vote.choice] ?? 0) + 1;
    }
  }
  return results;
}

export function toPollState(poll: Poll): PollState {
  return { poll, results: countResults(poll) };
}
