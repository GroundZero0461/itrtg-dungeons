# ITRTG Dungeon Manager

## Deploy to GitHub Pages

1. Push this repository to GitHub. The deployment workflow runs when changes are pushed to `master`.
2. In the repository on GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. Push a commit to `master`, or start the **Deploy to GitHub Pages** workflow manually from the repository's **Actions** tab.
4. When the workflow completes, open its deployment URL. For a project repository, the address is typically `https://OWNER.github.io/REPOSITORY/`.

The workflow installs dependencies, builds the site, and publishes `dist/`. Vite uses the repository name as the project-site base path during GitHub Actions builds, so the app and pet images load from the correct URLs. No deployment secrets are required.
