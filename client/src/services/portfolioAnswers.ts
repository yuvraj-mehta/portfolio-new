import type { PortfolioData } from "@/data/types";

// Return relevant entries from the site when the chat service is offline.
export function portfolioAnswer(query: string, data: PortfolioData, previous: string[] = []): string {
  const { projects, skills, personalInfo, socialLinks, experience, education } = data;
  const text = query.toLowerCase();
  const mentioned = (value: string) =>
    projects.find(({ name, id, aliases }) =>
      [name, id, ...(aliases ?? [])].some((label) => value.toLowerCase().includes(label.toLowerCase())),
    );
  const followUp = /\b(it|that project|its|this one|his contribution|that one)\b/.test(text);
  const project = mentioned(text) ?? (followUp && previous.slice().reverse().map(mentioned).find(Boolean));
  const study = (item: (typeof projects)[number]) => `[${item.name}](/projects/${item.id})`;
  if (project) {
    const { name, description, techStack, links } = project;
    const credit = project.contribution ? `\n\n> ${project.contribution}` : "";
    const link = links.github
      ? `[Source code](${links.github})`
      : links.live
        ? `[Demo](${links.live})`
        : "[All projects](/projects)";
    const focus = /architect|flow|how does/.test(text)
      ? project.architecture.map((step) => `- **${step.title}** — ${step.detail}`).join("\n")
      : /trade.off|limit|decision|challenge/.test(text)
        ? project.decision + " " + project.limitation
        : /contribut|his role|did he do/.test(text)
          ? (project.contribution ?? "There is no confirmed breakdown of individual work.")
          : description + credit;
    return `**${name}**\n\n${focus}\n\nBuilt with ${techStack.join(", ")}. [Case study](/projects/${project.id}) · ${link}`;
  }
  if (/r[eé]sum[eé]|\bcv\b/.test(text) && personalInfo.resume) {
    return `[View Yuvraj’s résumé (PDF)](${personalInfo.resume})`;
  }
  if (/recruit|full[ -]?stack|job fit|why hire/.test(text)) {
    return (
      `[Recruiter overview](/recruiter) · [Résumé](${personalInfo.resume})\n\n` +
      projects
        .slice(0, 3)
        .map((p) => `- ${study(p)} — ${p.contribution ?? p.description}`)
        .join("\n")
    );
  }
  if (/hire|available|availability|opportunit|internship|looking for|target roles/.test(text)) {
    const roles = data.careerPreferences?.targetRoles?.join(", ");
    const domains = data.careerPreferences?.preferredDomains?.join(", ");
    return [roles, domains && `**Interests** — ${domains}`, "[Ask Yuvraj about availability](/contact)"]
      .filter(Boolean)
      .join("\n\n");
  }
  if (/email|contact|reach|linkedin/.test(text)) {
    return `Email [${personalInfo.email}](mailto:${personalInfo.email}) or connect on [LinkedIn](${socialLinks.linkedin}).`;
  }
  if (/github/.test(text)) {
    return `[Yuvraj’s GitHub](${socialLinks.github}) · [Selected projects](/projects)`;
  }
  if (/leetcode|codechef|codeforces|competitive|coding|problems|rating/.test(text)) {
    const { competitiveProgramming: cp, overallStats } = data.achievements;
    return `Yuvraj’s saved records show **${overallStats.totalProblemsSolved} problems solved** across four platforms. On LeetCode, he has solved ${cp.leetcode.problemsSolved} problems with a rating of **${cp.leetcode.rating}** (${cp.leetcode.percentile}). [Coding profiles](/coding)`;
  }
  if (/\bmern\b/.test(text)) {
    const matches = projects.filter((p) =>
      ["MongoDB", "Express", "React", "Node.js"].every((name) => p.techStack.includes(name)),
    );
    if (matches.length)
      return `Yuvraj used MongoDB, Express, React and Node.js on ${matches.map(study).join(" and ")}. [See projects](/projects)`;
  }
  const topic = /\b(backend|rest|apis?|server)\b/.test(text)
    ? /REST APIs|Express|Node\.js/
    : /\b(cloud|aws|serverless)\b/.test(text)
      ? /AWS|DynamoDB/
      : /front[ -]?end/.test(text)
        ? /React|TypeScript/
        : /real[ -]?time|socket/.test(text)
          ? /Socket|WebRTC/
          : undefined;
  const matches = projects.filter((p) =>
    p.techStack.some((tag) => (topic ? topic.test(tag) : text.includes(tag.toLowerCase()))),
  );
  if (matches.length)
    return matches
      .slice(0, 3)
      .map((p) => `- ${study(p)} — ${p.contribution ?? p.description} (${p.techStack.join(", ")})`)
      .join("\n");
  if (/skill|stack|tool|language|technolog|frontend|backend/.test(text)) {
    return [
      "**Languages**",
      skills.languages.join(", "),
      "**Frontend**",
      skills.frontend.join(", "),
      "**Backend and databases**",
      [...skills.backend, ...skills.database].join(", "),
      "**Tools**",
      skills.tools.join(", "),
      "[All skills and tools](/skills)",
    ].join("\n\n");
  }
  if (/robot|workshop/.test(text)) {
    return personalInfo.bio.robotics + " [About Yuvraj](/about)";
  }
  const role = experience.find(
    (item) =>
      text.includes(item.role.toLowerCase()) ||
      (/teach|sankalp/.test(text) && /teach/i.test(item.role)),
  );
  if (role) {
    return `**${role.role}, ${role.organization}**\n\n> ${role.description}\n\n[More experience](/experience)`;
  }
  if (/experience|leadership|volunteer/.test(text)) {
    const roles = experience.map((item) => `- **${item.role}**, ${item.organization}`);
    return `${roles.join("\n")}\n\n[Experience](/experience)`;
  }
  if (/project|built|build|portfolio/.test(text)) {
    const highlights = projects.slice(0, 3).map((p) => `- ${study(p)} — ${p.description}`);
    return `${highlights.join("\n")}\n\n[See all projects](/projects)`;
  }
  if (/school|university|degree|college|study|education|nit patna/.test(text) && education.length) {
    const { degree, institution, duration } = education[0];
    return `${degree} at ${institution} (${duration}). [Education](/education)`;
  }
  if (/about|who is|who are|introduce/.test(text)) {
    return `${personalInfo.bio.intro}\n\n[About ${personalInfo.name}](/about)`;
  }
  return "I couldn’t find a matching entry. Browse [projects](/projects), [skills](/skills) or [contact Yuvraj](/contact) directly.";
}
