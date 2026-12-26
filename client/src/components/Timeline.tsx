import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { useLocation } from "react-router-dom";
import "@/styles/timeline.css";

interface Milestone {
  id: string;
  title: string;
  organization: string;
  period: string;
  icon: LucideIcon;
  current: boolean;
  grade?: string;
  location?: string;
  type?: string;
  details: ReactNode;
}

export default function Timeline({ title, entries }: { title: string; entries: Milestone[] }) {
  const { hash } = useLocation();
  const list = useRef<HTMLOListElement>(null);
  const selected = entries.find(entry => "#" + entry.id === hash) ?? entries[0];
  const [allOpen, setAllOpen] = useState(entries.length === 1);

  function toggleAll() {
    list.current?.querySelectorAll("details").forEach(entry => { entry.open = !allOpen; });
  }
  useLayoutEffect(() => {
    if (!hash) return;
    const entry = document.getElementById(hash.slice(1));
    if (entry instanceof HTMLDetailsElement && list.current?.contains(entry)) {
      entry.open = true;
      entry.querySelector("summary")?.focus({ preventScroll: true });
      entry.scrollIntoView({ block: "start" });
    }
  }, [hash]);

  return (
    <section className="timeline">
      <div className="timeline-heading">
        <h2>{title}</h2>
        <button type="button" className="text-link" onClick={toggleAll}>
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>
      <ol ref={list}>
        {entries.map(({ id, title, organization, period, icon: Icon, grade, current, details, location, type }) => (
          <li key={id}>
            <span className="timeline-node" data-current={current}><Icon size={21} aria-hidden /></span>
            <details open={id === selected.id} id={id}
              onToggle={() => setAllOpen(!list.current?.querySelector("details:not([open])"))}>
              <summary>
                <span className="timeline-date">{period}</span>
                <strong>{title}</strong>
                <span>{organization}</span>
                {grade && <b>{grade}</b>}
                <ChevronDown size={20} aria-hidden />
              </summary>
              <div className="milestone-info">
                {(location || type) && <small>{[type,location].filter(Boolean).join(" · ")}</small>}
                {details}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
