import { afterEach, describe, expect, it, vi } from "vitest";
import { createGitHubIssue, getLatestCommit, getRepositoryStatus } from "./github-adapter";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GitHub adapter", () => {
  it("stays disabled without a token or allowlist", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    vi.stubEnv("GITHUB_ALLOWED_REPOSITORIES", "");
    await expect(getRepositoryStatus({ owner: "example", repo: "repo" })).resolves.toEqual({ status: "disabled" });
  });

  it("rejects repositories outside the allowlist", async () => {
    vi.stubEnv("GITHUB_TOKEN", "token");
    vi.stubEnv("GITHUB_ALLOWED_REPOSITORIES", "owner/allowed");
    await expect(createGitHubIssue({ owner: "owner", repo: "blocked" }, { title: "test" })).rejects.toThrow("allowlist");
  });

  it("fetches repository status through the allowlisted API path", async () => {
    vi.stubEnv("GITHUB_TOKEN", "secret-token");
    vi.stubEnv("GITHUB_ALLOWED_REPOSITORIES", "owner/allowed");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      full_name: "owner/allowed", private: false, default_branch: "main", open_issues_count: 2,
    }), { status: 200 }));
    await expect(getRepositoryStatus({ owner: "owner", repo: "allowed" })).resolves.toEqual({
      status: "ready", full_name: "owner/allowed", private: false, default_branch: "main", open_issues_count: 2,
    });
    expect(fetchMock).toHaveBeenCalledWith("https://api.github.com/repos/owner/allowed", expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer secret-token" }),
    }));
  });

  it("creates issues and returns the public URL without exposing the token", async () => {
    vi.stubEnv("GITHUB_TOKEN", "secret-token");
    vi.stubEnv("GITHUB_ALLOWED_REPOSITORIES", "owner/allowed");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ number: 7, html_url: "https://github.com/owner/allowed/issues/7" }), { status: 201 }));
    const result = await createGitHubIssue({ owner: "owner", repo: "allowed" }, { title: "test" });
    expect(result).toEqual({
      status: "created", number: 7, url: "https://github.com/owner/allowed/issues/7",
    });
    expect(JSON.stringify(result)).not.toContain("secret-token");
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/issues"), expect.objectContaining({ method: "POST" }));
  });

  it("rejects an empty commit list and provider errors", async () => {
    vi.stubEnv("GITHUB_TOKEN", "secret-token");
    vi.stubEnv("GITHUB_ALLOWED_REPOSITORIES", "owner/allowed");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("[]", { status: 200 }));
    await expect(getLatestCommit({ owner: "owner", repo: "allowed" })).rejects.toThrow("no commits");
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("down", { status: 503 }));
    await expect(getRepositoryStatus({ owner: "owner", repo: "allowed" })).rejects.toThrow("HTTP 503");
  });
});
