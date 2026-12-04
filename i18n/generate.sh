#!/bin/bash
# Regenerates src/ngLocale/*.js from closure/ and src/ngParseExt/ucd.js from
# ucd/src/ucd.all.flat.xml.gz. Run update-closure.sh / update-ucd.sh first to
# change the input data.

set -euo pipefail

BASE_DIR="$(dirname "$0")"

npm run test-i18n

node "$BASE_DIR/src/closureSlurper.js"

npm run test-i18n-ucd

echo "Generating ngParseExt"
node "$BASE_DIR/ucd/src/extract.js"
