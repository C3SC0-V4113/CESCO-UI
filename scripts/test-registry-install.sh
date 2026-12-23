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
  if grep -rlE "IconPlaceholder|icon-placeholder" components; then
    echo "IconPlaceholder was not replaced for $ICON" >&2
    exit 1
  fi
  if [ -f components/label-picker/index.tsx ]; then
    # The item ships its palette as cssVars: both themes must land in the target stylesheet.
    CSS="$(find app src -maxdepth 2 -name globals.css 2>/dev/null | head -n 1)"
    node -e '
      const fs = require("fs");
      const css = fs.readFileSync(process.argv[1], "utf8");
      const tokens = ["blue", "green", "orange", "purple", "red", "teal", "yellow", "pink", "indigo", "gray"];
      const block = (selector) => {
        const start = css.indexOf(selector + " {");
        if (start === -1) throw new Error("Missing " + selector + " block in " + process.argv[1]);
        return css.slice(start, css.indexOf("}", start));
      };
      for (const [theme, selector] of [["light", ":root"], ["dark", ".dark"]]) {
        const body = block(selector);
        for (const token of tokens) {
          for (const name of ["--label-" + token, "--label-" + token + "-foreground"]) {
            if (!body.includes(name + ":")) throw new Error(name + " missing in the " + theme + " theme");
          }
        }
      }
    ' "$CSS"
  fi
  npx tsc --noEmit
  echo "::endgroup::"
done
