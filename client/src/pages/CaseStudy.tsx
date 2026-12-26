import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, Play, RotateCcw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { usePortfolio } from "@/contexts/PortfolioContext";
import NotFound from "./NotFound";
import "@/styles/study.css";

const Demo = lazy(() => import("@/components/ProjectDemos"));

class DemoBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">The demo could not load. The walkthrough and project links are still available.</p>
    ) : (
      this.props.children
    );
  }
}

export default function CaseStudy() {
  const { slug } = useParams();
  const {
    portfolio: { projects },
  } = usePortfolio();
  const index = projects.findIndex((item) => item.id === slug);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  if (index < 0) return <NotFound />;
  const project = projects[index];
  const { architecture, links } = project;
  const next = projects[(index + 1) % projects.length];
  const previous = projects[(index + projects.length - 1) % projects.length];
  return (
    <article className="wrap page study">
      <div className="study-intro">
        <Link to="/projects" className="text-link">
          <ArrowLeft size={16} /> All projects
        </Link>
        <span>
          {project.category} · {project.status}
        </span>
      </div>
      <header className="study-hero">
        <h1>{project.name}</h1>
        <p>{project.description}</p>
        <div className="tags">
          {project.techStack.map((tool) => (
            <Link key={tool} to={"/projects?q=" + encodeURIComponent(tool)}>
              {tool}
            </Link>
          ))}
        </div>
        <div className="actions">
          <a href="#demonstration" className="action">
            Explore demo <Play size={15} />
          </a>
          {Object.entries(links).map(([key, href]) => (
            <a className="text-link" key={key} href={href} target="_blank" rel="noreferrer">
              {key === "github" ? "Source code" : key === "live" ? "Live app" : "Video"}{" "}
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
        <img
          decoding="async"
          src={project.image}
          alt={project.id === "portfolio-website" ? "Earlier portfolio design" : ""}
        />
      </header>
      <div className="study-sections">
        <section>
          <h2>The problem</h2>
          <p>{project.problem}</p>
        </section>
        <section>
          <h2>{project.contribution ? "My contribution" : "Project scope"}</h2>
          <p>{project.contribution ?? project.features.join(" ")}</p>
        </section>
      </div>
      <section className="demo-shell" id="demonstration">
        <div>
          <h2>{project.demo}</h2>
          <p>Interactive example · Runs locally in this browser</p>
        </div>
        <button className="action secondary" onClick={() => setRun(run + 1)}>
          {run ? (
            <>
              <RotateCcw size={16} /> Reset demo
            </>
          ) : (
            <>
              <Play size={16} /> Try demo
            </>
          )}
        </button>
        {run > 0 && (
          <section key={run} className="demo" aria-label="Interactive demo">
            <DemoBoundary>
              <Suspense fallback={<p role="status">Loading demo…</p>}>
                <Demo id={project.id} />
              </Suspense>
            </DemoBoundary>
          </section>
        )}
      </section>
      <div className="study-sections">
        <section className="architecture">
          <h2>Architecture</h2>
          <div role="group" aria-label="Explore the architecture">
            {architecture.map(({ title }, i) => (
              <button key={title} aria-pressed={step === i} onClick={() => setStep(i)}>
                <small>0{i + 1}</small>
                {title}
                {i < architecture.length - 1 && <ChevronRight size={16} />}
              </button>
            ))}
          </div>
          <p aria-live="polite">{architecture[step]?.detail}</p>
        </section>
        <section>
          <h2>Engineering decision</h2>
          <p>{project.decision}</p>
        </section>
        <section>
          <h2>Results and limits</h2>
          <p>{project.limitation}</p>
        </section>
        {project.preview && (
          <details>
            <summary>
              {slug === "portfolio-website" ? "See the earlier portfolio" : "View product screenshot"}
            </summary>
            <img src={project.preview} loading="lazy" alt={project.name + " interface"} />
          </details>
        )}
      </div>
      <nav aria-label="More case studies" className="study-nav">
        <Link to={"/projects/" + previous.id}>
          <small>Previous project</small>
          <ArrowLeft size={16} />
          {previous.name}
        </Link>
        <Link to={"/projects/" + next.id}>
          <small>Next project</small>
          {next.name}
          <ArrowRight size={16} />
        </Link>
      </nav>
    </article>
  );
}
