import { afterEach, describe, expect, it, vi } from "vitest";
import { createGitHubIssue, getRepositoryStatus } from "./github-adapter";

afterEach(() => vi.unstubAllEnvs());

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
});
