#!/bin/sh
# Rebuild all JS and CSS files and fail if the committed ones do not match their sources.
# Needs a clean checkout, it overwrites the files in plugin/public.

set -e
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain -- plugin/public sourcefiles)" ]; then
	echo "plugin/public or sourcefiles has uncommitted changes, please commit them first."
	exit 2
fi

cd sourcefiles
# Only lightningcss-cli needs its install script.
npm ci --ignore-scripts
npm rebuild lightningcss-cli
npm ci --ignore-scripts --prefix modern
npm run build-css
npm run build-css-themes
npm run build-classic-css
npm run build-classic-js
npm run build-js
cd ..

changes=$(git status --porcelain -- plugin/public)
if [ -n "$changes" ]; then
	echo ""
	echo "These files do not match their sources, please rebuild them (see CI/npm.sh):"
	echo "$changes"
	exit 1
fi
echo "All built files match their sources."
