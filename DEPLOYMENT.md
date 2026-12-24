# Repo Guides — setup and deployment

The frontend is static HTML, CSS and JavaScript. The API is an independent Node.js 24 server with SQLite. No framework build, external database server or npm dependencies are required. The two services can be hosted separately from one source repository.

## 1. Folder structure

```
repo-guides/
  frontend/                         # Only this folder is published to GitHub Pages
    index.html                      # Landing page
    signin/index.html               # Sign-in / OAuth handoff UI
    repositories/index.html         # All categories
    ai/index.html                   # Category pages (each has its own physical folder)
    layer1/index.html
    saved/index.html
    about/index.html
    privacy/index.html
    assets/                         # Shared frontend code and original brand mark
  backend/
    src/                            # API, OAuth, SQLite and session logic
    data/categories/                # Independently maintained Web3 catalogs
      ai.txt
      layer1.txt
      ...
    .env.example                    # Local environment template
    Dockerfile                      # Optional containerized hosting
  scripts/                          # Static page generator and public API configuration
  .github/workflows/pages.yml        # Publishes frontend only
  render.yaml                       # Optional Render Blueprint
  DEPLOYMENT.md
```

## 2. Routes

These are real static directory routes, not server rewrites. A direct link or browser refresh works on GitHub Pages. GitHub Pages may redirect a URL lacking its final slash to the equivalent URL with a slash. Previous general-purpose category URLs continue to resolve to relevant Web3 listings.

| Page | URL |
|---|---|
| Landing | https://repo-guides.github.io/en/ |
| Sign in | https://repo-guides.github.io/en/signin/ |
| All repositories | https://repo-guides.github.io/en/repositories/ |
| Layer 1 & Protocols | https://repo-guides.github.io/en/layer1/ |
| Layer 2 & Scaling | https://repo-guides.github.io/en/scaling/ |
| DeFi & Finance | https://repo-guides.github.io/en/defi/ |
| Smart Contract Languages & Libraries | https://repo-guides.github.io/en/smart-contracts/ |
| Wallets & Identity | https://repo-guides.github.io/en/wallets/ |
| Web3 Developer Tools | https://repo-guides.github.io/en/developer-tools/ |
| Interoperability & Bridges | https://repo-guides.github.io/en/interoperability/ |
| Oracles & Analytics | https://repo-guides.github.io/en/data/ |
| Security & Auditing | https://repo-guides.github.io/en/security/ |
| Privacy & Zero-Knowledge | https://repo-guides.github.io/en/privacy-crypto/ |
| Decentralized Compute, Storage & DePIN | https://repo-guides.github.io/en/compute/ |
| Governance & DAOs | https://repo-guides.github.io/en/governance/ |
| Bitcoin & Mining | https://repo-guides.github.io/en/bitcoin/ |
| AI & Web3 | https://repo-guides.github.io/en/ai/ |
| Saved repositories | https://repo-guides.github.io/en/saved/ |
| About / privacy | https://repo-guides.github.io/en/about/ and https://repo-guides.github.io/en/privacy/ |

Sign-in is currently disabled. Visitors can browse, search and filter the catalog without a GitHub account. The backend serves the catalog to the configured frontend origin but disables OAuth, sessions and saved-repository endpoints. The catalog is publicly visible in the source repository.

To restore GitHub sign-in, set `SIGN_IN_ENABLED` to `true` in `backend/src/features.js`, run `npm run generate`, and redeploy both the API and GitHub Pages from the same commit. Keep the existing OAuth credentials and persistent storage configured to restore saved repositories.

## 3. Test locally

Install Node.js **24 LTS**, Python 3 (only needed for the local static server), and Git. Open the extracted project's root in a terminal.

```sh
node --version
npm test
npm run frontend
```

Visit http://localhost:8000/. You can see the landing page immediately even without the backend. Use the same hostname (localhost) everywhere; 127.0.0.1 is a different origin.

### Create a local GitHub OAuth app

1. Sign in on GitHub itself and go to https://github.com/settings/developers .
2. Select **OAuth Apps → New OAuth App** (or register one under your organization if authorized).
3. Name: `Repo Guides Development`.
4. Homepage URL: `http://localhost:8000/`.
5. Authorization callback URL: `http://localhost:8787/auth/callback`.
6. Register the application, then generate a client secret. Do not enable device flow; this implementation uses the web OAuth flow.
7. Create the backend environment:

```sh
cd backend
cp .env.example .env
```

On Windows PowerShell use `Copy-Item .env.example .env`. Edit backend/.env in an editor and enter the app's client ID and secret; keep all other example values for local testing.

```dotenv
PORT=8787
FRONTEND_URL=http://localhost:8000/signin/
PUBLIC_API_URL=http://localhost:8787
GITHUB_CLIENT_ID=your-local-app-client-id
GITHUB_CLIENT_SECRET=your-local-app-client-secret
DATABASE_PATH=./storage/repo-guides.sqlite
SESSION_DAYS=30
```

