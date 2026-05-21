## Implementation State

- **Status:** Complete on branch `feat/add-translation` (UI localization delivered beyond original Phase 1 scope).
- **Approved path:** Typed UI locale catalog in `packages/web`, `uiLocale` in `OpenSpecUIGlobalSettings`, hosted-scoped `localStorage` for static mode, `UiLocaleProvider` in live and static app shells.

## Implementation Completed

### Core (`packages/core`)

- Added `UI_DISPLAY_LOCALES`, `UiDisplayLocaleSchema`, and `DEFAULT_UI_DISPLAY_LOCALE` in `ui-localization.ts`.
- Extended `OpenSpecUIGlobalSettingsSchema` with `uiLocale` (default `en`).
- Updated `persistGlobalSettings` pruning and `global-settings.test.ts`.

### Server (`packages/server`)

- Extended `globalSettingsRouter` to accept and validate `uiLocale` on update.
- Added router tests for valid/invalid locale values.

### Web i18n foundation (`packages/web/src/lib/i18n`)

- `schema.ts` — typed `UiMessages` tree (nav, layout, status, settings sections, routes, common actions).
- `locales/en.ts`, `locales/ko.ts` — parallel catalogs.
- `languages.ts` — `getUiMessages`, `formatMessage`, fallback to `en`.
- `ui-locale-context.tsx` — `UiLocaleProvider`, `useUiLocale`, `useUiMessages`.
- `ui-locale-storage.ts` — hosted-scoped `openspecui:ui-locale` for static mode.
- `use-format-time.ts` — localized relative time strings.

### App integration

- `UiLocaleProvider` mounted in `App.tsx` and `App.static.tsx`.
- Live mode: reads/writes `globalSettings.uiLocale` via tRPC; sets `document.documentElement.lang`.
- Static mode: reads/writes `localStorage` only.

### Localized surfaces (delivered)

| Area                 | Files / notes                                                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Phase 1 (layout)** | `nav-items.ts`, `desktop-sidebar`, `mobile-tabbar`, `mobile-header`, `status-bar`, `cli-health-gate`, Settings display language + appearance                                                                   |
| **Dashboard**        | `dashboard.tsx` — cards, workflow, git snapshot, relative time                                                                                                                                                 |
| **Lists**            | `change-list.tsx`, `archive-list.tsx`, `spec-list.tsx`                                                                                                                                                         |
| **Detail routes**    | `change-view.tsx`, `change-command-bar`, `artifact-output-viewer`, `folder-editor-viewer`, `spec-view.tsx`                                                                                                     |
| **Config**           | `config.tsx` — OPSX 구성 page, tabs, global/project config, profile UI, dialogs                                                                                                                                |
| **Settings (full)**  | `settings.tsx` — all TOC sections (terminal, OPSX invocation, translation, dashboard, git, CLI, profile, API, hosted app, file watcher, init/install dialogs); `settings-init.ts`; `notification-settings.tsx` |
| **Terminal**         | Shell/spawn settings + Add/Edit Shell/Command modals, `terminal-spawn-command-dialog`                                                                                                                          |
| **OPSX**             | `opsx-propose.tsx`                                                                                                                                                                                             |
| **Shared**           | `toc.tsx`, `format-time.ts`, workflow phase labels via `change-workflow-phase.ts`                                                                                                                              |

### Tests

- `packages/core` — global settings `uiLocale`
- `packages/server` — globalSettings update validation
- `packages/web` — `languages.test.ts`, `format-time.test.ts`, `area-nav.test.tsx`, `settings.test.tsx`, `settings-init.test.ts`, `change-view.test.tsx`

### Changeset

- `.changeset/add-ui-localization.md` — minor `core`/`web`, patch `server`.

## Decisions Taken

| Decision                                   | Rationale                                                                                          |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Typed TS catalogs, not `react-i18next`     | Matches `packages/website`, type-safe keys, no new i18n runtime dep                                |
| `uiLocale` in global settings              | Same pattern as `translationCache`; tRPC + file persistence                                        |
| Static `localStorage` only                 | Static mode has no `globalSettings` API                                                            |
| `config` nav label → «OPSX 구성» vs «설정» | Avoid duplicate Korean «설정» for Config vs Settings                                               |
| Document bodies excluded                   | User content + Markdown bodies use `document-translation` separately                               |
| Extended route localization in same change | User-driven follow-up within `feat/add-translation`; delta specs updated to record delivered scope |

## Divergence Notes

- **Scope expanded:** Original loop plan targeted Phase 1 only; implementation also localized Config, Dashboard, change/spec/archive routes, full Settings TOC, terminal invocation UI, and OPSX Propose.
- **Remaining English (acceptable):** OpenSpec CLI stdout, terminal stream content, user-authored paths/ids, some technical enum values (`argv`, `shellLine`), Google Fonts preset names.

## Verification Evidence

- `pnpm --filter @openspecui/web typecheck`
- `pnpm --filter @openspecui/web test` (unit tests including i18n-related routes)
- Manual: Settings → 한국어 → verify `/changes/*`, `/specs/*`, `/config`, Dashboard

## Spec Sync (2026-05-19)

Main specs updated before archive:

- **Created** `openspec/specs/ui-localization/spec.md` (new capability)
- **Extended** `openspec/specs/opsx-ui-views/spec.md` — display language settings, dashboard/lists, change/spec detail, config/propose, settings TOC/modals
- **Extended** `openspec/specs/web-rendering/spec.md` — static locale bundling and persistence boundary

## Post-Archive

- Archived to `openspec/changes/archive/2026-05-19-add-ui-localization/`.
- Main specs synced on 2026-05-19 (see Spec Sync above).
