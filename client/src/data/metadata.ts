import snapshot from "../../portfolioKnowledge.generated.json";

const pageDescriptions: Record<string, string> = {
  "": "Explore Yuvraj Mehta’s full-stack work, from real-time collaboration to serverless scheduling, and his experience at NIT Patna.",
  recruiter:
    "A printable overview of Yuvraj Mehta’s engineering projects, technical skills, leadership experience, résumé and contact information.",
  projects:
    "Explore eight engineering case studies, architecture decisions, code and interactive demonstrations by Yuvraj Mehta.",
  experience: "Explore Yuvraj Mehta’s hackathon leadership, student representation, volunteering and awards.",
  education: "Academic timeline, coursework, projects and certifications for Yuvraj Mehta at NIT Patna.",
  coding:
    "Review Yuvraj Mehta’s problem-solving history on LeetCode, Codeforces, CodeChef and GeeksforGeeks.",
  skills:
    "Explore frontend, backend and database skills through the projects where Yuvraj Mehta applied them.",
  contact: "Contact Yuvraj Mehta about full-stack software engineering roles and project collaborations.",
  about: "Learn about Yuvraj Mehta’s engineering interests, background and current focus.",
  chat: "Ask about Yuvraj Mehta’s projects, tools, leadership roles and experience.",
};
export const paths = [
  ...Object.keys(pageDescriptions).map((page) => "/" + page),
  ...snapshot.projects.map((p) => "/projects/" + p.id),
];
export function metadata(path: string, origin: string) {
  const route = path.replace(/\/$/, "") || "/";
  const project = snapshot.projects.find((p) => "/projects/" + p.id === route);
  const page = route.slice(1);
  const label =
    project?.name ??
    (page === "recruiter"
      ? "Recruiter overview"
      : paths.includes(route)
        ? page.charAt(0).toUpperCase() + page.slice(1)
        : "Page not found");
  const title = label ? label + " · Yuvraj Mehta" : "Yuvraj Mehta · Full Stack Developer";
  const description =
    project?.description ?? (paths.includes(route) ? pageDescriptions[page] : "Page not found");
  const url = origin + route;
  const image = origin + (project?.image.endsWith(".webp") ? project.image : "/art/planet.webp");
  const person = {
    "@type": "Person",
    name: snapshot.personalInfo.name,
    url: origin + "/",
    image: origin + snapshot.personalInfo.profileImage,
    sameAs: [snapshot.socialLinks.github, snapshot.socialLinks.linkedin],
  };
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    ...(project
      ? {
          "@type": "CreativeWork",
          name: project.name,
          url,
          image,
          description,
          author: person,
          keywords: project.techStack,
          sameAs: Object.values(project.links),
        }
      : { "@type": "ProfilePage", url, mainEntity: person }),
  }).replace(/</g, "\\u003c");
  const fields = {
    description,
    "og:title": title,
    "og:description": description,
    "og:type": "website",
    "og:url": url,
    "og:image": image,
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    robots: paths.includes(route) ? "index,follow" : "noindex",
  };
  return { title, fields, schema, url };
}
