import { Mail, MapPin } from "lucide-react";
import { FaGithub, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { SiLeetcode } from "react-icons/si";
import { usePortfolio } from "@/contexts/PortfolioContext";

export default function SocialLinks() {
  const { portfolio: { personalInfo: person, socialLinks } } = usePortfolio();
  const socials = [
    { name: "GitHub", href: socialLinks.github, Icon: FaGithub },
    { name: "LinkedIn", href: socialLinks.linkedin, Icon: FaLinkedinIn },
    { name: "LeetCode", href: socialLinks.leetcode, Icon: SiLeetcode },
    { name: "X", href: socialLinks.twitter, Icon: FaXTwitter },
  ];
  return (
    <div className="connect">
      {socials.map(({ name, href, Icon }) => (
        <a key={name} href={href} target="_blank" rel="noreferrer" aria-label={name} title={name}>
          <Icon size={20} aria-hidden />
        </a>
      ))}
      <a href={"mailto:" + person.email} aria-label="Email Yuvraj" title="Email Yuvraj"><Mail size={20} aria-hidden /></a>
      <span><MapPin size={16} aria-hidden />{person.currentLocation}</span>
    </div>
  );
}
