# Repo Guides

Repo Guides is a research-driven discovery platform for Web3 technical professionals. Its curated catalog connects engineers and researchers with open-source blockchain projects, technical specialties and documented contributor reward pathways, helping them assess where to invest their expertise.

The platform includes a static GitHub Pages frontend, a Node.js 24 API, SQLite persistence and GitHub OAuth. Repositories span Web3 technical categories, with search, ecosystem, reward model and technology filters, saved repositories, and detailed project guides.

## Start here

Read [DEPLOYMENT.md](DEPLOYMENT.md) for local setup, GitHub OAuth registration, backend hosting and automatic GitHub Pages deployment.

```sh
npm test
npm run frontend
# In a second terminal, after configuring backend/.env:
npm run backend
```

The backend stores Repo Guides identity and hashed session credentials, not GitHub passwords or access tokens. The frontend uses its own branding and redirects to the actual GitHub authorization page. No live services or OAuth credentials are included in this package.

## Catalog

Edit the corresponding file in backend/data/categories/ (for example layer1.txt or defi.txt). Each nonempty category file has independent numbering. Run npm run generate and npm test after catalog changes. Listings require a documented Web3 contribution reward pathway with a primary source, reward model, status and eligibility guidance. The catalog distinguishes development bounties, grants, recurring contribution pools and security bounties. All data is a December 23, 2026 research snapshot. Confirm current availability and acceptance criteria with the program operator before starting work.

