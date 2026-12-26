import { getApiBaseUrl } from "./apiConfig";
import type { PortfolioData } from "@/data/types";
import snapshot from "../../portfolioKnowledge.generated.json";

export const bundledPortfolio: PortfolioData = snapshot;

// Older deployments still serve the original project list and a /src/ PDF path.
// Never downgrade a build or let a partial response replace the usable snapshot.
function canRefresh(data: PortfolioData | undefined) {
  return data && Date.parse(data.meta?.generatedAt) > Date.parse(snapshot.meta.generatedAt)
    && data.personalInfo?.name === snapshot.personalInfo.name
    && typeof data.personalInfo.bio?.intro === "string"
    && typeof data.personalInfo.email === "string"
    && Object.keys(snapshot.socialLinks).every(key => typeof data.socialLinks?.[key] === "string")
    && Object.keys(snapshot.skills).every(key => Array.isArray(data.skills?.[key]))
    && Array.isArray(data.projects) && data.projects.some(p => p?.featured)
    && snapshot.projects.every(item => data.projects.some(p => p?.id === item.id))
    && data.projects.every(p => p?.id && [p.name,p.problem,p.decision,p.limitation,p.demo,p.description,p.category,p.status]
      .every(value=>typeof value==="string" && value.trim())
      && Array.isArray(p.architecture) && p.architecture.length >= 3
      && p.architecture.every(step=>typeof step?.title==="string" && typeof step.detail==="string")
      && p.links && Object.values(p.links).every(link=>typeof link==="string" && link.startsWith("https://"))
      && p.image?.startsWith("/art/") && (!p.preview || p.preview.startsWith("/art/"))
      && [p.techStack,p.features,p.aliases ?? []].every(items=>Array.isArray(items) && items.every(value=>typeof value==="string")))
    && Array.isArray(data.experience) && data.experience.every(item => item?.role && typeof item.description === "string" && typeof item.period === "string" && Array.isArray(item.skills))
    && Array.isArray(data.education) && data.education.length > 0
    && data.education.every(item => item?.degree && Array.isArray(item.courses))
    && Array.isArray(data.interests) && data.currentFocus && data.achievements?.overallStats
    && Array.isArray(data.careerPreferences?.workModePreferences)
    && Array.isArray(data.certifications)
    && Array.isArray(data.achievements?.awards)
    && Object.keys(snapshot.achievements.competitiveProgramming)
      .every(key => data.achievements.competitiveProgramming?.[key]?.problemsSolved);
}

export async function fetchPortfolioData(signal: AbortSignal): Promise<PortfolioData> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/api/portfolio`, { signal });
    if (response.ok) {
      const { success, data } = await response.json();
      if (success && canRefresh(data)) {
        return { ...data, personalInfo: { ...data.personalInfo, resume: snapshot.personalInfo.resume,
          profileImage: snapshot.personalInfo.profileImage } };
      }
    }
  } catch {
    // The server is optional. The site is already displaying the bundled version.
  }
  return snapshot;
}
