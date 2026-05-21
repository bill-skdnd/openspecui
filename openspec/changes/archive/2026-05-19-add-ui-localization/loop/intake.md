## User Input

- Explore and formalize multilingual support for the **OpenSpecUI web application** (`packages/web`) only.
- Do **not** include spec/change Markdown document translation or user-authored project content in this change.
- Publish as a proposal (`add-ui-localization`).

## Objective Scope

- Define a new `ui-localization` capability covering display locale, UI string catalogs, fallback, persistence, and switching UX.
- Separate UI display locale from `config.translation` (document translation target language and modes).
- Support live server mode and static export mode with the same catalog resolution rules.
- Phase 1 at minimum: layout navigation, accessibility labels for collapsed sidebar, static snapshot banner, CLI health gate, and Settings display-language control.
- Persist display locale in OpenSpecUI global settings shared across sessions on the same origin (same intentional-global pattern as translation cache settings).
- Initial supported display locales: `en` (default) and `ko`.

## Non-Goals

- Document translation platform behavior (`document-translation` spec remains authoritative).
- Translating OpenSpec artifact bodies, change titles, file names, git commit messages, or terminal/CLI streams.
- `packages/website` localization (already has `en` / `zh` via SvelteKit routes).
- Locale in URL paths for the SPA.
- Choosing a specific i18n library in this intake (implementation detail for research-plan / design).

## Acceptance Boundary

- Proposal and delta specs exist under `openspec/changes/add-ui-localization/`.
- New `ui-localization` spec delta lists requirements with SHALL/MUST and GIVEN/WHEN/THEN scenarios.
- `opsx-ui-views` and `web-rendering` deltas cover Settings display language and static/live catalog resolution without modifying document-translation requirements.
- Specs explicitly state that changing UI display locale does not change document translation settings.
- Phase 1 coverage is testable independently of Phase 2/3.
- Implementation is not required in this change artifact set.
