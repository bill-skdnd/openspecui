# Change: Add UI localization for the OpenSpecUI web application

## Why

OpenSpecUI (`packages/web`) surfaces almost all application chrome in hard-coded English. Korean-speaking and other non-English users must read navigation, settings, errors, and system banners in English even when the product already supports browser-based **document** translation for Markdown content. UI display language and document translation solve different problems and must not be conflated.

## What Changes

- Introduce a first-class **UI localization** capability for the web application: locale catalog, display-locale selection, fallback, and persistence.
- Add **Display language** controls in Settings (distinct naming from the existing **Translation** section for Markdown documents).
- Localize in-scope application chrome across live server mode and static export mode, with phased coverage defined in the spec.
- Persist the selected UI display locale as an intentional global setting (alongside existing global settings such as translation cache limits).
- Keep user-authored project content, CLI output, terminal streams, and Markdown document bodies out of scope.

## Capabilities

### New Capabilities

- `ui-localization`: Display locale vocabulary, UI string catalog resolution, persistence, switching UX, static/live parity, accessibility (`lang`, `aria-label`), and explicit boundaries versus document translation.

### Modified Capabilities

- `opsx-ui-views`: Settings and navigation surfaces expose display-locale controls and localized chrome labels within declared phases.
- `web-rendering`: Static export and hosted sessions resolve UI strings from the bundled catalog without requiring live server APIs for locale switching.

## Impact

- **packages/web**: Locale provider, catalog, and refactors of hard-coded UI strings (starting with layout chrome and Settings).
- **packages/core**: Extend `OpenSpecUIGlobalSettings` with `uiLocale` (or equivalent) and persistence helpers.
- **packages/server**: Expose UI locale through existing global settings tRPC routes.
- **Static export / SSG**: Bundle all supported locale catalogs; verify `build:ssg` with localized chrome.
- **Out of scope**: `packages/website`, `document-translation`, OpenSpec artifact Markdown bodies, OpenSpec CLI stdout/stderr text.
- **Tests**: Locale fallback, settings persistence, navigation label resolution, static-mode catalog resolution.

## Phased Delivery (normative in spec)

| Phase       | Surfaces                                                                                                                                  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **1 (MVP)** | Layout chrome (sidebar, mobile tabbar/header), CLI health gate, static snapshot banner, Settings shell including Display language control |
| **2**       | Config, Dashboard, Git, Terminal route chrome                                                                                             |
| **3**       | Remaining list/detail views and Markdown viewer **chrome** labels only (not document body text)                                           |

## Non-Goals

- Translating spec/change/archive Markdown bodies (handled by `document-translation`, separate feature).
- Renaming or merging the existing Translation settings tab behavior.
- Localizing `packages/website` (separate SvelteKit app with its own locale routing).
- Server-side or CLI-driven translation of OpenSpec CLI command output.
- URL path prefixes per locale (e.g. `/ko/dashboard`) for the SPA.
