# Delta for web-rendering

## ADDED Requirements

### Requirement: UI Locale Bundling in Static Export

The web application SHALL bundle all supported UI display locale catalogs when built for static export.

#### Scenario: Build static export with locale catalogs

- **GIVEN** the static export build runs
- **WHEN** client assets are produced
- **THEN** the build SHALL include catalog resources for every supported UI display locale
- **AND** static mode SHALL NOT depend on a live server to fetch UI string catalogs

### Requirement: UI Display Locale Persistence Boundary in Static Mode

The web application SHALL treat UI display locale as an intentional global preference in static export mode using the same persistence boundary as live mode where storage is available.

#### Scenario: Read persisted locale in static mode

- **GIVEN** the application runs in static export mode
- **AND** a UI display locale was previously persisted for this origin
- **WHEN** the application shell loads
- **THEN** it SHALL initialize in-scope UI chrome using the persisted locale when valid
- **AND** SHALL fall back to `en` when no valid persisted locale exists

#### Scenario: Do not conflate UI locale persistence with document translation sessions

- **GIVEN** the application runs in static export mode
- **WHEN** UI display locale is persisted or read
- **THEN** that value SHALL remain separate from per-document translation session state
- **AND** SHALL remain separate from `config.translation` document translation preferences except where the user explicitly changes each setting independently
