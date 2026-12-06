import { defineConfig } from "vite";

const [repositoryOwner, repositoryName] = (
  process.env.GITHUB_REPOSITORY || ""
).split("/");

const base =
  process.env.GITHUB_ACTIONS === "true" &&
  repositoryName &&
  repositoryName !== `${repositoryOwner}.github.io`
    ? `/${repositoryName}/`
    : "/";

export default defineConfig({ base });
