import { Panorama } from "@/components/Planet";
import { ArrowUpRight, ArrowRight, Medal, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolio } from "@/contexts/PortfolioContext";
import { roleAnchor, roleIcon } from "@/data/timeline";
import Timeline from "@/components/Timeline";

export default function Experience() {
  const { portfolio: { experience, personalInfo, achievements } } = usePortfolio();
  const entries = experience.map(item => ({
    id: roleAnchor(item.role), title: item.role, icon: roleIcon(item.role),
    current: item.period.endsWith("Present"), organization: item.organization, period: item.period,
    type: item.type, location: item.location,
    details: <>
      <p>{item.description}</p>
      {!!item.highlights?.length && <ul className="role-highlights">
        {item.highlights.map(text => <li key={text}>{text}</li>)}
      </ul>}
      <div className="tags">{item.skills.map(tag => <span key={tag}>{tag}</span>)}</div>
    </>,
  }));
  return (
    <div className="wrap page">
      <div className="page-title">
        <h1>Experience</h1>
        <Panorama scene="lunar" />
        <a className="text-link" href={personalInfo.resume} target="_blank" rel="noreferrer">View résumé <ArrowUpRight size={18} aria-hidden /></a>
      </div>
      <div className="timeline-layout">
        <Timeline title="Role timeline" entries={entries} />
        <aside className="timeline-side">
          <h2>Achievements</h2>
          <div>
            {achievements.awards.map((award, i) => (
              <article key={award.title}>
                <small>{i === 0 ? <Trophy size={18} /> : <Medal size={18} />}{award.year}</small>
                <h3>{award.title}</h3>
                <p>{award.description}</p>
              </article>
            ))}
          </div>
          <Link to="/education" className="text-link">Academic timeline <ArrowRight size={17} aria-hidden /></Link>
        </aside>
      </div>
    </div>
  );
}
