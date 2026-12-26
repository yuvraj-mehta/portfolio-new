import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/* ---------- ESM-safe __dirname ---------- */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ---------- Paths ---------- */
// Use the same checked-in source as GET /api/portfolio and the client snapshot.
// Profile uploads are separate from the content approved for indexing.
const INPUT_FILE = path.join(__dirname, "../../data/portfolio.json");
const OUTPUT_FILE = path.join(__dirname, "../../data/normalized.json");

/* ---------- Utilities ---------- */
/**
 * Synchronously reads a JSON file from disk and parses its content.
 * Wraps any storage or parse errors in a descriptive error wrapper.
 *
 * @param {string} filePath - The absolute file path to load.
 * @returns {Object} Parsed JSON data object.
 * @throws {Error} If reading the file or parsing the JSON fails.
 */
function safeReadJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    throw new Error(`Failed to read portfolio data at "${filePath}": ${e.message}`);
  }
}

/**
 * Converts a string into a URL-friendly lowercase slug, truncating to 80 characters.
 * Removes non-alphanumeric characters and replaces space sequences with dashes.
 *
 * @param {string} [s=""] - The input string to slugify.
 * @returns {string} The formatted lowercase slug.
 */
function slugify(s = "") {
  return String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

/**
 * Constructs a unique string identifier prefixing a slugified title.
 *
 * @param {string} prefix - The namespace or category prefix for the ID (e.g. chunkType).
 * @param {string} title - The title of the content item.
 * @returns {string} The formatted ID string.
 */
function mkId(prefix, title) {
  return `${prefix}-${slugify(title || "item")}`;
}

/**
 * Standardizes line endings and redundant line breaks in a text string.
 *
 * @param {string} s - The text content to normalize.
 * @returns {string} Cleaned text content with unified spacing.
 */
function cleanText(s) {
  if (!s) return "";
  return String(s)
    .replace(/\r\n|\r/g, "\n")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
}

const list = new Intl.ListFormat("en");

// Preserve the subject and any existing terminal punctuation in authored prose.
function sentences(...facts) {
  return facts
    .map(cleanText)
    .filter(Boolean)
    .map(fact => /[.!?]$/.test(fact) ? fact : `${fact}.`)
    .join(" ");
}

/**
 * Pushes a new structured chunk into the accumulation list, completing fields
 * like unique ID, tag array, cleaned text, and defaults.
 *
 * @param {Array<Object>} arr - The destination chunks array.
 * @param {Object} chunk - The target chunk payload.
 * @param {string} [chunk.id] - Optional pre-defined unique string ID.
 * @param {string} chunk.chunkType - Category classification name.
 * @param {string} chunk.source - Origin identifier of the data section.
 * @param {string} chunk.title - Label/title of the text segment.
 * @param {string[]} [chunk.tags] - Descriptive tags associated with the chunk.
 * @param {string} chunk.text - Text narrative of the chunk.
 * @param {Object} [chunk.meta] - Associated reference metadata.
 * @param {boolean} [chunk.shouldEmbed=true] - Whether the chunk should be vectorized in index.
 * @returns {void}
 */
function pushChunk(arr, chunk) {
  const text = cleanText(chunk.text);
  if (!text) return;
  arr.push({
    id: chunk.id || mkId(chunk.chunkType, chunk.title),
    chunkType: chunk.chunkType,
    source: chunk.source,
    title: chunk.title,
    tags: chunk.tags || [],
    text,
    meta: chunk.meta || {},
    shouldEmbed: chunk.shouldEmbed !== false
  });
}

/* ---------- Main Normalizer ---------- */
/**
 * Main parser that reads raw portfolio JSON schema content, divides sections into
 * granular structured semantic text chunks, and persists them to normalized.json.
 * Extracts details about personal info, certifications, education, projects, skills, etc.
 *
 * @returns {Array<Object>} List of newly generated and structured portfolio chunks.
 * @throws {Error} If reading or parsing raw json files fails.
 */
export function normalizePortfolio() {
  const profile = safeReadJson(INPUT_FILE);
  const chunks = [];
  const name = profile.personalInfo?.name || "User";
  const p = profile.personalInfo || {};

  /* ---------- Meta ---------- */
  if (profile.meta) {
    pushChunk(chunks, {
      chunkType: "meta",
      source: "meta",
      title: `Profile metadata for ${name}`,
      tags: ["meta"],
      text: sentences(
        `This profile belongs to ${profile.meta.owner || name}`,
        profile.meta.version && `The profile version is ${profile.meta.version}`
      ),
      shouldEmbed: false
    });
  }

  /* ---------- Meta Audit ---------- */
  const timestamp = profile._savedAt || profile.meta?.generatedAt;
  if (timestamp) {
    pushChunk(chunks, {
      chunkType: "metaAudit",
      source: "meta",
      title: `${name} — Profile Audit`,
      tags: ["meta", "audit"],
      text: `The profile for ${profile.meta?.owner || name} was ${profile._savedAt ? "saved" : "generated"} at ${timestamp}.`,
      meta: {
        owner: profile.meta?.owner || name,
        savedAt: profile._savedAt,
        generatedAt: profile.meta?.generatedAt
      },
      shouldEmbed: false
    });
  }

  /* ---------- Identity ---------- */
  pushChunk(chunks, {
    chunkType: "identity",
    source: "personalInfo",
    title: `${name} — Overview`,
    tags: ["identity"],
    text: sentences(
      `I am ${name}${p.title ? `, a ${p.title}` : ""}`,
      p.course && p.university && `I study ${p.course} at ${p.university}`,
      (p.currentLocation || p.location) && `I am based in ${p.currentLocation || p.location}`
    )
  });

  /* ---------- Contact & Availability ---------- */
  const availability = profile.careerPreferences?.availability || p.availability;
  const workModes = profile.careerPreferences?.workModePreferences;
  pushChunk(chunks, {
    chunkType: "contact",
    source: "personalInfo",
    title: `${name} — Contact & Availability`,
    tags: ["contact", "availability"],
    text: sentences(
      `You can email me at ${p.email}`,
      p.phone && `My phone number is ${p.phone}`,
      availability && `I am ${availability.toLowerCase()}`,
      workModes?.length && `I am open to ${list.format(workModes).toLowerCase()} work`,
      p.timezone && `My time zone is ${p.timezone}`
    ),
    meta: {
      email: p.email,
      phone: p.phone,
      availability,
      workModes,
      timezone: p.timezone,
      location: p.location,
      currentLocation: p.currentLocation
    }
  });

  /* ---------- Social Links ---------- */
  if (profile.socialLinks) {
    pushChunk(chunks, {
      chunkType: "social",
      source: "socialLinks",
      title: `${name} — Social & Coding Profiles`,
      tags: ["social"],
      text: `I maintain active profiles across platforms such as GitHub, LinkedIn, LeetCode, CodeChef, Codeforces, GeeksForGeeks, Twitter, and Instagram.`,
      meta: profile.socialLinks,
      shouldEmbed: false
    });
  }

  /* ---------- Bio ---------- */
  if (p.bio && typeof p.bio === "object") {
    const HIGH_VALUE_BIOS = new Set(["intro", "full"]);
    Object.entries(p.bio).forEach(([k, v]) => {
      pushChunk(chunks, {
        chunkType: "bio",
        source: "personalInfo",
        title: `${name} — Bio (${k})`,
        tags: ["bio", k],
        text: v,
        shouldEmbed: HIGH_VALUE_BIOS.has(k)  // only embed intro + full
      });
    });
  }

  /* ---------- Career Preferences ---------- */
  if (profile.careerPreferences) {
    const cp = profile.careerPreferences;
    pushChunk(chunks, {
      chunkType: "careerPreference",
      source: "careerPreferences",
      title: `${name} — Career Preferences`,
      tags: ["career"],
      text: sentences(
        cp.jobTypes?.length && `I am looking for ${list.format(cp.jobTypes).toLowerCase()} roles`,
        cp.targetRoles?.length && `My target roles include ${list.format(cp.targetRoles)}`,
        cp.preferredDomains?.length && `I am interested in ${list.format(cp.preferredDomains)}`
      )
    });
  }

  /* ---------- Interests ---------- */
  profile.interests?.forEach(it => {
    pushChunk(chunks, {
      chunkType: "interest",
      source: "interests",
      title: it.name,
      tags: ["interest"],
      text: sentences(`My interests include ${it.name}`, it.description)
    });
  });

  /* ---------- Certifications ---------- */
  profile.certifications?.forEach(cert => {
    pushChunk(chunks, {
      chunkType: "certification",
      source: "certifications",
      title: `${cert.title} — ${cert.issuer}`,
      tags: ["certification"],
      text: sentences(
        `I completed ${cert.title} through ${cert.issuer}${cert.year ? ` in ${cert.year}` : ""}`,
        cert.description
      ),
      meta: {
        issuer: cert.issuer,
        year: cert.year
      }
    });
  });

  /* ---------- Education ---------- */
  profile.education?.forEach(edu => {
    pushChunk(chunks, {
      chunkType: "education",
      source: "education",
      title: `${edu.degree} — ${edu.institution}`,
      tags: ["education"],
      text: sentences(
        `${edu.degree} at ${edu.institution}${edu.duration ? ` (${edu.duration})` : ""}`,
        edu.cgpa && `My CGPA is ${edu.cgpa}`,
        edu.percentage && `I scored ${edu.percentage}`,
        edu.courses?.length && `My courses included ${list.format(edu.courses)}`,
        edu.activities?.length && `My activities included ${list.format(edu.activities)}`
      ),
      meta: {
        location: edu.location,
        status: edu.status,
        cgpa: edu.cgpa,
        percentage: edu.percentage
      }
    });
  });

  /* ---------- Achievements ---------- */
  profile.achievements?.awards?.forEach(a => {
    pushChunk(chunks, {
      chunkType: "achievement",
      source: "achievements",
      title: a.title,
      tags: ["achievement"],
      text: sentences(`${a.title}${a.year ? ` (${a.year})` : ""}`, a.description)
    });
  });

  /* ---------- Competitive Programming Stats ---------- */
  const cps = profile.achievements?.competitiveProgramming;

  if (cps?.leetcode) {
    const { rating, maxRating, percentile, globalRanking, problemsSolved } = cps.leetcode;
    pushChunk(chunks, {
      chunkType: "stat",
      source: "achievements",
      title: "LeetCode Performance",
      tags: ["leetcode", "competitive-programming"],
      text: sentences(
        problemsSolved && `I have solved ${problemsSolved} problems on LeetCode`,
        rating && `My LeetCode rating is ${rating}`,
        maxRating && `My highest rating is ${maxRating}`,
        percentile && `I rank in the top ${percentile.replace(/^top\s+/i, "")}`,
        globalRanking && `My global rank is ${globalRanking}`
      )
    });
  }

  if (cps?.codechef) {
    const { rating, maxRating, stars, division, problemsSolved } = cps.codechef;
    pushChunk(chunks, {
      chunkType: "stat",
      source: "achievements",
      title: "CodeChef Performance",
      tags: ["codechef", "competitive-programming"],
      text: sentences(
        problemsSolved && `I have solved ${problemsSolved} problems on CodeChef`,
        rating && `My CodeChef rating is ${rating}${stars ? ` (${stars})` : ""}`,
        maxRating && `My highest rating is ${maxRating}`,
        division && `I compete in ${division}`
      )
    });
  }

  if (cps?.codeforces) {
    const { rating, maxRating, rank, problemsSolved } = cps.codeforces;
    pushChunk(chunks, {
      chunkType: "stat",
      source: "achievements",
      title: "Codeforces Performance",
      tags: ["codeforces", "competitive-programming"],
      text: sentences(
        problemsSolved && `I have solved ${problemsSolved} problems on Codeforces`,
        rating && `My Codeforces rating is ${rating}`,
        maxRating && `My highest rating is ${maxRating}`,
        rank && `My rank is ${rank}`
      )
    });
  }

  if (cps?.geeksforgeeks) {
    const { problemsSolved, rank } = cps.geeksforgeeks;
    pushChunk(chunks, {
      chunkType: "stat",
      source: "achievements",
      title: "GeeksforGeeks Performance",
      tags: ["geeksforgeeks", "competitive-programming"],
      text: sentences(
        problemsSolved && `I have solved ${problemsSolved} problems on GeeksforGeeks`,
        rank && `My institute rank is ${rank}`
      )
    });
  }

  /* ---------- Overall Stats ---------- */
  const overall = profile.achievements?.overallStats;
  if (overall) {
    pushChunk(chunks, {
      chunkType: "stat",
      source: "achievements",
      title: "Overall Coding Statistics",
      tags: ["stats"],
      text: sentences(
        overall.totalProblemsSolved && `I have solved ${overall.totalProblemsSolved} problems across LeetCode, CodeChef, Codeforces, and GeeksforGeeks`,
        overall.yearsExperience && `I have ${overall.yearsExperience} years of coding experience`,
        overall.commits && `I have made ${overall.commits} commits`
      )
    });
  }

  /* ---------- Experience ---------- */
  profile.experience?.forEach(ex => {
    pushChunk(chunks, {
      chunkType: "experience",
      source: "experience",
      title: `${ex.role} at ${ex.organization}`,
      tags: ["experience"],
      text: sentences(
        `${ex.role} at ${ex.organization}${ex.period ? ` (${ex.period})` : ""}`,
        ex.description,
        ex.highlights?.join(". ")
      ),
      meta: { skills: ex.skills, location: ex.location }
    });
  });

  /* ---------- Projects ---------- */
  const projectList = profile.projects || [];

  // Summary chunk — enables generic queries like "list your projects" or "what have you built?"
  if (projectList.length > 0) {
    const featuredNames = projectList.filter(p => p.featured).map(p => p.name);
    const otherNames = projectList.filter(p => !p.featured).map(p => p.name);
    pushChunk(chunks, {
      chunkType: "projectSummary",
      source: "projects",
      title: `${name} — Projects Overview`,
      tags: ["project", "summary"],
      text: sentences(
        `My portfolio includes ${projectList.length} ${projectList.length === 1 ? "project" : "projects"}`,
        featuredNames.length && `Featured work includes ${list.format(featuredNames)}`,
        otherNames.length && `I also showcase ${list.format(otherNames)}`
      )
    });
  }

  // Individual project chunks
  projectList.forEach(prj => {
    pushChunk(chunks, {
      chunkType: "project",
      source: "projects",
      title: prj.status ? `${prj.name} — ${prj.status}` : prj.name,
      tags: ["project", prj.category].filter(Boolean),
      text: sentences(
        `${prj.name} — ${prj.description}`,
        prj.contribution, prj.problem, prj.decision, prj.limitation,
        ...(prj.architecture || []).map(step => step.title + " — " + step.detail),
        prj.aliases?.length && "Earlier names include " + prj.aliases.join(", "),
        prj.techStack?.length && `The project uses ${list.format(prj.techStack)}`,
        ...(prj.features || [])
      ),
      meta: prj.links
    });
  });

  /* ---------- Skills ---------- */
  Object.entries(profile.skills || {}).forEach(([cat, skills]) => {
    pushChunk(chunks, {
      chunkType: "skill",
      source: "skills",
      title: `Skills — ${cat}`,
      tags: ["skills", cat],
      text: skills.length && `I work with ${list.format(skills)}.`
    });
  });

  /* ---------- Persist ---------- */
  fs.writeFileSync(
    OUTPUT_FILE,
    JSON.stringify(
      { generatedAt: new Date().toISOString(), count: chunks.length, chunks },
      null,
      2
    )
  );

  console.log(`✅ Normalized ${chunks.length} chunks written to ${OUTPUT_FILE}`);
  return chunks;
}

/* ---------- Run Directly ---------- */
if (process.argv[1] === __filename) {
  normalizePortfolio();
}
