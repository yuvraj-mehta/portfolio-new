import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { usePortfolio } from "@/contexts/PortfolioContext";

export default function Footer() {
  const { portfolio: { personalInfo, socialLinks } } = usePortfolio();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <span>© {new Date().getFullYear()} {personalInfo.name}</span>
        <a href={"mailto:" + personalInfo.email}>{personalInfo.email}<ArrowUpRight size={15} aria-hidden /></a>
        <a href={socialLinks.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={socialLinks.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <Link to="/recruiter">For recruiters</Link>
        <a href="#main" aria-label="Back to top"><ArrowUp size={18} aria-hidden /></a>
      </div>
    </footer>
  );
}
