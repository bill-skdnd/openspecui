# Delta for opsx-ui-views

## ADDED Requirements

### Requirement: UI Display Language Settings

The UI SHALL expose UI display locale controls separately from document translation settings.

#### Scenario: Show display language section

- **GIVEN** the settings view is open
- **WHEN** runtime settings are rendered
- **THEN** the UI SHALL include a dedicated Display language (or Interface language) section
- **AND** that section SHALL be visually and semantically distinct from the Translation section used for Markdown document translation

#### Scenario: List supported display locales

- **GIVEN** the display language section is visible
- **WHEN** the user opens the locale selector
- **THEN** the UI SHALL list every supported UI display locale declared by `ui-localization`
- **AND** SHALL indicate the active selection

#### Scenario: Localize primary navigation labels in Phase 1

- **GIVEN** Phase 1 localization is delivered
- **WHEN** the primary navigation is rendered with a non-English display locale
- **THEN** navigation labels for in-scope items (Dashboard, Config, Specs, Changes, Archive, Settings, Terminal, Git) SHALL resolve from the UI catalog
- **AND** route paths SHALL remain unchanged

### Requirement: Localized Dashboard and List Views

The UI SHALL resolve list and dashboard chrome strings from the UI catalog when a non-English display locale is active.

#### Scenario: Dashboard chrome in Korean

- **GIVEN** display locale is `ko`
- **WHEN** the dashboard loads
- **THEN** section titles, empty states, workflow labels, and relative-time suffixes in scope SHALL render in Korean

#### Scenario: Change and archive list chrome

- **GIVEN** display locale is `ko`
- **WHEN** the changes or archive list view loads
- **THEN** page titles, descriptions, empty states, and workflow badges in scope SHALL render in Korean

#### Scenario: Spec list chrome

- **GIVEN** display locale is `ko`
- **WHEN** the specifications list loads
- **THEN** the page title, loading state, and empty state SHALL render in Korean

### Requirement: Localized Change and Spec Detail Views

The UI SHALL resolve change and specification detail chrome from the UI catalog.

#### Scenario: Change detail command bar and tabs

- **GIVEN** display locale is `ko`
- **WHEN** the user opens `/changes/{id}`
- **THEN** command bar actions, folder tab label, artifact status labels, and error/loading copy in scope SHALL render in Korean
- **AND** artifact ids and file paths SHALL remain untranslated

#### Scenario: Spec detail chrome

- **GIVEN** display locale is `ko`
- **WHEN** the user opens `/specs/{id}`
- **THEN** loading, not-found, back link, and validation summary labels in scope SHALL render in Korean
- **AND** spec Markdown body SHALL remain source language unless document translation is used separately

### Requirement: Localized OPSX Config and Propose Surfaces

The UI SHALL resolve OPSX configuration and quick-propose chrome from the UI catalog.

#### Scenario: Config page chrome

- **GIVEN** display locale is `ko`
- **WHEN** the config view loads
- **THEN** page title, tabs, global/project config labels, profile controls, and in-scope dialogs SHALL render in Korean

#### Scenario: OPSX Propose chrome

- **GIVEN** display locale is `ko`
- **WHEN** the propose surface is shown
- **THEN** titles, descriptions, placeholders, and action labels in scope SHALL render in Korean

### Requirement: Localized Settings Table of Contents and Modals

The UI SHALL localize all settings section headings and in-scope modal chrome.

#### Scenario: Settings TOC matches section headings

- **GIVEN** display locale is `ko`
- **WHEN** the settings page renders
- **THEN** each TOC entry SHALL match the localized `h2` for its section (terminal, notifications, translation, init OpenSpec, etc.)

#### Scenario: Init and install CLI modals

- **GIVEN** display locale is `ko`
- **WHEN** the user opens Initialize OpenSpec or Install/Update CLI dialogs from settings
- **THEN** dialog titles, buttons, and success hints in scope SHALL render in Korean
