import type { IconType } from "react-icons";
import { FaJava } from "react-icons/fa6";
import { SiTypescript, SiReact, SiJavascript, SiCss3, SiHtml5, SiTailwindcss, SiNextdotjs,
  SiRedux, SiVuedotjs, SiExpress, SiMongodb, SiDocker, SiWebpack, SiNodedotjs,
  SiSocketdotio, SiWebrtc, SiAmazondynamodb, SiAwslambda, SiAmazonapigateway,
  SiPostman, SiCplusplus, SiPython, SiGit, SiGithub, SiVite } from "react-icons/si";
import { TbApi, TbCode, TbDatabase, TbSql } from "react-icons/tb";
import { VscCode } from "react-icons/vsc";

// Original self-assessments. Leave unrated skills ungraded.
type Skill = [IconType, string, ("Advanced" | "Intermediate" | "Beginner")?];
const skills: Record<string, Skill> = {
  React: [SiReact, "#60dafb", "Advanced"],
  JavaScript: [SiJavascript, "#f4d648", "Advanced"],
  TypeScript: [SiTypescript, "#559df4", "Intermediate"],
  HTML5: [SiHtml5, "#f47b4e", "Advanced"],
  CSS3: [SiCss3, "#56a7ff", "Advanced"],
  "Tailwind CSS": [SiTailwindcss, "#45c9ed", "Advanced"],
  "Next.js": [SiNextdotjs, "var(--ink)", "Intermediate"],
  Redux: [SiRedux, "#b591ff", "Intermediate"],
  Vue: [SiVuedotjs, "#57d2a3", "Beginner"],
  "Node.js": [SiNodedotjs, "#85cf63", "Intermediate"],
  "REST APIs": [TbApi, "#6ccde8", "Intermediate"],
  Express: [SiExpress, "var(--ink)", "Intermediate"],
  "Socket.IO": [SiSocketdotio, "var(--ink)"],
  WebRTC: [SiWebrtc, "#fc868d"],
  "AWS Lambda": [SiAwslambda, "#ffaf49"],
  "API Gateway": [SiAmazonapigateway, "#ec78c2"],
  MongoDB: [SiMongodb, "#56cf76", "Intermediate"],
  SQL: [TbSql, "#69bafa", "Intermediate"],
  DynamoDB: [SiAmazondynamodb, "#71a6fc"],
  "Database design": [TbDatabase, "#ba9cff", "Intermediate"],
  "C++": [SiCplusplus, "#64a9ff", "Advanced"],
  Java: [FaJava, "#fc9061", "Intermediate"],
  Python: [SiPython, "#f5cc59", "Beginner"],
  Git: [SiGit, "#ff735f", "Advanced"],
  GitHub: [SiGithub, "var(--ink)", "Advanced"],
  Docker: [SiDocker, "#50abff", "Beginner"],
  Postman: [SiPostman, "#ff8057"],
  Vite: [SiVite, "#bc90ff"],
  "VS Code": [VscCode, "#4da8ff", "Advanced"],
  Webpack: [SiWebpack, "#89c9ff", "Intermediate"],
};

export function skillInfo(name: string) {
  const [Icon, color, level] = skills[name] ?? [TbCode, "var(--brand)"];
  return { Icon, color, level };
}

export const highlights = [
  ["React", 90], ["Node.js", 85], ["TypeScript", 80],
  ["MongoDB", 75], ["Next.js", 85], ["Express", 80],
] as const;

export function skillQuery(name: string) {
  return name === "HTML5" ? "HTML" : name === "CSS3" ? "CSS" : name;
}
