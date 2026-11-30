#!/usr/bin/env bash
set -euo pipefail
umask 077
case ${1:-} in
  --validar|--aplicar) MODE=$1 ;;
  *) echo 'Use --validar ou --aplicar.' >&2; exit 2 ;;
esac
REVISION=${2:-}
[[ $REVISION =~ ^[a-f0-9]{40}$ ]] || { echo 'Informe o commit do instalador.' >&2; exit 2; }

SOURCE=7f790aab21cc22fcde1c110e0877e446e5365da7
REPO=https://raw.githubusercontent.com/swordssmanbalcateia5-sudo/nexus-namek
tools_dir=$REPO/$REVISION/aws/deploy/build76
export RAW=$REPO/$SOURCE/aws
export TEST_REVISION_RAW=$REPO/$REVISION/aws
curl -fsS --max-time 5 http://127.0.0.1:4173/api/health |
  python3 -c 'import json,sys; state=json.load(sys.stdin); print("Produção atual:", state.get("build"),flush=True); sys.exit(0 if state.get("ok") is True and state.get("build") in {"nexus-namek-"+str(n) for n in range(70,76)} else "O patch aceita as Builds 70 a 75.")'
PACKAGE=$(mktemp -d "${TMPDIR:-/tmp}/alca-build76-github.XXXXXX")
trap 'rm -rf -- "$PACKAGE"' EXIT
cd "$PACKAGE"
printf '%s\n' "$SOURCE" > COMMIT
for file in SHA256SUMS files.txt atualizar-ec2.sh; do
  curl -fsS --retry 3 --connect-timeout 10 --max-time 60 "$tools_dir/$file" -o "$file"
done
sha256sum --quiet -c <<'METADATA'
f50a41cbd944f3e59c488a26cc5576bdeec99aeddf818fa2d407e0789e01fce5  SHA256SUMS
d2069f0ad5d414f7bedb47e475eeabdedab2beae3d53ca114feee632c6e1ab4f  files.txt
1e64c9299825e6862c1c0809a83df8eeca4cbaa76f79bdfbec409f55f0c5ab60  atualizar-ec2.sh
METADATA

echo "Baixando o patch da Build 76 ($SOURCE)…"
awk '$2 ~ /^(patch|tests)\// {print $2}' SHA256SUMS |
  xargs -r -P 6 -n 1 bash -e -c '
    output=$1
    source=$RAW
    if [[ $output == tests/build71.test.mjs || $output == tests/rate-limit.test.mjs ]]; then source=$TEST_REVISION_RAW; fi
    mkdir -p -- "$(dirname -- "$output")"
    curl -fSs --retry 3 --retry-connrefused --connect-timeout 10 --max-time 90 \
      "$source/${output#patch/}" -o "$output"
  ' _
sha256sum --quiet -c SHA256SUMS
bash atualizar-ec2.sh "$MODE"
