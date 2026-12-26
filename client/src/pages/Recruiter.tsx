import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Download, Printer } from "lucide-react";
import { usePortfolio } from "@/contexts/PortfolioContext";
import "@/styles/study.css";

export default function Recruiter() {
  const {
    portfolio: {
      personalInfo: person,
      projects,
      experience,
      education,
      achievements,
      socialLinks,
      currentFocus,
    },
  } = usePortfolio();
  const roles = experience.filter((r) => ["Team Leader", "Sanchar Mitra"].includes(r.role));
  return (
    <div className="wrap page recruiter">
      <div className="recruit-hero">
        <img src={person.profileImage} width="112" height="112" alt="" />
        <div>
          <h1>{person.name}</h1>
          <p>{person.title} · NIT Patna · Class of 2027</p>
          <p>{person.availability === "Available" ? currentFocus.lookingFor : person.availability}</p>
        </div>
        <div className="actions">
          <a className="action" href={person.resume} download>
            <Download size={16} /> Download résumé
          </a>
          <button className="icon-action" onClick={() => window.print()} aria-label="Print overview">
            <Printer size={19} />
          </button>
        </div>
      </div>
      <div className="study-intro">
        <a href={"mailto:" + person.email}>{person.email}</a>
        <a href={socialLinks.github}>GitHub ↗</a>
        <a href={socialLinks.linkedin}>LinkedIn ↗</a>
        <Link to="/contact">Contact ↗</Link>
      </div>
      <div className="section-heading">
        <h2>Selected engineering work</h2>
        <Link className="text-link" to="/projects">
          All projects <ArrowUpRight size={16} />
        </Link>
      </div>
      <section className="recruit-projects" aria-label="Selected projects">
        {projects
          .filter((p) => p.featured)
          .slice(0, 3)
          .map((p) => (
            <Link key={p.id} to={"/projects/" + p.id}>
              <img src={p.image} alt="" />
              <h3>
                {p.name} <ArrowUpRight size={19} />
              </h3>
              <p>{p.contribution}</p>
              <small>{p.techStack.slice(0, 4).join(" · ")}</small>
            </Link>
          ))}
      </section>
      <RoleMatch />
      <div className="recruit-info">
        <section>
          <h2>
            <Link to="/experience">Leadership ↗</Link>
          </h2>
          {roles.map((role) => (
            <p key={role.role}>
              <strong>{role.role}</strong> · {role.organization}
              <br />
              {role.highlights?.slice(-1)}
            </p>
          ))}
        </section>
        <section>
          <h2>
            <Link to="/education">Education ↗</Link>
          </h2>
          <p>
            {education[0].degree}
            <br />
            {education[0].institution}
            <br />
            CGPA {education[0].cgpa}
          </p>
          <h2>
            <Link to="/coding">Coding ↗</Link>
          </h2>
          <p>
            {achievements.overallStats.totalProblemsSolved} problems across four platforms · Saved December
            2026
          </p>
        </section>
        <section>
          <h2>
            <Link to="/skills">Technical skills ↗</Link>
          </h2>
          <p>
            <strong>Frontend</strong>
            <br />
            React · TypeScript · Redux
          </p>
          <p>
            <strong>Services</strong>
            <br />
            Node.js · Express · WebRTC · AWS Lambda
          </p>
          <p>
            <strong>Databases</strong>
            <br />
            MongoDB · DynamoDB · SQL
          </p>
        </section>
      </div>
      <Link className="text-link" to="/">
        Explore the full portfolio <ArrowUpRight size={18} />
      </Link>
    </div>
  );
}

const aliases: Record<string, string[]> = {
  "Node.js": ["nodejs", "node js"],
  React: ["reactjs", "react js"],
  Express: ["expressjs", "express js"],
  "REST APIs": ["rest", "restful", "rest api"],
  "AWS Lambda": ["lambda"],
  "Socket.IO": ["socketio", "socket io"],
};
const normalize = (s: string) =>
  " " +
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim() +
  " ";

function RoleMatch() {
  const {
    portfolio: { projects },
  } = usePortfolio();
  const [job, setJob] = useState("");
  const text = normalize(job);
  const results = projects
    .map((project) => ({
      project,
      tags: project.techStack.filter((tag) =>
        [tag, ...(aliases[tag] ?? [])].some((word) => text.includes(normalize(word))),
      ),
    }))
    .filter((row) => row.tags.length)
    .sort((a, b) => b.tags.length - a.tags.length);
  return (
    <details className="role-match">
      <summary>Match a job description</summary>
      <p>Find projects by technology. Your text stays in this tab.</p>
      <label>
        Job description
        <textarea
          rows={3}
          maxLength={12000}
          value={job}
          onChange={(e) => setJob(e.target.value)}
          placeholder="Paste a role or list technologies, e.g. React, Node.js and MongoDB"
        />
      </label>
      {job.trim() && (
        <div aria-live="polite">
          {!results.length && <p>No matching project technologies found.</p>}
          {results.map(({ project, tags }) => (
            <Link key={project.id} to={"/projects/" + project.id}>
              {project.name} ↗ <small>{tags.join(" · ")}</small>
            </Link>
          ))}
          <button className="text-link" onClick={() => setJob("")}>
            Clear text
          </button>
        </div>
      )}
    </details>
  );
}
