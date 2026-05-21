## Research Findings

- `packages/web` has **no** existing i18n runtime (`react-i18next`, `i18next`, etc.). UI copy is hard-coded English across routes and layout components. Navigation labels are centralized in `packages/web/src/components/layout/nav-items.ts` (Dashboard, Config, Specs, Changes, Archive, Settings, Terminal, Git).
- `packages/website` already ships a **typed locale catalog** pattern (`packages/website/src/lib/i18n/locales/en.ts`, `zh.ts`, `schema.ts`, `languages.ts`). That app is separate from `packages/web` and uses SvelteKit URL locale routing; it is a reference pattern, not a shared package.
- **Document translation** is a distinct, mature subsystem: `packages/core/src/document-translation.ts`, `config.translation.*`, Settings **Translation** tab, `document-translation` spec. It must remain untouched except for UI labels on that tab's chrome.
- **Global settings** today only persist `translationCache.entryLimit` via `OpenSpecUIGlobalSettingsSchema` in `packages/core/src/global-settings.ts`, exposed through `globalSettingsRouter` (`get` / `update` / `subscribe`) in `packages/server/src/router.ts`.
- **Static export mode** disables `globalSettings` tRPC queries in `packages/web/src/routes/settings.tsx` (`enabled: !inStaticMode`). Therefore UI display locale in static mode **cannot** rely on server-backed global settings alone; it needs a client persistence path (see Decision).
- Hosted sessions already scope some UI preferences in `localStorage` via `getHostedScopedStorageKey` (e.g. desktop sidebar collapsed state in `desktop-sidebar.tsx`). This pattern is suitable for static-mode locale persistence on the same origin.
- The change delta specs under `openspec/changes/add-ui-localization/specs/` define: new `ui-localization` capability, Settings display-language UX in `opsx-ui-views`, and static catalog bundling in `web-rendering`. Initial locales: **`en`** (default) and **`ko`**.
- Phase 1 surfaces (per proposal): layout chrome, CLI health gate, static snapshot banner, Settings display-language control. Phase 2/3 defer Config, Dashboard, Git, Terminal, and remaining detail views.
- SSG guardrails (`AGENTS.md`): static and live modes must share the same display/mapping logic; browser code must not runtime-import `@openspecui/core` root entry (type-only imports allowed).

## Decision & Plan (For Approval)

### Architecture

- Add a **typed UI locale catalog** under `packages/web/src/lib/i18n/` (mirror website's structure, not a new monorepo package in v1).
- Expose a React **locale context** (`UiLocaleProvider`) at the app shell (`App.tsx` / `App.static.tsx`) with:
  - `locale`: active display locale
  - `setLocale`: persist + re-render
  - `t(messages)`: resolve nested catalog keys with `en` fallback
- Extend **`OpenSpecUIGlobalSettings`** with `uiLocale` validated as `z.enum(['en', 'ko'])`, default `'en'`, persisted to `~/.openspecui/settings.json` through existing `GlobalSettingsManager`.
- Wire **live mode** locale load/save through existing `trpc.globalSettings.get` / `update` / `subscribe`.
- Wire **static mode** locale load/save through **hosted-scoped `localStorage`** (same key scoping as sidebar collapse), with catalogs still bundled at build time via static imports (no extra network fetch).
- On static→live or first live load, prefer server `uiLocale` when present; when only localStorage exists in static, promote to server on next successful `globalSettings.update` (optional sync — implement only if trivial, otherwise document static-only persistence for locale).

### Settings UX

- Add a **Display language** section (or tab anchor) in Settings, separate from the existing **Translation** section.
- Use a select or button group for `en` / `ko`; apply immediately on save; update `document.documentElement.lang`.

### Phase 1 implementation order

1. **Core + server**: `uiLocale` schema, defaults, persistence pruning, router input extension, tests in `global-settings.test.ts` and server router tests.
2. **Web i18n foundation**: catalog types, `en` + `ko` message trees for Phase 1 keys, provider, `useUiLocale` hook, fallback helper.
3. **Shell integration**: wrap root layout; set `lang` attribute; static localStorage adapter.
4. **Migrate Phase 1 strings**: `nav-items` (resolve labels at render time), `desktop-sidebar` collapse aria labels, mobile header/tabbar, static banner (`status-bar` / static layout), `cli-health-gate`, Settings display-language block only.
5. **Tests**: unit tests for fallback + enum validation; component tests for nav labels in `ko`; static-mode localStorage read; settings persistence mutation in live mode.

### Phase 2 / 3 (follow-up PRs or same change if scope approved)

- Phase 2: `config.tsx`, `dashboard.tsx`, `git.tsx`, terminal route chrome.
- Phase 3: list/detail views, Markdown viewer action chrome labels (not body text).

### Explicit non-implementation in this loop

- No `react-i18next` dependency unless a follow-up research spike proves typed catalogs cannot scale.
- No changes to `document-translation` pipeline, `config.translation`, or Translation tab behavior.
- No `packages/website` changes.

## Capability Impact

### New or Expanded Behavior

- `ui-localization`: display locale catalog, fallback, persistence, static/live resolution, phased coverage, independence from document translation.
- Users can set Korean UI chrome while leaving document translation settings unchanged.

### Modified Behavior

- `opsx-ui-views`: Settings shows Display language; Phase 1 navigation labels resolve from catalog.
- `web-rendering`: static builds bundle `en` + `ko` catalogs; static mode reads/writes locale without globalSettings API.

## Risks and Mitigations

| Risk                                                                   | Mitigation                                                                                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Static vs live persistence diverge (server vs localStorage)            | Document precedence in implementation notes; use same catalog resolver in both modes; test `entry-client-static.test.tsx` |
| String migration sprawl across `packages/web`                          | Phase gates; centralize Phase 1 keys under `lib/i18n/locales/*`; forbid new hard-coded chrome strings in touched files    |
| Confusion with Translation settings                                    | Distinct section title and spec wording; do not rename Translation tab                                                    |
| `globalSettings` subscription stale after locale change                | Call `refetch` / rely on existing subscribe if wired; add test for settings round-trip                                    |
| SSG bundle size from dual catalogs                                     | Phase 1 catalog is small; both locales are short JSON-like TS objects; monitor but expect negligible impact               |
| Browser must not import `@openspecui/core` at runtime for locale enums | Define `UI_DISPLAY_LOCALES` in `packages/web` or a safe core subpath; duplicate minimal const only if needed              |

## Verification Strategy

- **Core**: `pnpm --filter @openspecui/core test -- global-settings`
- **Server**: extend `global-settings` router tests for `uiLocale` validation
- **Web unit**: `pnpm --filter @openspecui/web test --` paths covering i18n resolver, nav-items, settings display language, static locale storage
- **CI-equivalent** (before PR): `pnpm format:check`, `pnpm lint:ci`, `pnpm typecheck`, `pnpm test:ci`
- **Static**: `pnpm --filter @openspecui/web build:ssg`; smoke open static export and verify nav + banner in `ko` with localStorage seed
- **Manual**: live mode — switch Display language to `ko`, confirm nav + Settings chrome in Korean; confirm Translation target language unchanged; collapsed sidebar tooltip in Korean
