import { useEffect, useState } from "react";
import { ArrowUpRight, BookMarked, GitCommitHorizontal, Github, RefreshCw } from "lucide-react";
import { usePortfolio } from "@/contexts/PortfolioContext";
import { getActivity, type ActivityItem } from "@/services/githubApi";

export default function GitHubActivity() {
  const { portfolio: { projects, socialLinks: { github } } } = usePortfolio();
  const [activity, setActivity] = useState<Awaited<ReturnType<typeof getActivity>>>();
  const [tab, setTab] = useState<"commits" | "repositories">("commits");
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => request.abort(), 6500);
    setLoading(true);
    getActivity(github, request.signal, version > 0)
      .then(data => {
        if (!active) return;
        setActivity(data);
        if (!data.commits.length) setTab("repositories");
      })
      .catch(() => {
        if (active) { setActivity({commits: [], repositories: []}); setTab("repositories"); }
      })
      .finally(() => { clearTimeout(timeout); if (active) setLoading(false); });
    return () => { active = false; request.abort(); clearTimeout(timeout); };
  }, [github, version]);

  const saved = tab === "repositories" && !activity?.repositories.length;
  const items: ActivityItem[] = saved
    ? projects.filter(p => p.links.github).map(p => ({name:p.name, detail:p.category, url:p.links.github}))
    : activity?.[tab] ?? [];
  const Icon = tab === "commits" ? GitCommitHorizontal : BookMarked;
  return (
    <section id="activity" className="overview-panel github-activity" aria-label="GitHub activity">
      <div className="section-heading">
        <h2><Github aria-hidden />GitHub activity</h2>
        <button className="icon-action" title="Refresh GitHub activity" aria-label="Refresh GitHub activity"
          disabled={loading} onClick={() => setVersion(n => n+1)}>
          <RefreshCw className={loading ? "animate-spin" : ""} size={16} />
        </button>
      </div>
      <div className="activity-switch" role="group" aria-label="GitHub view">
        {(["commits", "repositories"] as const).map(key =>
          <button key={key} aria-pressed={tab === key} onClick={() => { setTab(key); setExpanded(false); }}>
            {key === "commits" ? "Commits" : "Repositories"}
          </button>
        )}
        <a className="text-link" href={github} target="_blank" rel="noreferrer">Profile <ArrowUpRight size={15} /></a>
      </div>
      {activity?.profile && <p>{activity.profile.public_repos} public repositories · {activity.profile.followers} followers{!!activity.commits.length && ` · ${activity.commits.length} recent commits`}</p>}
      {loading && !activity ? <p role="status">Checking GitHub…</p> : <>
        {saved && <p>GitHub unavailable. Showing saved project links.</p>}
        {!items.length && <p>Recent commits are unavailable. <a className="accent" href={github}>Visit GitHub</a></p>}
        <div className="activity-items" key={tab}>
          {items.slice(0, expanded ? items.length : 4).map(item => (
            <a href={item.url} key={item.url} target="_blank" rel="noreferrer" title={item.description || item.name}>
              <Icon size={17} aria-hidden /><span><strong>{item.name}</strong>{item.description && <small>{item.description}</small>}<small>{item.detail}</small></span>
              {item.date ? <time dateTime={item.date}>{new Date(item.date).toLocaleDateString("en-GB", { dateStyle:"medium" })}</time> : <ArrowUpRight size={17} />}
            </a>
          ))}
        </div>
        <div className="activity-actions">
          {items.length > 4 && <button className="text-link" aria-expanded={expanded}
          onClick={() => setExpanded(v => !v)}>{expanded ? "Show less" : "Show more"}</button>}
          <a className="text-link" href={github + "?tab=repositories"} target="_blank" rel="noreferrer">All repositories <ArrowUpRight size={14} aria-hidden /></a>
          {activity?.checked && <small>Checked {new Date(activity.checked).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small>}
        </div>
      </>}
    </section>
  );
}
