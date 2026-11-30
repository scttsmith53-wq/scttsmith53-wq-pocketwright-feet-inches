#!/usr/bin/env bash
# Publish the web preview (www/) to GitHub Pages once the repo exists and the box can push.
# Usage: scripts/publish-pages.sh git@github.com:scttsmith53-wq/scttsmith53-wq-pocketwright-feet-inches.git
# Then in the repo: Settings > Pages > Deploy from branch > gh-pages / (root).
# Preview URL: https://scttsmith53-wq.github.io/scttsmith53-wq-pocketwright-feet-inches/  (www/robots.txt and the noindex meta keep it out of search)
set -euo pipefail
remote="${1:?remote URL}"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "$remote"
git push -u origin main
git subtree split --prefix www -b gh-pages-build
git push -f origin gh-pages-build:gh-pages
git branch -D gh-pages-build
