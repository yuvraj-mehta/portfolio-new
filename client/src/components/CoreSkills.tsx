import { usePortfolio } from "@/contexts/PortfolioContext";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { highlights, skillInfo } from "@/data/skills";

export default function CoreSkills() {
  const {portfolio:{projects}} = usePortfolio();
  return (
    <section className="core-skills">
      <h2>Self-assessed proficiency</h2>
      <p>Choose a skill to see its level and any matching projects.</p>
      <div>
        {highlights.map(([name, value]) => {
          const count = projects.filter(p => p.techStack.includes(name)).length;
          const { Icon, color } = skillInfo(name);
          return (
            <Link key={name} to={"/skills?q=" + encodeURIComponent(name)} title={`Explore ${name}`}>
              <Icon size={24} color={color} aria-hidden className="skill-logo" />
              {name} <small>{value}%</small><ArrowUpRight size={16} aria-hidden />
              <small className="skill-count">{count ? count + (count === 1 ? " project" : " projects") : "No linked projects"}</small>
              <span aria-hidden><i style={{ width: value + "%", background: color }} /></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
