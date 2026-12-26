import { useState } from "react";
import type { Contest } from "@/services/codingPlatformsApi";
import { Panorama } from "@/components/Planet";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { SiLeetcode, SiCodechef, SiGeeksforgeeks, SiCodeforces } from "react-icons/si";
import "@/styles/coding.css";
import CodingSummary from "@/components/CodingSummary";
import Count from "@/components/Count";
import GitHubActivity from "@/components/GitHubActivity";
import { useCodingProfiles } from "@/hooks/useCodingProfiles";

export default function Coding() {
  const { rows, total, isLoading, failed, refetch, cp } = useCodingProfiles();
  const history = rows.find((row) => row.key === "codeforces")?.data?.contests?.history;
  const difficulty = cp.leetcode.difficulty;
  const counts = rows.find((row) => row.key === "leetcode")?.data?.problemsSolved;
  const hasBreakdown = counts && [counts.easy, counts.medium, counts.hard].every(Number.isFinite);
  const breakdown = hasBreakdown
    ? [counts.easy!, counts.medium!, counts.hard!]
    : difficulty && [difficulty.easy, difficulty.medium, difficulty.hard];
  const badges = {
    leetcode: cp.leetcode.percentile,
    codechef: cp.codechef.stars + " " + cp.codechef.division,
    codeforces: cp.codeforces.rank,
    geeksforgeeks: "Institute rank #" + cp.geeksforgeeks.rank,
  };
  return (
    <div className="wrap page reading">
      <div className="page-title">
        <h1>Coding profiles</h1>
        <Panorama scene="horizon" />
        <button className="text-link" onClick={refetch} disabled={isLoading}>
          <RefreshCw aria-hidden size={16} />
          {isLoading ? "Checking…" : "Refresh"}
        </button>
      </div>
      <p className="coding-total" aria-live="polite">
        <strong>
          <Count value={total} />
        </strong>{" "}
        problems solved across four platforms
      </p>
      <div className="platforms">
        {rows.map(({ key, data, label, Icon, url, solved, metricLabel, score, source }) => (
          <article key={label} className="platform">
            <a className="profile-link" href={url} target="_blank" rel="noreferrer">
              <h2>
                <Icon aria-hidden size={24} />
                {label}
                <ArrowUpRight size={17} aria-hidden />
              </h2>
              <div>
                <span>Solved</span>
                <b>
                  <Count value={solved} />
                </b>
              </div>
              <div>
                <span>{metricLabel}</span>
                <b>{score}</b>
              </div>
              <span className="source">{source}</span>
            </a>
            <details className="more-details">
              <summary>Profile details</summary>
              <div className="profile-details">
                <small>
                  {cp[key].joined && `Joined ${cp[key].joined} · `}
                  {data?.profile?.rank || badges[key]}
                </small>
                {key === "leetcode" && !data && (
                  <>
                    <small>
                      Global rank #{cp.leetcode.globalRanking} · Peak rating {cp.leetcode.maxRating}
                    </small>
                    {difficulty && (
                      <small>
                        {difficulty.easy} easy · {difficulty.medium} medium · {difficulty.hard} hard
                      </small>
                    )}
                  </>
                )}
                <CodingSummary data={data} />
              </div>
            </details>
          </article>
        ))}
      </div>
      <p className="stats-note" role="status">
        {failed
          ? "The refresh failed. Showing the last available numbers."
          : "Saved figures fill in when a platform doesn’t return a count or rating."}
      </p>
      {breakdown && (
        <section className="difficulty">
          <h2>LeetCode by difficulty</h2>
          <small>{hasBreakdown ? "Platform breakdown" : "Saved breakdown"}</small>
          <div>
            {breakdown.map((value, i) => (
              <i key={i} style={{ flex: value }} />
            ))}
          </div>
          {breakdown.map((value, i) => (
            <span key={i}>
              {["Easy", "Medium", "Hard"][i]} {value}
            </span>
          ))}
        </section>
      )}
      {Array.isArray(history) && <RatingChart history={history} />}
      <div className="overview-grid coding-extras">
        <section className="overview-panel">
          <div className="section-heading">
            <h2>Contest highlights</h2>
          </div>
          <p className="stats-note">From my saved competition records</p>
          <div className="contest-list">
            <div>
              <SiLeetcode aria-hidden />
              <span>
                LeetCode<small>Contest percentile</small>
              </span>
              <b>{cp.leetcode.percentile}</b>
            </div>
            <div>
              <SiCodeforces aria-hidden />
              <span>
                Codeforces<small>Peak rating</small>
              </span>
              <b>{cp.codeforces.maxRating}</b>
            </div>
            <div>
              <SiCodechef aria-hidden />
              <span>
                CodeChef
                <small>
                  {cp.codechef.stars} · {cp.codechef.division} · Peak rating
                </small>
              </span>
              <b>{cp.codechef.maxRating}</b>
            </div>
            <div>
              <SiGeeksforgeeks aria-hidden />
              <span>
                GeeksforGeeks<small>Institute rank</small>
              </span>
              <b>#{cp.geeksforgeeks.rank}</b>
            </div>
          </div>
        </section>
        <GitHubActivity />
      </div>
    </div>
  );
}

function RatingChart({ history }: { history: Contest[] }) {
  const [position, select] = useState<number>();
  const rows = history
    .filter(
      (item) =>
        item?.name &&
        typeof item.name === "string" &&
        Number.isFinite(item.time) &&
        Number.isFinite(item.rating),
    )
    .sort((a, b) => a.time - b.time);
  if (!rows.length) return null;
  const i = Math.min(position ?? rows.length - 1, rows.length - 1);
  const item = rows[i];
  const ratings = rows.map((r) => r.rating);
  const min = Math.min(...ratings);
  const range = Math.max(1, Math.max(...ratings) - min);
  const x = (index: number) => (rows.length === 1 ? 300 : 8 + (584 * index) / (rows.length - 1));
  const y = (v: number) => 104 - (92 * (v - min)) / range;
  return (
    <section className="rating-chart">
      <h2>Codeforces rating</h2>
      <output htmlFor="contest">
        {item.name} · {new Date(item.time * 1000).toLocaleDateString("en-GB", { timeZone: "UTC" })} ·{" "}
        <strong>{item.rating}</strong>
      </output>
      <svg viewBox="0 0 600 116" preserveAspectRatio="none" aria-hidden>
        <polyline
          points={ratings.map((v, j) => x(j) + "," + y(v)).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx={x(i)} cy={y(item.rating)} r="5" fill="var(--ink)" />
      </svg>
      {rows.length > 1 && (
        <input
          id="contest"
          aria-label="Select contest"
          aria-valuetext={item.name + " rating " + item.rating}
          type="range"
          min={0}
          max={rows.length - 1}
          value={i}
          onChange={(e) => select(+e.target.value)}
        />
      )}
    </section>
  );
}
