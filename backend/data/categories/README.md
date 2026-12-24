# Repository catalog

Each file contains repositories for exactly one category. A category may be empty when no qualifying reward program was verified. Add new entries to the matching file and continue that file's numbering. The file names match category routes and IDs in frontend/assets/categories.js.

Run `npm run generate` and `npm test` from the project root before publishing. The generator validates all category labels and rejects duplicate GitHub repository URLs across files. The API combines the files server-side without exposing a separate data-file endpoint. The frontend public aggregate counts are generated automatically.

| File | Category |
|---|---|
| ai.txt | AI & Machine Learning |
| developer-tools.txt | Developer Tools |
| web-development.txt | Web & App Development |
| cloud-devops.txt | Cloud & DevOps |
| data.txt | Databases & Data Engineering |
| security.txt | Security & Privacy |
| applications.txt | Open-source Applications |
| systems.txt | Systems, Languages & Embedded |
| web3.txt | Web3 & Blockchain |

Only projects with public evidence of completed contributor rewards qualify. Sponsorship buttons, ordinary unpaid contribution paths, security programs unrelated to the listed repository, and unconfirmed bounty proposals do not qualify. Exclude programs known to have ended. Label current programs when recent evidence confirms them and describe other rewarded repositories as historical payout records requiring confirmation of new funding. Algora now markets recruiting, so its past reward labels alone cannot establish that a new bounty is payable. Confirm the current bounty amount, eligibility, claim state and payout method before starting. All research data is a snapshot.
