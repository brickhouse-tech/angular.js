# Security Policy

## Supported versions

| Package | Version | Supported |
| ------- | ------- | --------- |
| `@brickhouse-tech/angular-lts` | latest 1.10.x | Yes |
| `@brickhouse-tech/angular-lts` | 1.10.11 and earlier | No. Several advertised fixes were ineffective, and 1.10.10–1.10.11 have a srcset bypass; upgrade to 1.10.12 or later. |
| `angular` (upstream) | all | No. Google ended AngularJS support in January 2022. |

## Reporting a vulnerability

Report privately through [GitHub Security Advisories](https://github.com/brickhouse-tech/angular.js/security/advisories/new). Please do not open a public issue for an unfixed vulnerability.

We aim to acknowledge a report within a few days. Fixes ship as a patch release together with a published advisory, which credits the reporter unless they ask otherwise. Patches are welcome in the advisory's temporary private fork.

## How fixes are verified

Every advisory has a proof of concept in [`test/security/advisories.js`](test/security/advisories.js). CI runs each one against the built package and fails if any reproduces, and runs them against upstream angular@1.8.3 and fails if any does not. The README's advisory table is generated from the same file. A fix is not claimed until its test passes.
