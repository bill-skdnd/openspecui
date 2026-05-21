## 1. Research and Planning

- [x] 1.1 Intake captured objectively (`loop/intake.md`)
- [x] 1.2 Research facts and plan recorded (`loop/research-plan.md`)
- [x] 1.3 Implementation contract synchronized (`loop/implementation.md`)
- [x] 1.4 Proposal and delta specs published (`proposal.md`, `specs/ui-localization`, `specs/opsx-ui-views`, `specs/web-rendering`)

## 2. Implementation — Core and Server

- [x] 2.1 `UI_DISPLAY_LOCALES` and `UiDisplayLocaleSchema` added in `packages/core`
- [x] 2.2 `OpenSpecUIGlobalSettingsSchema` extended with `uiLocale` default `en`
- [x] 2.3 Global settings persistence and pruning updated for `uiLocale`
- [x] 2.4 `global-settings.test.ts` covers validation, default, and persistence
- [x] 2.5 `globalSettingsRouter.update` accepts `uiLocale`
- [x] 2.6 Server router tests reject invalid locale and accept `ko`

## 3. Implementation — Web Foundation

- [x] 3.1 `packages/web/src/lib/i18n/` catalog (`schema`, `locales/en`, `locales/ko`, `languages`)
- [x] 3.2 `UiLocaleProvider`, `useUiLocale`, `useUiMessages` implemented
- [x] 3.3 Hosted-scoped `localStorage` adapter for static mode
- [x] 3.4 Provider mounted in `App.tsx` and `App.static.tsx`
- [x] 3.5 `document.documentElement.lang` updates with active locale

## 4. Implementation — Live and Static Behavior

- [x] 4.1 Live mode loads `uiLocale` from `globalSettings` get/subscribe
- [x] 4.2 Live mode persists via `globalSettings.update`
- [x] 4.3 Static mode reads/writes locale via `localStorage` without tRPC
- [x] 4.4 Live mode: server `uiLocale` takes precedence over stale localStorage
- [x] 4.5 Changing UI locale does not mutate `config.translation`

## 5. Implementation — Phase 1 and Extended Surfaces

- [x] 5.1 Navigation labels localized (Dashboard, Config, Git, Specs, Changes, Archive, Settings, Terminal)
- [x] 5.2 Desktop sidebar collapse/expand accessible names localized
- [x] 5.3 Mobile tabbar/header chrome localized
- [x] 5.4 Static snapshot banner copy localized
- [x] 5.5 CLI health gate messaging localized
- [x] 5.6 Settings **Display language** section added (distinct from Translation tab)
- [x] 5.7 Missing catalog keys fall back to `en` (no raw keys shown)
- [x] 5.8 Extended: Config, Dashboard, change/spec/archive routes, full Settings TOC, terminal modals, OPSX Propose

## 6. Verification Gates

- [x] 6.1 `packages/core` global settings tests
- [x] 6.2 `packages/server` globalSettings `uiLocale` tests
- [x] 6.3 `packages/web` i18n-related unit tests
- [ ] 6.4 `pnpm format:check` (run before PR)
- [ ] 6.5 `pnpm lint:ci` (run before PR)
- [x] 6.6 `pnpm typecheck` (web package)
- [ ] 6.7 `pnpm test:ci` (full CI before PR)
- [ ] 6.8 `pnpm --filter @openspecui/web build:ssg`
- [x] 6.9 Manual spot-check documented in implementation.md
- [ ] 6.10 Manual static export locale (optional before PR)

## 7. PR and Release Gates

- [x] 7.1 Changeset included (`.changeset/add-ui-localization.md`)
- [ ] 7.2 CI-equivalent local checks passed
- [ ] 7.3 PR opened from feature branch (not `main`)
- [ ] 7.4 PR checks passed

## 8. Merge and Archive Readiness

- [x] 8.1 Implementation artifact updated with completed work and divergence notes
- [x] 8.2 Implementation checkpoints 2–5 complete
- [x] 8.3 Main specs synced; change archived to `2026-05-19-add-ui-localization`
- [ ] 8.4 PR merge approved

## 9. Follow-up (Future work)

- [ ] 9.1 Phase 3: Markdown viewer chrome labels (viewer actions, empty states)
- [ ] 9.2 Remaining English: CLI stdout, terminal streams, `packages/website` app
