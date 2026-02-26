# Repository Guidelines

## Project Structure & Module Organization
- `pages/`: file-based routes for the Nuxt app (primary UI entry points).
- `components/`: reusable Vue components (auto-imported by Nuxt).
- `assets/`: source styles and images processed by Nuxt (e.g., `assets/css/main.css`).
- `public/`: static files served at the site root (no processing).
- `server/`: server-side endpoints and middleware (Nitro).
- `utils/`: shared helpers and utilities.
- `nuxt.config.ts`: Nuxt configuration (modules, CSS, Nitro preset).
- `dist/` and `.nuxt/`: build and generated artifacts (do not edit manually).

## Build, Test, and Development Commands
Use `pnpm` (lockfile present).
- `pnpm install`: install dependencies.
- `pnpm dev`: start local dev server at `http://localhost:3000`.
- `pnpm build`: production build.
- `pnpm preview`: preview the production build locally.
- `pnpm generate`: generate a static build (when applicable).

## Coding Style & Naming Conventions
- Indentation: 2 spaces (see `nuxt.config.ts`).
- TypeScript + Vue SFCs are the default.
- Follow existing naming patterns: `PascalCase` for components (e.g., `HealthCard.vue`), `kebab-case` for routes (e.g., `pages/health-check.vue`).
- No lint/format scripts are configured; keep changes minimal and consistent with nearby code.

## Testing Guidelines
- No test framework is configured yet.
- If you add tests, document the framework and add scripts to `package.json`.

## Commit & Pull Request Guidelines
- Commit messages follow Conventional Commits with optional scopes (examples from history):
  `feat(ui): ...`, `refactor: ...`, `style: ...`, `build: ...`.
- PRs should include a concise description, steps to verify, and screenshots for UI changes.
- Link related issues/tickets when applicable.

## Security & Configuration Tips
- Environment secrets live in `.env` (e.g., `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `GLM_KEY`).
- Do not commit real secrets in new changes; use local overrides or provider-managed secrets in deployment.
