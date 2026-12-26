interface Repository {
  name: string;
  html_url: string;
  pushed_at: string;
  language: string | null;
  description?: string;
  stargazers_count?: number;
  forks_count?: number;
}

interface Commit {
  html_url: string;
  repository: { name: string };
  commit: { message: string; author: { date: string } };
}

export interface ActivityItem {
  name: string;
  detail: string;
  date?: string;
  description?: string;
  url: string;
}

interface Activity {
  commits: ActivityItem[];
  repositories: ActivityItem[];
  checked?: number;
  profile?: { public_repos: number; followers: number } | null;
}

async function read<T>(path: string, signal: AbortSignal): Promise<T | null> {
  try {
    const response = await fetch("https://api.github.com/" + path, { signal });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

// Share public data between Home and Coding without polling in a hidden tab.
let cache: { profile: string; expires: number; data: Activity } | undefined;

export async function getActivity(profile: string, signal: AbortSignal, refresh: boolean) {
  if (!refresh && cache?.profile === profile && cache.expires > Date.now()) return cache.data;
  const username = encodeURIComponent(new URL(profile).pathname.split("/")[1]);
  const [user, repos, commits] = await Promise.all([
    read<Activity["profile"]>(`users/${username}`, signal),
    read<Repository[]>(`users/${username}/repos?sort=pushed&per_page=10`, signal),
    read<{ items: Commit[] }>(`search/commits?q=author:${username}&sort=author-date&order=desc&per_page=8`, signal),
  ]);
  const data: Activity = {
    profile: user,
    checked: user || repos || commits ? Date.now() : undefined,
    repositories: (repos ?? []).filter(r => r.pushed_at && r.name !== username).slice(0, 8).map(r => ({
      name: r.name, url: r.html_url, date: r.pushed_at, description: r.description,
      detail: [r.language, r.stargazers_count != null && `${r.stargazers_count} stars`,
        r.forks_count != null && `${r.forks_count} forks`].filter(Boolean).join(" · "),
    })),
    commits: (commits?.items ?? []).map(c => ({
      name: c.commit.message.split("\n")[0], detail: c.repository.name, date: c.commit.author.date, url: c.html_url,
    })),
  };
  if (!signal.aborted && (data.commits.length || data.repositories.length)) {
    cache = { profile, expires: Date.now() + 300000, data };
  }
  return data;
}
