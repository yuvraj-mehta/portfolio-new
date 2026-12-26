import { usePortfolio } from "@/contexts/PortfolioContext";
import { profiles } from "@/data/profiles";

export function ProfileLinks() {
  const { portfolio: { socialLinks } } = usePortfolio();
  return <>
    {profiles.map(([key, label, Icon]) => (
      <a key={key} href={socialLinks[key]} target="_blank" rel="noreferrer">
        <Icon size={16} aria-hidden />{label}
      </a>
    ))}
  </>;
}
