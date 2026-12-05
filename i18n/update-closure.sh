#!/bin/bash
# Downloads the Closure Library i18n symbol files into closure/.
#
# Usage: update-closure.sh [closure-library git ref]
#
# The default ref is the release that produced the committed closure/ files
# (CLDR 31.0.1). google/closure-library is archived; its last release tag is
# v20230802.

set -euo pipefail

CLOSURE_REF="${1:-v20170521}"

cd "$(dirname "$0")"

I18N_BASE="https://raw.githubusercontent.com/google/closure-library/${CLOSURE_REF}/closure/goog/i18n"

fetch() {
  curl --fail --silent --show-error --location "$I18N_BASE/$1" --output "closure/$2"
}

fetch currency.js currencySymbols.js
fetch datetimesymbols.js datetimeSymbols.js
fetch datetimesymbolsext.js datetimeSymbolsExt.js
fetch numberformatsymbols.js numberSymbols.js
fetch numberformatsymbolsext.js numberSymbolsExt.js
fetch pluralrules.js pluralRules.js

echo "closure/ updated from google/closure-library@${CLOSURE_REF}"
