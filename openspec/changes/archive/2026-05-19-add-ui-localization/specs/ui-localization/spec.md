# Delta for ui-localization

## Purpose

OpenSpecUI web application display locale and UI string catalog. This capability covers application chrome only. It does not translate user project Markdown, OpenSpec CLI output, or browser document-translation projections.

## ADDED Requirements

### Requirement: Supported UI Display Locales

OpenSpecUI SHALL support a declared set of UI display locales for the web application.

#### Scenario: Resolve a supported locale

- **GIVEN** the user selects a supported display locale
- **WHEN** the web application resolves UI strings
- **THEN** it SHALL use the catalog entry for that locale

#### Scenario: Reject unsupported locale values at persistence boundary

- **GIVEN** a client attempts to persist an unsupported display locale value
- **WHEN** global settings are validated
- **THEN** the server SHALL reject the update
- **AND** the UI SHALL retain the last valid persisted locale

#### Scenario: Default to English

- **GIVEN** no display locale has been persisted
- **WHEN** the web application loads
- **THEN** the display locale SHALL be `en`

### Requirement: UI String Catalog Resolution

OpenSpecUI SHALL resolve in-scope application UI strings from a locale catalog rather than hard-coded literals at call sites.

#### Scenario: Fall back when a translation is missing

- **GIVEN** the active display locale is not `en`
- **AND** a catalog key has no entry for the active locale
- **WHEN** the UI renders that string
- **THEN** it SHALL render the `en` catalog entry
- **AND** SHALL NOT render a raw catalog key to the user

#### Scenario: Keep user content untranslated

- **GIVEN** the UI renders user-authored or CLI-sourced text such as change ids, file paths, commit messages, or Markdown document bodies
- **WHEN** display locale is not `en`
- **THEN** OpenSpecUI SHALL render that content in its source form
- **AND** SHALL NOT pass it through the UI string catalog

### Requirement: UI Display Locale Persistence

OpenSpecUI SHALL persist the selected UI display locale as an intentional global setting.

#### Scenario: Persist display locale in global settings

- **GIVEN** the user selects a new display locale in Settings
- **WHEN** the selection is saved
- **THEN** OpenSpecUI SHALL persist the value in OpenSpecUI global settings
- **AND** subsequent app loads on the same origin SHALL use the saved locale for in-scope UI strings

#### Scenario: Share persisted locale across hosted tabs by design

- **GIVEN** the hosted web application persists a display locale
- **WHEN** another tab on the same origin loads the application
- **THEN** that tab MAY read the same persisted display locale
- **AND** OpenSpecUI SHALL NOT treat display locale as per-tab draft state

### Requirement: Display Locale Switching

OpenSpecUI SHALL allow users to change UI display locale without reloading the project workspace.

#### Scenario: Apply locale immediately

- **GIVEN** the user changes display locale in Settings
- **WHEN** the new value is saved successfully
- **THEN** in-scope UI chrome SHALL re-render in the selected locale without a full page reload

#### Scenario: Roll back on persistence failure

- **GIVEN** the user selects a new display locale
- **WHEN** persistence fails
- **THEN** the UI SHALL keep showing the previous locale
- **AND** SHALL surface an error state for the control

### Requirement: Independence from Document Translation

OpenSpecUI SHALL keep UI display locale independent from document translation configuration.

#### Scenario: Change UI language without changing document translation target

- **GIVEN** document translation is enabled with a configured target language
- **WHEN** the user changes UI display locale
- **THEN** in-scope UI chrome SHALL use the new display locale
- **AND** `config.translation` values SHALL remain unchanged unless the user edits Translation settings separately

### Requirement: HTML Language and Accessibility

OpenSpecUI SHALL expose the active display locale to assistive technologies and document language metadata.

#### Scenario: Set root language

- **GIVEN** the active display locale is `ko`
- **WHEN** the application shell renders
- **THEN** the root document or application shell SHALL expose `lang="ko"` (or a valid BCP 47 tag for that locale)

#### Scenario: Localize collapsed navigation accessible names

- **GIVEN** the desktop sidebar is collapsed
- **WHEN** navigation icons are shown without visible labels
- **THEN** each icon control SHALL expose an accessible name resolved from the active display locale catalog

### Requirement: Phased UI Coverage

OpenSpecUI SHALL localize application surfaces according to declared phases.

#### Scenario: Phase 1 coverage

- **GIVEN** Phase 1 is delivered
- **WHEN** the user sets display locale to `ko`
- **THEN** layout navigation labels, static snapshot banner text, CLI health gate copy, and Settings display-language controls SHALL render in Korean

#### Scenario: Extended route coverage delivered in change add-ui-localization

- **GIVEN** change `add-ui-localization` is applied
- **WHEN** the user sets display locale to `ko`
- **THEN** Dashboard, Config (`/config`), Changes list and detail (`/changes`, `/changes/{id}`), Specifications list and detail (`/specs`, `/specs/{id}`), Archive list, full Settings sections and modals, terminal invocation settings, OPSX Propose, and shared TOC chrome SHALL render in Korean where catalog keys exist
- **AND** Markdown document bodies, CLI streams, and user-authored identifiers SHALL remain in source form

#### Scenario: Phase 3 markdown chrome only

- **GIVEN** Phase 3 localizes Markdown viewer chrome
- **WHEN** display locale is not `en`
- **THEN** viewer action labels and empty states in scope SHALL use the UI catalog
- **AND** rendered Markdown body text SHALL remain source language unless the user invokes document translation separately

### Requirement: Static and Live Catalog Parity

OpenSpecUI SHALL resolve UI strings from bundled catalogs in static export mode without requiring a live settings API for catalog content.

#### Scenario: Switch locale in static export mode

- **GIVEN** the application runs in static export mode
- **AND** supported locale catalogs are bundled at build time
- **WHEN** the user changes display locale using available static-mode controls
- **THEN** in-scope UI chrome SHALL re-render using the bundled catalog for that locale
- **AND** SHALL NOT require WebSocket or tRPC availability for catalog lookup
