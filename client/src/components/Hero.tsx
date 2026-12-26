import { ArrowDown, Mail } from "lucide-react";
import { FaGithub, FaLinkedinIn } from "react-icons/fa6";
import { SiLeetcode } from "react-icons/si";
import { Link } from "react-router-dom";
import { usePortfolio } from "@/contexts/PortfolioContext";
import Planet from "./Planet";

export function Hero() {
  const { portfolio: { personalInfo: person, socialLinks } } = usePortfolio();
  return (
    <section className="hero" aria-labelledby="intro">
      <div className="wrap">
        <div className="hero-copy">
          <div className="hero-identity">
            <Link to="/about" aria-label="About Yuvraj" title="About Yuvraj">
              <img src={person.profileImage} width={42} height={42} alt="" />
            </Link>
            {person.availability === "Available" && (
              <Link to="/contact" className="availability"><span />Open to opportunities</Link>
            )}
            <Link className="recruiter-link" to="/recruiter">For recruiters</Link>
          </div>
          <h1 id="intro">{person.name}</h1>
          <p className="role">{person.title}</p>
          <p className="bio">{person.bio.intro}</p>
          <div className="actions">
            <a className="action" href="#projects">View projects <ArrowDown size={18} aria-hidden /></a>
            <Link className="action secondary" to="/contact"><Mail size={17} aria-hidden /> Get in touch</Link>
          </div>
          <div className="connect">
            <a href={socialLinks.github} title="GitHub" aria-label="GitHub" target="_blank" rel="noreferrer"><FaGithub size={20} aria-hidden /></a>
            <a href={socialLinks.linkedin} title="LinkedIn" aria-label="LinkedIn" target="_blank" rel="noreferrer"><FaLinkedinIn size={19} aria-hidden /></a>
            <a href={socialLinks.leetcode} title="LeetCode" aria-label="LeetCode" target="_blank" rel="noreferrer"><SiLeetcode size={20} aria-hidden /></a>
          </div>
        </div>
        <Planet />
      </div>
    </section>
  );
}
