import { Panorama } from "@/components/Planet";
import { useSearchParams } from "react-router-dom";
import { Github, Search } from "lucide-react";
import { usePortfolio } from "@/contexts/PortfolioContext";
import ProjectList from "@/components/ProjectList";

export default function Projects() {
  const { portfolio: { projects, socialLinks } } = usePortfolio();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const filters = ["All", "Featured", ...new Set(projects.map(project => project.category))];
  const category = params.get("category");
  const filter = category && filters.includes(category) ? category : "All";
  function updateFilter(key: "category" | "q", value: string) {
    // The URL can be ahead of React's render when a selection and typing happen together.
    const next = new URLSearchParams(window.location.search);
    if (value && !(key === "category" && value === "All")) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  const results = projects.filter(p => {
    const matches = filter === "All" || (filter === "Featured" ? p.featured : p.category === filter);
    return matches && [p.name, p.aliases?.join(" "), p.description, p.contribution, p.category, ...p.techStack, ...p.features, p.problem, p.decision].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <div className="wrap page">
      <div className="page-title">
        <h1>Projects</h1>
        <Panorama scene="eclipse" />
        <a className="text-link" href={socialLinks.github} target="_blank" rel="noreferrer"><Github size={18} aria-hidden />GitHub profile</a>
      </div>
      <div className="project-tools">
        <div className="filters" role="group" aria-label="Filter projects">
          {filters.map(label => <button key={label} aria-pressed={filter === label} onClick={() => updateFilter("category", label)}>{label}</button>)}
        </div>
        <label className="search-box"><Search size={18} aria-hidden />
          <input type="search" aria-label="Search projects" placeholder="Find a project or tool" value={query} onChange={e => updateFilter("q", e.target.value)} />
        </label>
      </div>
      <h2 className="sr-only" aria-live="polite">{results.length} projects</h2>
      {results.length ? <ProjectList projects={results} /> : (
        <div className="empty">
          <p>No projects match your search.</p>
          <button className="text-link" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
        </div>
      )}
    </div>
  );
}
