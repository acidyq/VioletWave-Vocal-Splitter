#!/bin/zsh
ROOT="$HOME/Library/Mobile Documents/com~apple~CloudDocs/My_Drive/windsurf_projects/vocal_remover_clone"
cd "$ROOT" || exit 1

pkill -f "npm start --workspace server" >/dev/null 2>&1 || true
pkill -f "ts-node-dev --respawn --transpile-only src/index.ts" >/dev/null 2>&1 || true

export PYTHON_BIN="/usr/bin/python3"
export FFMPEG_BIN="/opt/homebrew/bin/ffmpeg"

npm install --workspace server
npm start --workspace server