Run `npm start` in backend/ (a second terminal). Check http://localhost:8787/health — it should return {"ok":true}. Open http://localhost:8000/web3/, continue to the sign-in page, and select Continue with GitHub. Complete authorization only on github.com. Test saving a repository, refreshing, navigating to another category, and signing out.

Keep the GitHub secret only in backend/.env or host environment settings. Never put it into config.js, GitHub Pages, frontend code, screenshots or public issues.

## 4. Push the source to GitHub

Open the extracted project's root. If your existing repo has commits, clone it first and copy the project into that clone, then review the changes. Do not force-push over existing work.

For a new empty repository:

```sh
git init
git add .
git commit -m "Build Repo Guides multi-category platform"
git branch -M main
git remote add origin https://github.com/repo-guides/en.git
git push -u origin main
```

Review `git status` and ensure no .env file, SQLite DB, or secrets are staged. The initial Pages workflow may fail until you configure API_BASE and enable Pages; that is expected.

## 5. Host the backend on Render (recommended easiest path)

Render offers managed HTTPS and deploys from GitHub. **A persistent disk requires a paid service**; a free service's filesystem is ephemeral and cannot be used for persistent user sessions. Review the current pricing before selecting a service.

1. Sign up for Render at https://render.com/ and connect the GitHub repository.
2. Create a **Web Service** from repo-guides/en, branch main. Choose Docker runtime. Set Root Directory to `backend`, Dockerfile Path to `./Dockerfile`, Docker Context to `.`. Choose a paid instance, single replica.
3. Attach a persistent disk, mount path `/var/data`, size 1 GB to start. If prompted, choose an instance plan that supports disks.
4. Set Health Check Path to `/health`. The service name determines its public hostname (for example `https://repo-guides-api.onrender.com`); use the actual hostname from your service. Do not use the example unless it is your assigned hostname.
5. Register a **separate production OAuth app** in GitHub:
   - Name: `Repo Guides` (use an accurate app description and operator identity).
   - Homepage URL: `https://repo-guides.github.io/en/`.
   - Authorization callback URL: `https://YOUR-ACTUAL-API-HOST/auth/callback`.
6. In Render Environment, add these settings:

| Variable | Value |
|---|---|
| FRONTEND_URL | https://repo-guides.github.io/en/signin/ |
| PUBLIC_API_URL | https://YOUR-ACTUAL-API-HOST (origin only) |
| GITHUB_CLIENT_ID | Production OAuth client ID |
| GITHUB_CLIENT_SECRET | Production OAuth secret (secret setting) |
| DATABASE_PATH | /var/data/repo-guides.sqlite |
| SESSION_DAYS | 30 |

Render assigns PORT automatically. If an OAuth setting is missing during the first deployment, the API intentionally refuses to start. After setting all values, redeploy. The included render.yaml is an optional Blueprint alternative; it prompts you for the real API URL and OAuth settings. Check the actual name and disk in the Dashboard.

7. Visit `https://YOUR-ACTUAL-API-HOST/health` and confirm {"ok":true}. Do not proceed until this succeeds. If the service logs show disk permission errors, check the persistent disk mount and the runtime user's write access.

### Alternative: self-hosting

Use a Linux VPS with Node.js 24 or Docker and a domain/subdomain pointing to the VPS. Configure a trusted HTTPS reverse proxy (for example Caddy or Nginx), bind the app behind the reverse proxy, and allow only HTTPS externally. Keep the database in a persistent, private directory. The provided Dockerfile can be built using `docker build -t repo-guides-api ./backend`. Use a private environment file and a named volume mounted at /var/data, and set PUBLIC_API_URL to the external HTTPS origin. Do not expose an unencrypted HTTP production login service. Use a single API instance with SQLite. 
   
## 6. Publish the frontend on GitHub Pages

