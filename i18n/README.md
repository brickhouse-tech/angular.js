# i18n directory overview:

- closure/ - Closure Library i18n files the locale rules are generated from
- src/ - source files
- spec/ - spec files for stuff in src directory
- ucd/ - Unicode Character Database extractor for src/ngParseExt/ucd.js
- generate.sh - runs the specs, then regenerates src/ngLocale/ and src/ngParseExt/ucd.js from the
  committed inputs
- update-closure.sh [ref] - downloads closure/ from google/closure-library at a git ref
- update-ucd.sh [version] - downloads ucd/src/ucd.all.flat.xml.gz from unicode.org

## Inputs

The committed inputs are the pinned defaults of the update scripts:

| Input | Source | Pinned version |
| --- | --- | --- |
| closure/ | google/closure-library (archived) | `v20170521` (CLDR 31.0.1) |
| ucd/src/ucd.all.flat.xml.gz | unicode.org/Public/<version>/ucdxml | `8.0.0` |

Running the update scripts with no arguments and then `generate.sh` reproduces the committed
src/ngLocale/ and src/ngParseExt/ucd.js byte-for-byte. The generator writes 723 locale files.
src/ngLocale/ also holds 15 older locales that CLDR 31 dropped (ca-es-valencia, ckb-*, cu*,
eo-001, prg*, tk*, vo*). The generator leaves those untouched.

src/closureI18nExtractor.js only handles the data shape of `v20170521`. Every later
closure-library tag fails in closureSlurper.js: `v20170626` to `v20210106` with
`Cannot read properties of undefined (reading 'DATETIME_FORMATS')`, and later tags with
`goog.requireType is not a function`. Moving past CLDR 31 needs extractor changes.

## Regenerating in CI

The `i18n` workflow (`.github/workflows/i18n.yml`, run manually) takes optional closure ref and
Unicode version inputs, runs the update scripts and `generate.sh`, and opens a pull request if
anything changed.
