import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Hero } from "@/components/Hero";
import SectionHeading from "@/components/SectionHeading";
import ProjectList from "@/components/ProjectList";
import { usePortfolio } from "@/contexts/PortfolioContext";
import { roleAnchor } from "@/data/timeline";
import "@/styles/overview.css";

export default function Overview() {
  const { portfolio: { projects, experience } } = usePortfolio();
  return (
    <>
      <Hero />
      <div className="wrap">
        <section id="projects" className="home-section">
          <ProjectList carousel projects={projects.filter(p => p.featured)} />
        </section>
        <section id="timeline" className="home-section">
          <SectionHeading to="/experience" link="Full timeline">Experience</SectionHeading>
          <ol className="journey">
            {experience.slice(0,3).map(item => (
              <li key={item.role}>
                <Link to={"/experience#" + roleAnchor(item.role)}>
                  <div>
                    <h3>{item.role}</h3>
                    <p>{item.organization}</p>
                  </div>
                  <small>{item.period}</small>
                  <ChevronRight size={18} aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
