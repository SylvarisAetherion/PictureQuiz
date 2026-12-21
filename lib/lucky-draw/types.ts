import { LuckyDrawParticipant } from "@/types";

export type Phase = "countdown" | "racing" | "result";

export interface RunnerState extends LuckyDrawParticipant {
  id: string;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  lane: number;
  type: "male" | "female";
  frame: number;
  isWinner: boolean;
  rank: number;
  progress: number; // 0 to 1
  shortName: string;
}

export interface AnimationConfig {
  width: number;
  height: number;
  vpx: number; // Virtual pixels multiplier (usually 1 or 1.5)
}

export interface RaceFrame {
  runners: RunnerState[];
  phase: Phase;
  elapsedTime: number;
  top5: { id: string; name: string; progress: number }[];
}

export interface Point {
  t: number;
  x: number;
}

export interface Trajectory {
  points: Point[];
}
