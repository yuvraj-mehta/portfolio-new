import { getCodingPlatformsApiUrl } from "./apiConfig";

export type Contest = { time: number; rating: number; name: string };

export interface PlatformStats {
  profile: {
    rating?: number; instituteRank?: string; rank?: string; maxRating?: number;
    currentStreak?: number; maxStreak?: number; codingScore?: number;
  };
  problemsSolved: { total: number; easy?: number; medium?: number; hard?: number; unrated?: number };
  contests?: { history?: Contest[]; attendedCount?: number; bestRank?: number; topPercentage?: string | number; globalRanking?: number };
  achievements?: { streaks?: { totalActiveDays?: number } };
  lastUpdated?: string;
}

export type AllPlatformStats = Partial<Record<"leetcode" | "gfg" | "codechef" | "codeforces", PlatformStats | null>>;

export async function getAllPlatformData(signal: AbortSignal): Promise<AllPlatformStats> {
  const res = await fetch(`${getCodingPlatformsApiUrl()}/codingPlatforms/all`, { signal });
  if (!res.ok) throw new Error("Coding profiles unavailable");
  const result = await res.json();
  if (!result.success || !result.data) throw new Error("Missing profile data");
  return result.data;
}
