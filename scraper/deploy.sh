#!/usr/bin/env bash
# Send the current scraper code to a machine and restart it there.
#   scraper/deploy.sh <ssh-host> docker <folder>     e.g.  scraper/deploy.sh home docker 'C:\Users\me\wss-scraper'
#   scraper/deploy.sh <ssh-host> task   <folder>     e.g.  scraper/deploy.sh office task 'C:\wss-scraper\app'
# The machine keeps its own .env and key; neither is in the archive.
set -euo pipefail
host="$1"; mode="$2"; dir="$3"
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
COPYFILE_DISABLE=1 tar -czf "$tmp/scraper.tgz" -C "$here" --exclude node_modules --exclude test --exclude .env --exclude key --exclude logs .
scp -q "$tmp/scraper.tgz" "$host:C:/Temp/wss-scraper.tgz"
scp -q "$here/windows/update.ps1" "$host:C:/Temp/wss-update.ps1"
ssh -o BatchMode=yes "$host" "powershell -NoProfile -ExecutionPolicy Bypass -File C:\\Temp\\wss-update.ps1 -Archive C:\\Temp\\wss-scraper.tgz -Dir \"$dir\" -Mode $mode" 2>&1 | LC_ALL=C tr -d '\r' | grep -v '^[[:space:]]*$'
