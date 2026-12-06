import type { Category, TierIndex, TierName, ZoneInfo } from "@/lib/scoring";

export interface ApiErrorResponse {
  error: string;
}

export interface PublicPrompt {
  slot: number;
  id: string;
  text: string;
  category: Category;
}

export interface DailyResponse {
  dailyNumber: number;
  prompts: PublicPrompt[];
}

export interface StartDailyRequest {
  playerId: string;
}

export interface GuessSummaryItem {
  slot: number;
  promptId: string;
  promptText: string;
  display: string | null;
  tierIndex: TierIndex | null;
  tierName: TierName | null;
  points: number;
  timedOut: boolean;
}

export interface BestAnswerSummary {
  slot: number;
  promptId: string;
  display: string;
  tierIndex: TierIndex;
  tierName: TierName;
  points: number;
}

export interface RunSummary {
  dailyNumber?: number;
  seed?: number;
  score: number;
  depthNm: number;
  depthFormatted: string;
  zone: ZoneInfo;
  guesses: GuessSummaryItem[];
  bestAnswer: BestAnswerSummary | null;
}

export type StartDailyResponse =
  | {
      alreadyPlayed: true;
      summary: RunSummary;
    }
  | {
      alreadyPlayed: false;
      runId: string;
      dailyNumber: number;
      score: number;
      nextSlot: number;
      guesses: GuessSummaryItem[];
    };

export interface SubmitGuessRequest {
  playerId: string;
  slot: number;
  guess: string;
  clientElapsedMs: number;
}

export type SubmitGuessResponse =
  | {
      status: "scored";
      display: string;
      tierIndex: TierIndex;
      tierName: TierName;
      points: number;
      runScore: number;
      depthNm: number;
      zone: ZoneInfo;
      pickRatePct?: number;
    }
  | {
      status: "timeout";
      display: null;
      tierIndex: null;
      tierName: null;
      points: 0;
      runScore: number;
      depthNm: number;
      zone: ZoneInfo;
    }
  | {
      status: "invalid" | "ambiguous";
    };

export interface FinishDailyRequest {
  playerId: string;
}

export type FinishDailyResponse = RunSummary;

export interface UnlimitedResponse {
  seed: number;
  prompts: PublicPrompt[];
}

export interface ArchiveEntry {
  dailyNumber: number;
  date: string;
}

export interface ArchiveListResponse {
  todayDailyNumber: number;
  archive: ArchiveEntry[];
}

export interface ArchiveDayResponse {
  dailyNumber: number;
  date: string;
  mode: "unlimited";
  prompts: PublicPrompt[];
}

export interface PackInfo {
  id: string;
  name: string;
  description: string;
  promptCount: number;
}

export interface PacksResponse {
  packs: PackInfo[];
}

export interface CurrentAnnouncement {
  id: string;
  message: string;
  startsAt: string;
  endsAt: string;
}

export interface AnnouncementResponse {
  announcement: CurrentAnnouncement | null;
}

export interface RevealAnswerItem {
  answerId: string;
  display: string;
  count: number;
  pickPct: number;
  tierIndex: TierIndex;
}

export interface RevealPromptItem {
  slot: number;
  promptId: string;
  promptText: string;
  totalPicks: number;
  topAnswers: RevealAnswerItem[];
}

export interface RevealResponse {
  dailyNumber: number;
  prompts: RevealPromptItem[];
}

export interface PlayerDailyHistoryItem {
  dailyNumber: number;
  score: number;
  depthNm: number;
  zone: number;
}

export interface PlayerStatsResponse {
  playerId: string;
  todayDailyNumber: number;
  dailyHistory: PlayerDailyHistoryItem[];
}
