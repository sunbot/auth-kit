#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
legacy=12.19.0
current=$(node -p "require('./package.json').devDependencies.firebase")
version=$(node -p "require('./package.json').version")
install=(npm install --strict-peer-deps --prefer-offline --ignore-scripts --no-audit --no-fund)

# test:compat runs the locked SDK first. Exercise 12 without changing the checkout.
echo "Testing kit source with Firebase $legacy"
mkdir "$tmp/source"
cp -R src test examples package*.json tsconfig*.json "$tmp/source/"
(
  cd "$tmp/source"
  npm pkg set "devDependencies.firebase=$legacy"
  "${install[@]}"
  npm run typecheck
  npm test
)

# Pack once. Each consumer must work from the actual archive, outside the source tree.
npm pack --silent --pack-destination "$tmp"
archive="$tmp/sunbot-auth-kit-$version.tgz"
deps=()
for name in react react-dom @types/react @types/react-dom typescript jsdom; do
  pinned=$(node -p "require('./package-lock.json').packages['node_modules/$name'].version")
  deps+=("$name@$pinned")
done
for sdk in core "$legacy" "$current"; do
  (
    echo "Testing packed consumer $sdk"
    mkdir "$tmp/$sdk"
    cd "$tmp/$sdk"
    printf '{"private":true,"type":"module"}\n' > package.json
    mode=core
    if [[ "$sdk" != core ]]; then
      mode=firebase
      deps+=("firebase@$sdk")
    fi
    "${install[@]}" "$archive" "${deps[@]}"
    if [[ "$mode" == firebase ]]; then
      cp node_modules/@sunbot/auth-kit/examples/Playhouse.tsx .
    fi
    cp "$root/smoke/$mode.tsx" app.tsx
    cp "$root/smoke/render.mjs" .
    node_modules/.bin/tsc --strict --target es2022 --module nodenext --jsx react-jsx *.tsx
    node render.mjs "$sdk" "$version"
  )
done
