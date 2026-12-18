# GitHub Pages public demo

ATLAS has a separate, database-free static build deployed at [the public project website](https://bugracinbat.github.io/atlas/). The initial deployment was verified on December 18, 2026. Future deployments should be verified individually.

## Build and verify locally

```sh
npm ci
npm run build:pages
npx playwright install chromium
npm run test:pages
node scripts/serve-pages.mjs
```

The static preview is available at http://127.0.0.1:4173/atlas/. The export defaults to the project subpath `/atlas`; set `ATLAS_PAGES_BASE_PATH` to a different project path (or an empty string for root hosting) consistently for build, tests and preview. Do not deploy the source directory; publish only `out/`.

The build stages just the application, client source and public assets in a temporary directory. It strips API routes and server-only modules from that isolated copy, sets public build flags, generates the static Next.js artifact and cleans the temporary directory. Local source files are never renamed or removed. The browser does not request workspace APIs; imports remain local and in memory, changes are lost on refresh, and JSON downloads remain available.

## Enable hosting (repository owner)

1. Verify the release workflow has completed before merging the deployment PR.
2. Open [Settings → Pages](https://github.com/bugracinbat/atlas/settings/pages).
3. In **Build and deployment**, set **Source** to **GitHub Actions**, not a branch.
4. Merge the deployment PR. Alternatively, after merge run [ATLAS public demo](https://github.com/bugracinbat/atlas/actions/workflows/pages.yml) on main.
5. Check the workflow result and use its emitted deployment URL. Confirm HTTPS, globe, guided demo, network worker, file import and downloads.
6. Verify the public URL before updating the repository About section. The README now links to the verified initial deployment.

The workflow builds and tests pull requests, but only deploys the default branch after its static browser tests pass. No paid hosting plan or separate hosting account is required for a public GitHub Pages project.

## Security boundary

This build cannot expose SQLite or server CRUD routes; there are no server functions deployed. The static HTML includes a resource-loading Content Security Policy and referrer policy as meta tags. GitHub Pages does not allow custom application response headers; the full server-mode policy (including frame-ancestors, X-Frame-Options and Permissions-Policy) is therefore not equivalent. Do not use this static demonstration for confidential or production data. The existing Next.js server mode retains its original header and local-storage safeguards. See [deployment](deployment.md) for server hosting.

## Maintenance

On future changes, verify both normal Next.js CI and the separate Pages build/test workflow. Changes to an API route must continue to be omitted from the static artifact. GitHub Pages is appropriate for this personal portfolio demo, not a production multi-tenant service.

Official references: [GitHub Pages custom workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports).
