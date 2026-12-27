#!/bin/sh
# Installs the built registry into a fresh shadcn app for one base, once per
# icon library, and type-checks the code the user would actually receive.
#
#   sh scripts/test-registry-install.sh <base|radix|aria>
#
# Needs network access to ui.shadcn.com and the npm registry.
set -eu

BASE="${1:?usage: test-registry-install.sh <base|radix|aria>}"
ICONS="${ICONS:-lucide tabler hugeicons phosphor remixicon}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SHADCN="$ROOT/node_modules/.bin/shadcn"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

if [ ! -d "$ROOT/public/r/$BASE-nova" ]; then
  (cd "$ROOT" && npm run registry:build)
fi
ITEMS="$(node -e 'console.log(require(process.argv[1]).items.map((i) => i.name).join(" "))' "$ROOT/registry.json")"

cd "$WORK"
"$SHADCN" init --template next --base "$BASE" --preset nova --name app --yes --no-monorepo
cd app

for ICON in $ICONS; do
  echo "::group::$BASE + $ICON"
  case "$ICON" in
    lucide) PACKAGES="lucide-react" ;;
    tabler) PACKAGES="@tabler/icons-react" ;;
    hugeicons) PACKAGES="@hugeicons/react @hugeicons/core-free-icons" ;;
    phosphor) PACKAGES="@phosphor-icons/react" ;;
    remixicon) PACKAGES="@remixicon/react" ;;
    *) echo "Unknown icon library: $ICON" >&2; exit 1 ;;
  esac
  # shellcheck disable=SC2086
  npm install --no-audit --no-fund $PACKAGES
  node -e '
    const fs = require("fs");
    const config = JSON.parse(fs.readFileSync("components.json", "utf8"));
    config.iconLibrary = process.argv[1];
    // Items such as money-field depend on `@cesco/number-field`; resolve the
    // namespace to the locally built registry instead of the published one.
    config.registries = { "@cesco": process.argv[2] + "/{name}.json" };
    fs.writeFileSync("components.json", JSON.stringify(config, null, 2));
  ' "$ICON" "$ROOT/public/r/$BASE-nova"

  FILES=""
  for ITEM in $ITEMS; do
    FILES="$FILES $ROOT/public/r/$BASE-nova/$ITEM.json"
  done
  # shellcheck disable=SC2086
  "$SHADCN" add $FILES --yes --overwrite

  if [ ! -f hooks/use-hydrated.ts ]; then
    echo "use-hydrated was not installed at hooks/use-hydrated.ts for $ICON" >&2
    exit 1
  fi
  if ! grep -q "cesco-marquee-x" app/globals.css || ! grep -q "cesco-marquee-y" app/globals.css; then
    echo "The marquee CSS was not installed in app/globals.css for $ICON" >&2
    exit 1
  fi
  if ! grep -q "animate-\[cesco-marquee-x_40s_linear_infinite\]" components/marquee.tsx; then
    echo "The marquee classes were not installed in components/marquee.tsx for $ICON" >&2
    exit 1
  fi
  if grep -rlE "IconPlaceholder|icon-placeholder" components; then
    echo "IconPlaceholder was not replaced for $ICON" >&2
    exit 1
  fi
  npx tsc --noEmit
  echo "::endgroup::"
done

# A standalone marquee with a hooks alias that is not the default: the hook it depends on must be
# installed in that folder, and the component must import it through the alias. Items installed
# earlier that ship their own copy of the hook (date-range-picker) are removed, or they would keep
# importing the default hooks folder this step empties.
echo "::group::$BASE + hooks alias"
node -e '
  const fs = require("fs");
  const config = JSON.parse(fs.readFileSync("components.json", "utf8"));
  config.aliases.hooks = "@/shared/hooks";
  fs.writeFileSync("components.json", JSON.stringify(config, null, 2));
'
rm -rf components/date-range-picker
rm -f components/marquee.tsx hooks/use-media-query.ts
"$SHADCN" add "$ROOT/public/r/$BASE-nova/marquee.json" --yes --overwrite
HOOK="$(find . -path ./node_modules -prune -o -path '*/shared/hooks/use-media-query.ts' -print | head -n 1)"
if [ -z "$HOOK" ]; then
  echo "use-media-query was not installed in the shared/hooks alias folder" >&2
  exit 1
fi
if [ -f hooks/use-media-query.ts ]; then
  echo "use-media-query was installed in the default hooks folder instead of the alias" >&2
  exit 1
fi
if ! grep -q "@/shared/hooks/use-media-query" components/marquee.tsx; then
  echo "marquee does not import the hook through the hooks alias" >&2
  exit 1
fi
npx tsc --noEmit
echo "::endgroup::"
