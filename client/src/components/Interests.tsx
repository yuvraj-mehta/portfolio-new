import { ArrowRight, Medal, Bot, CodeXml, Heart, Presentation } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolio } from "@/contexts/PortfolioContext";

const interestLinks = {
  robotics: [Bot, "/about#robotics"],
  athletics: [Medal, "/about#awards"],
  "competitive-programming": [CodeXml, "/coding"],
  mentoring: [Presentation, "/experience#volunteer-teacher"],
} as const;

export default function Interests() {
  const { portfolio: { interests } } = usePortfolio();
  return (
    <div className="interests">
      {interests.map(item => {
        const [Icon, to] = interestLinks[item.id as keyof typeof interestLinks] ?? [Heart, "/about"];
        return (
          <Link key={item.id} to={to}>
            <Icon aria-hidden />
            <span>{item.name}<small>{item.description}</small></span>
            <ArrowRight size={17} aria-hidden />
          </Link>
        );
      })}
    </div>
  );
}
