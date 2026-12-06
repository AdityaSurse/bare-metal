import type {
  AnnouncementResponse,
  ApiErrorResponse,
  ArchiveDayResponse,
  ArchiveListResponse,
  DailyResponse,
  FinishDailyRequest,
  FinishDailyResponse,
  PacksResponse,
  PlayerStatsResponse,
  RevealResponse,
  StartDailyRequest,
  StartDailyResponse,
  SubmitGuessRequest,
  SubmitGuessResponse,
  UnlimitedResponse,
} from "./types";

export class ApiClientError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json()) as T | ApiErrorResponse;
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiClientError(response.status, message);
  }

  return data as T;
}

export function getDaily(): Promise<DailyResponse> {
  return requestJson<DailyResponse>("/api/daily");
}

export function startDaily(
  body: StartDailyRequest
): Promise<StartDailyResponse> {
  return requestJson<StartDailyResponse>("/api/daily/start", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function submitDaily(
  body: SubmitGuessRequest
): Promise<SubmitGuessResponse> {
  return requestJson<SubmitGuessResponse>("/api/daily/submit", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function finishDaily(
  body: FinishDailyRequest
): Promise<FinishDailyResponse> {
  return requestJson<FinishDailyResponse>("/api/daily/finish", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getUnlimited(
  seed: number,
  pack?: string
): Promise<UnlimitedResponse> {
  const query = pack ? `?${new URLSearchParams({ pack }).toString()}` : "";
  return requestJson<UnlimitedResponse>(`/api/unlimited/${seed}${query}`);
}

export function submitUnlimited(
  seed: number,
  body: SubmitGuessRequest & { archive?: boolean; pack?: string }
): Promise<SubmitGuessResponse> {
  return requestJson<SubmitGuessResponse>(`/api/unlimited/${seed}/submit`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getArchive(): Promise<ArchiveListResponse> {
  return requestJson<ArchiveListResponse>("/api/archive");
}

export function getArchiveDay(dailyNum: number): Promise<ArchiveDayResponse> {
  return requestJson<ArchiveDayResponse>(`/api/archive/${dailyNum}`);
}

export function getReveal(
  dailyNum: number,
  playerId: string
): Promise<RevealResponse> {
  const query = new URLSearchParams({ playerId }).toString();
  return requestJson<RevealResponse>(`/api/daily/${dailyNum}/reveal?${query}`);
}

export function getPacks(): Promise<PacksResponse> {
  return requestJson<PacksResponse>("/api/packs");
}

export function getAnnouncement(): Promise<AnnouncementResponse> {
  return requestJson<AnnouncementResponse>("/api/announcements/current");
}

export function getPlayerStats(playerId: string): Promise<PlayerStatsResponse> {
  return requestJson<PlayerStatsResponse>(`/api/player/${playerId}`);
}
