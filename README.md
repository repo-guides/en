# Repo Guides

Repo Guides helps software engineers and technical professionals discover meaningful open-source contribution opportunities. Its curated catalog brings together technically relevant projects, practical contribution guidance and documented contributor rewards, helping experts assess where to invest their time and skills.

The platform includes a static GitHub Pages frontend with 15 route pages, a Node.js 24 API, SQLite persistence and GitHub OAuth. Repositories span nine categories, with search, contributor and technology filters, saved repositories, and detailed project guides.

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

Edit the corresponding file in backend/data/categories/ (for example web3.txt or ai.txt). Each nonempty category file has independent numbering. Run npm run generate and npm test after catalog changes. Listings require public evidence of completed contributor payouts, not merely a donation link or an unverified bounty proposal. All data is a December 23, 2026 research snapshot; confirm that a funded issue is still open and unclaimed before starting work.

