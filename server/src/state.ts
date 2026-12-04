import type { Participant, Poll } from "./types.js";

export const ROOMS: readonly string[] = ["Amphi A", "Salle Web", "Salle IA"];

export const participants = new Map<Participant["pseudo"], Participant>();
export const polls: Poll[] = [];