1. In your GitHub repository `repo-guides/en`, open Settings → Pages. Under Build and deployment, choose **GitHub Actions**.
2. Open Settings → Secrets and variables → Actions → Variables → New repository variable.
3. Name: `API_BASE`. Value: your actual Render HTTPS origin (e.g. https://repo-guides-api.onrender.com). This is public config, not a secret. Do not enter the OAuth client secret here.
4. Open Actions → Publish Repo Guides frontend → Run workflow (branch main). The workflow tests the project, generates static route files, inserts the public API address, and uploads only the static pages and assets from **frontend/**. The backend code and database are not in the deployment artifact.
5. Once successful, open https://repo-guides.github.io/en/ and test the routes above. Use the exact deployed HTTPS origin and final slash when configuring FRONTEND_URL.

You can also publish frontend/ to a separate Pages repository by editing frontend/assets/config.js with the actual API_BASE and copying the contents of frontend/ to that repository's publishing root. In that scenario, change FRONTEND_URL to the new site's exact signin URL. Keep the OAuth app homepage accurate.

## 7. Authentication and persistence

- The frontend starts a browser OAuth redirect to the API. The API redirects to GitHub's own authorization page, using state and PKCE protection. GitHub submits the authorization result to the API's fixed callback URL.
- The API requests only the read:user scope, exchanges the code server-side, and uses the returned GitHub token to retrieve the public profile. It does not save that GitHub token, passwords, recovery codes, or any private repo credentials.
- SQLite stores the user's GitHub ID, login, display name, avatar URL, timestamps, saved repositories and hashes of random Repo Guides session credentials. Short-lived OAuth state and handoff records also expire.
- A 30-day HttpOnly, Secure (production), SameSite=Lax API cookie lets the browser silently restore the session via a top-level navigation. Short-lived API tokens stay in JavaScript memory; no GitHub token is sent to the frontend. When the user returns after a page refresh, the API attempts a session resume without sending the user to GitHub again.
- The frontend validates the return category against known routes. The callback URL cannot redirect to an arbitrary website. Access tokens expire after 15 minutes; sessions expire after 30 days by default (1–90 configurable). Signing out revokes the current session and its associated API tokens.
- Persistence is limited by session expiry, cookie clearing/browser policy, logout, and database availability. No application can guarantee permanent sign-in.

The backend uses prepared SQLite statements, origin checks, PKCE, single-use handoffs, and expiry cleanup. Before production, review deployment-specific privacy obligations, set an operator contact and data removal process, apply appropriate edge rate limiting to login and API paths, and establish an encrypted backup process. This starter has not been independently security audited.

## 8. Maintain the project catalog

Edit the corresponding .txt file in backend/data/categories/ using the existing numbered format. Each category file has its own project numbering, starting at 1. The backend combines the files for the authenticated catalog API and the frontend does not need any changes when you add an entry.

| Category | Data file |
|---|---|
| Layer 1 & Protocols | layer1.txt |
| Layer 2 & Scaling | scaling.txt |
| DeFi & Finance | defi.txt |
| Smart Contract Languages & Libraries | smart-contracts.txt |
| Wallets & Identity | wallets.txt |
| Web3 Developer Tools | developer-tools.txt |
| Interoperability & Bridges | interoperability.txt |
| Oracles & Analytics | data.txt |
| Security & Auditing | security.txt |
| Privacy & Zero-Knowledge | privacy-crypto.txt |
| Decentralized Compute, Storage & DePIN | compute.txt |
| Governance & DAOs | governance.txt |
| Bitcoin & Mining | bitcoin.txt |
| AI & Web3 | ai.txt |

For example, append the next entry to backend/data/categories/defi.txt:

```text
16. Example Project
   GitHub: https://github.com/owner/repository
   Stars: 1,250 | Active contributors (12 months): 6
   Category: DeFi & Finance
   Tech: TypeScript
   License: MIT
   Ecosystem: Ethereum
   Reward model: Development bounty
   Reward status: Scope approval required
   Opportunity: https://example.com/contributor-program
   Description: A short factual description.
   Assessment: Document approved work, eligibility and payment terms using primary sources.
   Source: https://github.com/owner/repository ; https://example.com/contributor-program
```

This example is fictional; do not publish it. Use an actual verified repository and one of the exact category names in frontend/assets/categories.js. Add new categories by updating frontend/assets/categories.js and creating a matching text file in backend/data/categories/ (filename equals the category route ID). The validator rejects missing or unknown category files, mismatched category labels and duplicate repository URLs across categories. Run `npm run generate` after any catalog or category changes to regenerate physical routes and public aggregate counts (no repository details). Re-run `npm test` before deployment. Commit and push to redeploy the backend (and frontend if categories/counts change). Counts and program availability are research snapshots. Confirm the current reward terms with the program operator.

### Backup and deletion

The SQLite DB stores personal profile and saved data. It lives in backend/storage locally or /var/data on Render. Back up using a consistent SQLite backup (not copying only the main database file while WAL is active). Protect backups and limit operator access. To process an authenticated deletion request, verify identity privately and use a controlled SQLite maintenance procedure to delete the user record; foreign keys cascade sessions and saved repos. Never ask users for GitHub passwords or secrets. Configure a private support contact before launch.

## 9. Troubleshooting

| Symptom | Check |
|---|---|
| Static page 404 | Pages workflow succeeded, correct /en/ repository path, actual folder and index.html exist. |
| Backend not configured | Set Actions variable API_BASE, rerun workflow. |
| Health check fails | Check backend logs, environment variables, Docker build, disk write access. |
| Invalid redirect URI | GitHub callback must be the exact API origin + /auth/callback; FRONTEND_URL must point to /en/signin/. |
| CORS error | FRONTEND_URL must have the exact origin of the frontend, including scheme and port locally. |
| Login repeats | Check cookie availability, HTTPS, private browsing settings, callback path, session expiry, and persistence of SQLite disk. |
| Saved projects disappear | Check that DATABASE_PATH points to the persistent disk, not ephemeral storage. |
| API returns 401 | Session expired or revoked. Return to sign-in and restore or authorize again. |

## 10. Official reference links

- GitHub Pages custom workflows: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- GitHub OAuth registration: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app
- GitHub OAuth flow: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- Render persistent disks: https://render.com/docs/disks
- Render blueprint specification: https://render.com/docs/blueprint-spec
- Render pricing: https://render.com/pricing
