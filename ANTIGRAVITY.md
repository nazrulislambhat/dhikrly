# Antigravity Engineering & Pull Request Runbook (`ANTIGRAVITY.md`)

*Standard operating procedures, non-negotiable quality gates, and step-by-step instructions for engineers and AI agents raising Pull Requests on Dhikrly.*

---

## 1. Core Principles ("Halal Khidmah")

Every pull request must strictly honor Dhikrly's founding ethical and technical commitments:

- **Zero Ads & Zero Data Monetisation**: Never add tracking scripts, third-party analytics, ad libraries, or user surveillance mechanisms.
- **Zero Dark Patterns & Zero Guilt Mechanics**: Never shame users for broken streaks or missed prayers. When a streak breaks, encourage gently ("Begin again with Bismillah").
- **Offline-First by Design**: Every feature must degrade gracefully when completely disconnected from the internet. Local storage (`localStorage` / `IndexedDB`) is always the immediate source of truth.
- **Reverent Iconography**:
  - **STRICTLY FORBIDDEN**: AI sparkle icons (`Sparkles`) or generic magic stars.
  - **SANCTUARY MOTIFS**: Use Islamic and calm spiritual icons: `Heart`, `BookOpen`, `CircleDot` (Tasbīḥ/Rosary beads), `MoonStar` (Crescent), `Coffee` (Support/Barakah), `ShieldCheck`.
- **Arabic Text Fidelity**: Uthmani script, full vocalization (ḥarakāt/diacritics), RTL orientation, and non-destructive typography.
- **Sanctuary Palette**:
  - **Pine Teal** (`#073B3A`): Brand deep base & hero headers.
  - **Forest Sanctuary** (`#0B6E4F`): Primary actions, badges, interactive buttons.
  - **Vivid Sunnah** (`#08A045`): Success confirmations, checkmarks.
  - **Apple Sage** (`#6BBF59`): Soft borders, subtle badges.
  - **Antique Gold** (`#DDB771`): Warm highlights, streaks, Jumu'ah themes.
  - **Fiery Vermilion** (`#FF3A20`): Critical delete/warning actions only.

---

## 2. Git Branching Strategy & Clean Workspace

1. **Always Branch from `develop`**:
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feat/<feature-name>   # or fix/<bug-name>
   ```
2. **Never target `main` directly**:
   - All feature and fix PRs must be raised against the `develop` branch.
   - `main` is reserved strictly for stable production releases and desktop deployments.
3. **Keep Workspace Clean**:
   - **NEVER commit personal scratch files** (e.g. `dhikrly-antigravity-prompts.md`).
   - Ensure temporary test outputs (`test-results/`, `playwright-report/`) remain untracked and gitignored.
   - Never commit `.env.local` or service-role keys.

---

## 3. Pre-PR Verification Protocol (The Mandatory 6-Step Gate)

Before opening any Pull Request, you must execute every step of this checklist:

### Step 1: Type Checking
```bash
npm run type-check
```
- Must exit `0` with zero TypeScript errors (`tsc --noEmit`).

### Step 2: Unit Tests
```bash
npm test
```
- Vitest must pass 100% of all unit test suites across all domains (`lib/`, `components/`, `hooks/`, `app/api/`).

### Step 3: Linting
```bash
npx eslint <touched_files>
```
- Must pass with 0 errors. Ensure no React 19 `react-hooks/set-state-in-effect` errors are introduced.

### Step 4: Playwright E2E Tests
```bash
CI=1 npx playwright test
```
- Must pass critical user flows across both Desktop (`1280×800`) and Mobile (`390×844`) viewports.

### Step 5: Accessibility & Viewport Audit
- [ ] Touch targets are at least **44×44px** (`min-h-11` on mobile controls).
- [ ] Keyboard accessible: visible focus outlines and logical tab order.
- [ ] `prefers-reduced-motion: reduce` respected (animations disabled or simplified).
- [ ] No horizontal viewport overflow (`scrollWidth <= innerWidth`).
- [ ] Dark and light theme anti-FOUC tested.

### Step 6: App Version, Update Banner & Changelog
When shipping user-facing features or release updates:
1. Bump version in [`package.json`](file:///Users/nazrul/code/dhikrly/package.json) if cutting a release.
2. Update [`public/changelog.json`](file:///Users/nazrul/code/dhikrly/public/changelog.json) with release highlights.
3. **Randomized Progress Bar Rule**: In [`components/UpdateBanner.tsx`](file:///Users/nazrul/code/dhikrly/components/UpdateBanner.tsx), ensure the update progress is dynamic/randomized (`Math.floor(Math.random() * 25) + 65`) and never displays a hardcoded artificial number like 50% or 75%.
4. Update [`todo.md`](file:///Users/nazrul/code/dhikrly/todo.md): Mark completed roadmap items with `[x]` and update the ranking table.

---

## 4. Pull Request Description Template

Copy and fill this template when submitting your PR:

```markdown
## Summary
Concise 2-3 sentence overview of what this PR accomplishes and why.

## Key Changes
- **Feature/Component**: Description of changes with file links.
- **Data/Storage**: Any schema, migration, or localStorage keys added/updated.
- **Accessibility & UI**: WCAG compliance, responsive notes, theme checks.

## Verification Checklist
- [ ] `npm run type-check` passed (exit 0)
- [ ] `npm test` passed (100% unit tests)
- [ ] `npx eslint` clean (0 errors)
- [ ] `CI=1 npx playwright test` passed (desktop + mobile)
- [ ] Halal Khidmah verified: zero ads, zero tracking, no AI sparkles/stars
- [ ] Touch targets >= 44px and no layout shift
- [ ] `todo.md` and `public/changelog.json` updated (if applicable)

## Screenshots / Proof
[Add screenshots of desktop and mobile viewports, or test execution logs]
```
