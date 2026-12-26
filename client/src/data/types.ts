import type snapshot from "../../portfolioKnowledge.generated.json";

export type PortfolioData = typeof snapshot;
export type Project = PortfolioData["projects"][number];
export type Experience = PortfolioData["experience"][number];
