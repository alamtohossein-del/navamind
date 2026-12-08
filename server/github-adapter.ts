import { ENV } from "./_core/env";

type GitHubRepo = { owner: string; repo: string };

function allowedRepositories(): string[] {
  return ENV.githubAllowedRepositories.split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
}

function assertAllowed(repository: GitHubRepo) {
  const fullName = `${repository.owner}/${repository.repo}`.toLowerCase();
  if (!allowedRepositories().includes(fullName)) throw new Error("Repository is not in the GitHub allowlist");
}

function apiUrl(path: string) {
  return `https://api.github.com${path}`;
}

async function githubRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!ENV.githubToken) throw new Error("GITHUB_TOKEN is not configured");
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${ENV.githubToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}`);
  return await response.json() as T;
}

export async function getRepositoryStatus(repository: GitHubRepo) {
  if (!ENV.githubToken || allowedRepositories().length === 0) return { status: "disabled" as const };
  assertAllowed(repository);
  const data = await githubRequest<{ full_name: string; private: boolean; default_branch: string; open_issues_count: number }>(`/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}`);
  return { status: "ready" as const, ...data };
}

export async function createGitHubIssue(repository: GitHubRepo, input: { title: string; body?: string }) {
  if (!ENV.githubToken || allowedRepositories().length === 0) return { status: "disabled" as const };
  assertAllowed(repository);
  const data = await githubRequest<{ number: number; html_url: string }>(`/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}/issues`, {
    method: "POST",
    body: JSON.stringify({ title: input.title, body: input.body ?? "" }),
  });
  return { status: "created" as const, number: data.number, url: data.html_url };
}

export async function getLatestCommit(repository: GitHubRepo) {
  if (!ENV.githubToken || allowedRepositories().length === 0) return { status: "disabled" as const };
  assertAllowed(repository);
  const data = await githubRequest<Array<{ sha: string; html_url: string; commit: { message: string; author?: { date?: string } } }>>(`/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}/commits?per_page=1`);
  const latest = data[0];
  if (!latest) throw new Error("GitHub repository has no commits");
  return { status: "ready" as const, sha: latest.sha, url: latest.html_url, message: latest.commit.message, date: latest.commit.author?.date ?? null };
}
