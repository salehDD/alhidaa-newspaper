#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ -e shadcn-ui ]; then echo "vendor/shadcn-ui already exists; no files changed" >&2; exit 1; fi
git clone --no-checkout https://github.com/shadcn-ui/ui.git shadcn-ui
git -C shadcn-ui checkout --detach 8e277dbcc3cb2753c3f0354455338f68443e63f8
