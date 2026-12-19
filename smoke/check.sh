#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
root=$PWD
tmp=$(mktemp -d)
echo "Temporary consumers in $tmp"
for mode in core firebase; do
  (
    mkdir "$tmp/$mode"
    cd "$tmp/$mode"
    printf '{"private":true,"type":"module"}\n' > package.json
    deps=()
    if [ "$mode" = firebase ]; then
      deps+=(firebase@12)
      cp "$root/examples/Playhouse.tsx" .
    fi
    npm install --prefer-offline --ignore-scripts --no-audit --no-fund "$root/sunbot-auth-kit-0.2.0.tgz" react@19 react-dom@19 @types/react@19 @types/react-dom@19 typescript@5 jsdom@27 "${deps[@]}"
    cp "$root/smoke/$mode.tsx" app.tsx
    node_modules/.bin/tsc --strict --target es2022 --module nodenext --jsx react-jsx *.tsx
    cp "$root/smoke/render.mjs" .
    node render.mjs "$mode"
  )
done
