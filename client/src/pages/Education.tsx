import { Panorama } from "@/components/Planet";
import { ArrowRight, Award, GraduationCap, School } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolio } from "@/contexts/PortfolioContext";
import Timeline from "@/components/Timeline";
import { roleAnchor } from "@/data/timeline";

const examples: Record<string,string> = {
  "Data Structures & Algorithms": "watt-when",
  "Computer Networks": "syncspace",
  "Database Management Systems": "bookhive",
  "Artificial Intelligence": "vasundhra",
};

export default function Education() {
  const { portfolio: { education, certifications } } = usePortfolio();
  const entries = education.map(item => ({
    id: roleAnchor(item.level), title: item.degree,
    icon: item.cgpa ? GraduationCap : School, current: item.status === "current",
    period: item.duration.replace(" - ", " – "), organization: item.institution,
    location: item.institution.includes(item.location.split(",")[0]) ? undefined : item.location, type: item.level,
    grade: item.cgpa ? "CGPA " + item.cgpa : item.percentage,
    details: <>
      <h3>Coursework</h3>
      <div className="tags">{item.courses.map(c => examples[c] ? <span key={c}><Link to={"/projects/"+examples[c]}>{c} ↗</Link></span> : <span key={c}>{c}</span>)}</div>
      {!!item.activities?.length && <><h3>Activities</h3><p>{item.activities.join(" · ")}</p></>}
      {!!item.achievements?.length && <><h3>Achievements</h3><p>{item.achievements.join(" · ")}</p></>}
    </>,
  }));
  return (
    <div className="wrap page">
      <div className="page-title">
        <h1>Education</h1>
        <Panorama scene="horizon" />
        <Link className="text-link" to="/experience">Experience timeline <ArrowRight size={17} aria-hidden /></Link>
      </div>
      <div className="timeline-layout">
        <Timeline title="Academic timeline" entries={entries} />
        <aside className="timeline-side">
          <h2>Certifications</h2>
          <div>
            {certifications.map(cert => (
              <article key={cert.title}>
                <small><Award size={18} aria-hidden />{cert.issuer} · {cert.year}</small>
                <h3>{cert.title}</h3><p>{cert.description}</p>
                <Link className="text-link" to="/skills?category=web">Web development skills <ArrowRight size={17} aria-hidden /></Link>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
