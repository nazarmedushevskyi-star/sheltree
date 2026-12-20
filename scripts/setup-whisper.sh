#!/usr/bin/env bash
# Installs local speech recognition (whisper.cpp) for voice control of the office.
# Usage:  bash scripts/setup-whisper.sh
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODEL_DIR="$ROOT/workspace/models"
MODEL_FILE="ggml-large-v3-turbo-q5_0.bin"
MODEL_URL="https://huggingface.co/ggerganov/whisper.cpp/resolve/main/$MODEL_FILE"

if ! command -v whisper-cli >/dev/null 2>&1 && ! command -v whisper-cpp >/dev/null 2>&1; then
  if ! command -v brew >/dev/null 2>&1; then
    echo "Homebrew is required (https://brew.sh). Install it and run the script again."
    exit 1
  fi
  echo "Installing whisper.cpp with Homebrew..."
  brew install whisper-cpp
else
  echo "whisper.cpp is already installed."
fi

mkdir -p "$MODEL_DIR"
if [ -s "$MODEL_DIR/$MODEL_FILE" ]; then
  echo "Model already downloaded: $MODEL_DIR/$MODEL_FILE"
else
  echo "Downloading the model (about 570 MB), only once..."
  curl -L --fail -C - -o "$MODEL_DIR/$MODEL_FILE" "$MODEL_URL"
fi
echo
echo "Done. Restart the office (Ctrl+C, then node office/server.js): the log will show the line 'Voice: whisper'."
