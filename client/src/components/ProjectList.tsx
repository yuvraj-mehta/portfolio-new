import { motion, useMotion } from "@/scene/motion";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import useEmblaCarousel from "embla-carousel-react";
import { useEffect, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, FolderCode, Github, PlayCircle, X } from "lucide-react";
import SectionHeading from "./SectionHeading";
import type { Project } from "@/data/types";

const summaries: Record<string, string> = {
  "watt-when": "Neighbourhood energy scheduling",
  syncspace: "Video calls and shared whiteboards",
  vasundhra: "Cross-sensor satellite search", smartstock: "Inventory and order tracking",
  bookhive: "Digital library for students",
  "portfolio-website": "My interactive portfolio",
  ecoguardian: "Community waste reporting",
  stickify: "Colour-coded notes and collections",
};

function tiltCard(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || motion.matches) return;
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - .5;
  const y = (event.clientY - box.top) / box.height - .5;
  card.style.transform = `perspective(950px) rotateX(${-y * 5}deg) rotateY(${x * 6}deg)`;
}

function ProjectLinks({ project, compact = false }: { project: Project; compact?: boolean }) {
  const { github, live, video } = project.links;
  return (
    <div className="project-links">
      {github && <a href={github} target="_blank" rel="noreferrer"><Github size={16} aria-hidden />{compact ? "Source" : "Source code"}</a>}
      {live && <a href={live} target="_blank" rel="noreferrer">{compact ? "Live" : "Live demo"} <ArrowUpRight size={16} aria-hidden /></a>}
      {video && <a href={video} target="_blank" rel="noreferrer"><PlayCircle size={16} aria-hidden />{compact ? "Video" : "Watch demo"}</a>}
    </div>
  );
}

function ProjectImage({ project, preview = false }: { project: Project; preview?: boolean }) {
  const [failed, setFailed] = useState(false);
  const label = project.id === "portfolio-website" ? "Earlier portfolio design" : project.name + (project.preview ? " screenshot" : " project artwork");
  if (failed && preview) return <p>Screenshot unavailable.</p>;
  return <>
    {!preview && <div className="cover-fallback" aria-hidden><FolderCode size={42} /></div>}
    {!failed && <img src={preview ? project.preview : project.image ?? project.preview} width={900} height={507}
    decoding="async" loading="lazy" alt={preview ? label : ""} referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
  </>;
}

function FeaturedGallery({ children }: { children: ReactNode }) {
  const mode = useMotion();
  const [ref, api] = useEmblaCarousel({ align: "start", slidesToScroll: 1,
    duration: mode === "reduced" ? 0 : 25 });
  const [position, setPosition] = useState({ index: 0, count: 1 });
  useEffect(() => {
    if (!api) return;
    const sync = () => setPosition({ index: api.selectedScrollSnap(), count: api.scrollSnapList().length });
    sync();
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("reInit", sync); };
  }, [api]);
  return (
    <div className="gallery" role="region" aria-label="Featured work" aria-roledescription="carousel"
      onKeyDown={event => {
        if (event.key === "ArrowLeft") api?.scrollPrev();
        if (event.key === "ArrowRight") api?.scrollNext();
      }}>
      <SectionHeading to="/projects" link="All projects">Featured projects</SectionHeading>
      {position.count > 1 && <div className="gallery-controls">
        <button className="icon-action" aria-label="Previous project" disabled={!api?.canScrollPrev()}
          onClick={() => api?.scrollPrev()}><ArrowLeft size={18} /></button>
        <button className="icon-action" aria-label="Next project" disabled={!api?.canScrollNext()}
          onClick={() => api?.scrollNext()}><ArrowRight size={18} /></button>
      </div>}
      <div ref={ref} className="gallery-viewport"><div className="projects-grid">{children}</div></div>
      {position.count > 1 && <div className="gallery-dots">
        {Array.from({ length: position.count }, (_, index) => (
          <button key={index} aria-label={`Show project group ${index + 1}`}
            aria-current={index === position.index ? "true" : undefined} onClick={() => api?.scrollTo(index)} />
        ))}
      </div>}
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="projects-grid">{children}</div>;
}

function ProjectDetails({ project }: { project: Project }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="detail-overlay" />
      <Dialog.Content className="project-detail">
        <Dialog.Close className="icon-action dismiss" aria-label="Close project"><X size={19} /></Dialog.Close>
        <p className="eyebrow">{project.category} · {project.status}</p>
        <Dialog.Title>{project.name}</Dialog.Title>
        <Dialog.Description>{project.description}</Dialog.Description>
        <Dialog.Close asChild><Link className="text-link" to={"/projects/" + project.id}>Read case study <ArrowUpRight size={16} aria-hidden /></Link></Dialog.Close>
        {project.contribution && <><h3>My contribution</h3><p>{project.contribution}</p></>}
        <h3>How it works</h3>
        <ul>{project.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
        <div className="tags">{project.techStack.map(tag => <span key={tag}>{tag}</span>)}</div>
        <ProjectLinks project={project} />
        {project.preview && <figure className="original-preview">
          <figcaption>{project.id === "portfolio-website" ? "Earlier portfolio design" : "Original project preview"}</figcaption>
          <ProjectImage project={project} preview />
        </figure>}
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export default function ProjectList({ projects, carousel = false }: { projects: Project[]; carousel?: boolean }) {
  const [opened,setOpened] = useState<string>();
  const Layout = carousel ? FeaturedGallery : Grid;
  const cards = projects.filter(project => project.featured || project.preview || project.image);
  const archive = projects.filter(project => !project.featured && !project.preview && !project.image);
  return (
    <>
      {cards.length > 0 && (
        <Layout>
          {cards.map(project => (
            <Dialog.Root key={project.id} onOpenChange={open=>setOpened(open ? project.id : undefined)}>
              <article className="project" onPointerMove={tiltCard} onPointerLeave={e => e.currentTarget.style.removeProperty("transform")}>
                <div className="project-cover">
                  <ProjectImage project={project} />
                  {!carousel && <span className="project-status">{project.id === "portfolio-website" ? "Earlier design" : project.status}</span>}
                </div>
                <div className="project-copy">
                  <h3>
                    <Dialog.Trigger className="project-open">
                      {project.name}<ArrowUpRight size={22} aria-hidden />
                    </Dialog.Trigger>
                  </h3>
                  <p>{summaries[project.id] ?? project.description}</p>
                  {!carousel && <div className="card-tools"><Link to={"/projects/" + project.id} className="text-link">Case study</Link><ProjectLinks project={project} compact /></div>}
                </div>
              </article>
              {opened === project.id && <ProjectDetails project={project} />}
            </Dialog.Root>
          ))}
        </Layout>
      )}
      {archive.length > 0 && (
        <div className="archive">
          {archive.map(project => (
            <Dialog.Root key={project.id} onOpenChange={open=>setOpened(open ? project.id : undefined)}>
              <article className="archive-item">
                <div>
                  <h3><Dialog.Trigger className="project-open">{project.name} <ArrowUpRight size={19} aria-hidden /></Dialog.Trigger></h3>
                  <p>{project.description}</p>
                </div>
                <div className="archive-meta">
                  <div className="tags"><strong>{project.status}</strong></div>
                  <ProjectLinks project={project} compact />
                </div>
              </article>
              {opened === project.id && <ProjectDetails project={project} />}
            </Dialog.Root>
          ))}
        </div>
      )}
    </>
  );
}
