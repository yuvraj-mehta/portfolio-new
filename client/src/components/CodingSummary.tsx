import type { PlatformStats } from "@/services/codingPlatformsApi";

export default function CodingSummary({ data }: { data?: PlatformStats | null }) {
  if (!data) return null;
  const { contests, profile, problemsSolved, lastUpdated } = data;
  const percentile = parseFloat(String(contests?.topPercentage));
  const metrics = [
    contests?.attendedCount > 0 && `${contests.attendedCount} contests`,
    contests?.bestRank > 0 && `Best rank #${contests.bestRank}`,
    contests?.globalRanking > 0 && `Global rank #${contests.globalRanking}`,
    percentile > 0 && `Top ${percentile}%`,
    profile?.currentStreak != null && `Streak ${profile.currentStreak} days`,
    profile?.maxStreak > 0 && `Best streak ${profile.maxStreak} days`,
    profile?.codingScore > 0 && `Score ${profile.codingScore}`,
    data.achievements?.streaks?.totalActiveDays > 0 && `${data.achievements.streaks.totalActiveDays} active days`,
  ].filter(Boolean);
  const breakdown = ["Easy", "Medium", "Hard", "Unrated"].flatMap(label => {
    const count = problemsSolved?.[label.toLowerCase()];
    return Number.isInteger(count) && count >= 0 ? [`${count} ${label.toLowerCase()}`] : [];
  });
  return <>
    {!!metrics.length && <small>{metrics.join(" · ")}</small>}
    {!!breakdown.length && <small>{breakdown.join(" · ")}</small>}
    {lastUpdated && Number.isFinite(Date.parse(lastUpdated)) && <time dateTime={lastUpdated}>
      Updated {new Date(lastUpdated).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
    </time>}
  </>;
}
