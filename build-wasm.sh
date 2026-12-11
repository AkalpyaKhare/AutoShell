#!/usr/bin/env sh
set -eu

if ! command -v emcc >/dev/null 2>&1; then
    echo "Emscripten (emcc) is required. Install and activate the Emscripten SDK, then retry." >&2
    exit 1
fi

emcc main.cpp -std=c++17 -O2 --bind \
    -s MODULARIZE=1 \
    -s EXPORT_ES6=1 \
    -s ENVIRONMENT=web \
    -s ALLOW_MEMORY_GROWTH=1 \
    -s FILESYSTEM=1 \
    -o autoshell.js

echo "Built autoshell.js and autoshell.wasm. Serve this directory over HTTP to use the C++ runtime."
