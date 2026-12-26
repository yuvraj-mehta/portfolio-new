import * as Menu from "@radix-ui/react-dropdown-menu";
import { BookOpen, BriefcaseBusiness, CodeXml, Download, FolderCode, House, Layers, Mail, Menu as MenuIcon, MessageSquare, UserRound } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import ThemeSwitcher from "./ThemeSwitcher";
import ChatbotMotionFixed from "./ChatbotMotionFixed";
import { usePortfolio } from "@/contexts/PortfolioContext";

const pages = [
  ["/", "Home", House], ["/about", "About", UserRound], ["/experience", "Experience", BriefcaseBusiness],
  ["/education", "Education", BookOpen], ["/skills", "Skills", Layers], ["/coding", "Coding", CodeXml],
  ["/projects", "Projects", FolderCode], ["/chat", "Chat", MessageSquare], ["/contact", "Contact", Mail],
] as const;

function MobileMenu() {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="icon-action mobile-menu" aria-label="Navigation menu">
        <MenuIcon size={23} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="pop-menu mobile-pages" sideOffset={10} align="end" collisionPadding={10}>
          {pages.map(([url, label, Icon]) => (
            <Menu.Item key={url} asChild>
              <NavLink to={url}><Icon size={17} aria-hidden />{label}</NavLink>
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export default function Navigation() {
  const { portfolio: { personalInfo } } = usePortfolio();
  return (
    <header className="site-header">
      <div className="wrap header-content">
        <Link className="wordmark" to="/" aria-label="Yuvraj.dev home">
          <img src="/portfolio-favicon.svg" alt="" width={35} height={32} />
          <span>Yuvraj<span className="accent">.dev</span></span>
        </Link>
        <nav className="main-links" aria-label="Main navigation">
          {pages.map(([url, label]) => <NavLink key={url} to={url}>{label}</NavLink>)}
        </nav>
        <div className="header-actions">
          <ChatbotMotionFixed />
          <ThemeSwitcher />
          <a className="action secondary resume" href={personalInfo.resume} download="Yuvraj_Mehta_Resume.pdf">
            <Download size={16} aria-hidden /> Resume
          </a>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
