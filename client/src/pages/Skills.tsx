import { Panorama } from "@/components/Planet";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import CoreSkills from "@/components/CoreSkills";
import { usePortfolio } from "@/contexts/PortfolioContext";
import { highlights, skillInfo, skillQuery } from "@/data/skills";
import "@/styles/skills.css";

const groups = [
  ["frontend", "Frontend"],
  ["backend", "Backend & cloud"],
  ["database", "Databases"],
  ["languages", "Languages"],
  ["tools", "Tools"],
] as const;
const categories = [
  ["featured", "Core skills"],
  ["all", "All skills"],
  ["web", "Web Development"],
  ["database", "Database"],
  ["languages", "Languages"],
  ["tools", "Tools"],
  ["map", "Constellation"],
] as const;

export default function Skills() {
  const {
    portfolio: { skills, projects },
  } = usePortfolio();
  const [params, setParams] = useSearchParams();
  const category =
    categories.find(([key]) => key === params.get("category"))?.[0] ?? (params.get("q") ? "all" : "featured");
  const query = params.get("q") ?? "";
  const sections = groups.flatMap(([key, label]) => {
    if (
      category !== "all" &&
      category !== key &&
      !(category === "web" && ["frontend", "backend"].includes(key))
    )
      return [];
    const items = skills[key].filter(
      (name) =>
        name.toLowerCase().includes(query.trim().toLowerCase()) &&
        !(category === "all" && key === "languages" && skills.frontend.includes(name)),
    );
    return items.length ? [{ key, label, items }] : [];
  });
  const matchesSkill = (tag: string, term: string) => tag === term || tag.startsWith(term + " ");
  const visibleSkills =
    category === "featured" ? highlights.map(([name]) => name) : sections.flatMap((section) => section.items);
  const matchingTags = (stack: string[]) =>
    stack.filter((tag) => visibleSkills.some((name) => matchesSkill(tag, skillQuery(name))));
  const related = projects.filter((p) => matchingTags(p.techStack).length > 0);
  return (
    <div className="wrap page skill-page">
      <div className="page-title">
        <h1>Technical skills</h1>
        <Panorama scene="rings" />
        <Link className="text-link" to="/coding">
          Coding profiles <ArrowRight aria-hidden size={17} />
        </Link>
      </div>
      <div className="project-tools">
        <div className="filters" role="group" aria-label="Skill categories">
          {categories.map(([key, name]) => (
            <button key={key} aria-pressed={category === key} onClick={() => setParams({ category: key })}>
              {name}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={17} aria-hidden />
          <input
            type="search"
            aria-label="Search skills"
            placeholder="Search skills"
            value={query}
            onChange={(e) =>
              setParams(
                {
                  category: category === "featured" || category === "map" ? "all" : category,
                  q: e.target.value,
                },
                { replace: true },
              )
            }
          />
        </label>
      </div>
      {category === "featured" && <CoreSkills />}
      {category === "map" && <Constellation />}
      {sections.map(({ key, label, items }) => (
        <section className="skill-section" key={key}>
          <h2>
            {label} <span>{items.length}</span>
          </h2>
          <div className="skill-grid">
            {items.map((name) => {
              const { Icon, color, level } = skillInfo(name);
              const term = skillQuery(name);
              const linked = related.some((p) => p.techStack.some((tag) => matchesSkill(tag, term)));
              const content = (
                <>
                  <Icon className="skill-logo" color={color} size={29} aria-hidden />
                  <span>
                    <strong>{name}</strong>
                    {level && <small>{level}</small>}
                  </span>
                </>
              );
              return linked ? (
                <Link
                  key={name}
                  className="skill-item"
                  to={"/projects?q=" + encodeURIComponent(term)}
                  title={`See projects using ${name}`}
                >
                  {content}
                  <ArrowUpRight size={16} aria-hidden />
                  <span className="sr-only">View projects</span>
                </Link>
              ) : (
                <div className="skill-item" key={name}>
                  {content}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {category !== "map" && category !== "featured" && !sections.length && (
        <div className="empty" role="status">
          <p>No matching skills in this category.</p>
          <button className="text-link" onClick={() => setParams({ category: "all" })}>
            Show all skills
          </button>
        </div>
      )}
      {(category !== "all" || query.trim()) && related.length > 0 && (
        <section className="skill-section">
          <h2>Related projects</h2>
          <div className="skill-examples">
            {related.slice(0, 3).map((p) => (
              <Link to={"/projects?q=" + encodeURIComponent(p.name)} key={p.id}>
                {p.image && <img src={p.image} alt="" width={70} height={52} />}
                <span>
                  <strong>{p.name}</strong>
                  <small>{matchingTags(p.techStack).slice(0, 3).join(" · ")}</small>
                </span>
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Constellation() {
  const {
    portfolio: { projects },
  } = usePortfolio();
  const [params, setParams] = useSearchParams();
  const tools = [...new Set(projects.flatMap((p) => p.techStack))].filter(
    (tag) => projects.filter((p) => p.techStack.includes(tag)).length > 1,
  );
  const selected = params.get("tool") ?? "";
  const paths = projects.map((p, i) => {
    const row = Math.floor(i / 2);
    const y = row * 100 + 50;
    return {
      p,
      linked: !selected || p.techStack.includes(selected),
      d: `M300 200 Q300 ${y} ${i % 2 ? 510 : 90} ${y}`,
    };
  });
  return (
    <section className="skill-section">
      <h2>Shared technologies</h2>
      <div className="filters" role="group" aria-label="Highlight projects by technology">
        {["", ...tools].map((tool) => (
          <button
            key={tool}
            aria-pressed={tool === selected}
            onClick={() => setParams({ category: "map", tool }, { replace: true })}
          >
            {tool || "All projects"}
          </button>
        ))}
      </div>
      <div className="constellation">
        <svg viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden>
          {paths.map(({ p, linked, d }) => (
            <path key={p.id} d={d} stroke={linked ? "var(--brand)" : "var(--line)"} fill="none" />
          ))}
          <circle cx="300" cy="200" r="6" fill="var(--brand)" />
        </svg>
        {paths.map(({ p, linked }) => (
          <Link key={p.id} to={"/projects/" + p.id} data-active={linked}>
            {p.name}
            <small>{linked && selected ? selected : p.techStack.slice(0, 2).join(" · ")}</small>
          </Link>
        ))}
      </div>
    </section>
  );
}
