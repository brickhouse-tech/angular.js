#!/bin/bash
# Downloads the Unicode Character Database (flat XML) into
# ucd/src/ucd.all.flat.xml.gz.
#
# Usage: update-ucd.sh [unicode version]
#
# The default version is the one that produced the committed
# src/ngParseExt/ucd.js. The archive is only rewritten when the XML content
# changes, so re-running with the same version leaves the tree clean.

set -euo pipefail

UNICODE_VERSION="${1:-8.0.0}"

cd "$(dirname "$0")"

TARGET="ucd/src/ucd.all.flat.xml.gz"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

curl --fail --silent --show-error --location \
  "https://www.unicode.org/Public/${UNICODE_VERSION}/ucdxml/ucd.all.flat.zip" \
  --output "$WORK_DIR/ucd.zip"
unzip -q "$WORK_DIR/ucd.zip" ucd.all.flat.xml -d "$WORK_DIR"

if [ -f "$TARGET" ] && gzip -dc "$TARGET" | cmp -s - "$WORK_DIR/ucd.all.flat.xml"; then
  echo "$TARGET already holds Unicode ${UNICODE_VERSION}"
else
  gzip -9 -n -c "$WORK_DIR/ucd.all.flat.xml" > "$TARGET"
  echo "$TARGET updated to Unicode ${UNICODE_VERSION}"
fi
