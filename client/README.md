# Yuvraj Mehta’s portfolio

The React and Vite client serves the complete portfolio from a bundled snapshot. The Express API can refresh it with newer content, fetch coding profiles and answer questions. Coding shows public commits and repositories from GitHub, with saved project links when GitHub is unavailable.

## Run locally

Use Node 22.12+ or 24 and npm. Run the following from the repository root.

```sh
npm --prefix client ci
npm --prefix client run dev -- --host 127.0.0.1
```

Open [the local site](http://127.0.0.1:5173/). To run the optional API, open another terminal at the repository root.

```sh
npm --prefix server ci
PORT=3500 npm --prefix server start
```

The API requests public coding statistics on startup and refreshes its cache hourly. The browser marks missing data as saved. Chat answers common questions locally by default. The conversation stays in browser storage until cleared. Recruiter text matching runs in memory and clears when the visitor leaves the page.
## Contact delivery

The contact page submits directly to [FormSubmit](https://formsubmit.co/documentation) over HTTPS. The destination is the email address in the bundled profile. The first submission can trigger an activation email. Open that email in the published inbox and approve the form. Check spam and verify the public origin after deployment.

The existing server integration with Formspree takes priority when the contact API reports an enabled form. Leave `CONTACT_FORM_ID` empty for FormSubmit. A rejected request, activation notice or timeout preserves the draft. Visitors can use **Open email app** or **Compose in Gmail** to send the draft manually. The client never retries an uncertain submission automatically. Provider acceptance does not confirm inbox delivery.

## Update the content

Edit [the published profile](../server/src/data/portfolio.json). Advance its ISO `meta.generatedAt` timestamp when publishing a new version. The timelines use the experience and education records. Keep role names unique so links to individual entries work. The skill logos, levels and Core skills self-assessments live in [skills.ts](src/data/skills.ts). Skill links use the technology names listed on projects.

Store images in [public/art](public/art) and replace [the résumé](public/Yuvraj_Resume.pdf) at the same path. The [artwork notes](ARTWORK.md) include the illustration prompts.

Regenerate the browser snapshot and local chat index from the repository root.

```sh
npm --prefix client run build:knowledge
node server/src/services/rag/normalize.service.js
npm --prefix server test
```

Restart the API after editing the JSON to clear its in-memory profile. The local commands above leave the hosted vector database unchanged. The legacy profile submission endpoint saves a separate file. It cannot publish new website content.

## Verify and build

```sh
npm --prefix client run typecheck
npm --prefix client run lint
npm --prefix client run build
npm --prefix client run check:release
PW_CHANNEL=chrome npm --prefix client run test:e2e
```

The browser tests build a separate production preview, intercept API requests and use Chrome. For Playwright Chromium, install the browser with `npx playwright install chromium` inside the client directory and omit `PW_CHANNEL=chrome`.

Serve `client/dist` at the site root. Resolve clean URLs to the corresponding HTML files before falling back to `index.html`. The included Nginx and Vercel configs support clean routes. Set `VITE_SITE_URL` to the public origin before building previews, canonical links, structured data and the sitemap. The client Dockerfile uses the tracked snapshot. The API defaults to the existing Render service in production. Set `VITE_API_BASE_URL` at build time to override it, then add the site origin to the server’s `ALLOWED_ORIGINS`.

For hosted AI answers, explicitly enable both `VITE_HOSTED_CHAT=true` at build time and `ENABLE_HOSTED_CHAT=true` on the server. This sends questions and up to five recent messages to the API and may incur provider costs. Leave both off for local answers. For hosted retrieval, configure Qdrant and an OpenAI or Gemini provider on the server as described in [the environment example](../server/.env.example). The separate `npm --prefix server run ingest` command sends the profile to the configured embedding service and updates the remote index. Run it only when publishing an updated AI knowledge base.

## Visitor paths and checks

- Open `/recruiter` for the printable overview. Job matching compares terms to documented project stacks. It is a keyword filter and makes no candidate score or hiring prediction.
- Open `/projects/:slug` for a shareable study. Each study links to available evidence and runs an isolated interactive example. The scheduler uses illustrative loads, the board mirrors strokes within one tab and the satellite viewer compares repository samples. External services and original applications run separately.
- Open `/skills?category=map` to explore shared technologies. A skill percentage is a self-assessment. Counts use the canonical project stacks.
- Choose Cinematic, Fast or Reduced motion in the theme menu. System reduced motion takes priority. The small orbit button on the home planet opens the solar system.
- Run `npm --prefix client run check:release` after building. This checks 18 static entries, local files, HTTPS URL syntax and the compressed entry budget. Add `-- --live` to request external targets. Manually review provider blocks, login walls and soft 404s before publishing links.
- Run `PW_CHANNEL=chrome npm --prefix client run profile:flight` after building for local compositor timing on desktop and emulated mobile. Run separately from tests and benchmarks. Inspect frame gaps as well as averages. Repeat on a physical phone before making device performance claims.
- Check server and client with `npm --prefix server audit` and `npm --prefix client audit`. Production uses the npm lockfiles. No hosted model, analytics account or paid service is required to browse the portfolio.


The manual GitHub Actions workflow in `.github/workflows/portfolio-checks.yml` repeats the release checks on demand. It has read-only repository permissions and no deployment step. The browser suite deliberately opts into hosted chat with intercepted requests to test both successful navigation and local fallback. The default release keeps hosted chat disabled.
