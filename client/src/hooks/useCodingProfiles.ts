import { profiles } from "@/data/profiles";
import { usePortfolio } from "@/contexts/PortfolioContext";
import { useLiveCodingStats } from "@/hooks/useLiveCodingStats";

export function useCodingProfiles() {
  const { portfolio: { achievements, socialLinks } } = usePortfolio();
  const { stats, isLoading, failed, refetch } = useLiveCodingStats();

  const rows = profiles.map(([key, label, Icon]) => {
    const stored = achievements.competitiveProgramming[key];
    const data = stats?.[key === "geeksforgeeks" ? "gfg" : key];
    const total = data?.problemsSolved?.total;
    const hasCount = Number.isInteger(total) && total >= 0;
    const rank = key === "geeksforgeeks";
    const metric = rank ? Number(data?.profile?.instituteRank) : data?.profile?.rating;
    const hasMetric = Number.isFinite(metric) && metric > 0;
    return {
      key, data, label, Icon, url: socialLinks[key],
      solved: hasCount ? total : Number(stored.problemsSolved),
      metricLabel: rank ? "Institute rank" : "Rating",
      score: hasMetric ? metric : ("rating" in stored ? stored.rating : stored.rank),
      source: failed || !(hasCount || hasMetric) ? "Saved" : hasCount && hasMetric ? "Updated" : "Partly updated",
    };
  });

  const total = rows.reduce((sum, row) => sum + row.solved, 0);
  return { rows, total, isLoading, failed, refetch, cp: achievements.competitiveProgramming };
}
