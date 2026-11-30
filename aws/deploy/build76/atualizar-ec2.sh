#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ ${1:-} == --validar || ${1:-} == --aplicar ]]; then
  MODE=$1
else
  echo 'Use ./atualizar-ec2.sh --validar ou ./atualizar-ec2.sh --aplicar.' >&2
  exit 2
fi
PACKAGE=$(cd -- "$(dirname -- "$0")" && pwd -P)
APP=/opt/alca-rng
SERVICE=alca-rng
LOCAL_URL=http://127.0.0.1:4173
if (( EUID != 0 )); then
  exec sudo -- bash "$PACKAGE/atualizar-ec2.sh" "$MODE"
fi
verify_health(){
  local wanted=$1
  curl -fsS --max-time 5 "$LOCAL_URL/api/health" |
    python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") is True and x.get("build")==sys.argv[1],x; print(x["build"])' "$wanted"
}
exec 9>/run/lock/alca-rng-update.lock
flock -n 9
cd "$PACKAGE"
sha256sum --quiet -c SHA256SUMS
[[ $(systemctl show "$SERVICE" -p WorkingDirectory --value) == "$APP" ]]
systemctl is-active --quiet "$SERVICE"
[[ -f $APP/.env ]]
OLD=$(curl -fsS --max-time 5 "$LOCAL_URL/api/health" | python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") is True and x.get("build") in ("nexus-namek-70","nexus-namek-71","nexus-namek-72","nexus-namek-73","nexus-namek-74","nexus-namek-75"),x; print(x["build"])')
echo "Produção atual: $OLD"
echo "Commit preparado: $(cat COMMIT)"
PID=$(systemctl show "$SERVICE" -p MainPID --value)
[[ $PID -gt 0 ]]
NODE=$(readlink -f "/proc/$PID/exe")
# Match the running service even when the SSH account cannot read its files.
read -r SERVICE_UID SERVICE_GID SERVICE_GROUPS < <(awk '
  /^Uid:/ { uid=$3 }
  /^Gid:/ { gid=$3 }
  /^Groups:/ { for(i=2;i<=NF;i++) groups=groups (i==2?"":",") $i }
  END { print uid, gid, groups }
' "/proc/$PID/status")
[[ $SERVICE_UID =~ ^[0-9]+$ && $SERVICE_GID =~ ^[0-9]+$ ]]
credentials=(--reuid "$SERVICE_UID" --regid "$SERVICE_GID")
if [[ -n $SERVICE_GROUPS ]]; then
  credentials+=(--groups "$SERVICE_GROUPS")
else
  credentials+=(--clear-groups)
fi
[[ $("$NODE" -p "process.versions.node.split('.')[0]") == 24 ]]
STAGE=$(mktemp -d /opt/.alca-rng-76.XXXXXX)
changing=0
stopped=0
backup=
cleanup(){
  local result=$?
  trap - EXIT
  if (( result != 0 )); then
    if (( changing )); then
      bash "$backup/rollback.sh" || echo "Rollback incompleto. Veja $backup." >&2
    elif (( stopped )); then
      systemctl start "$SERVICE" || echo "Confira o serviço $SERVICE." >&2
    fi
  fi
  rm -rf -- "$STAGE"
  exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP
chmod 0755 "$STAGE"
cp -al -- "$APP/public" "$APP/server" "$STAGE/"
cp -a -- tests "$STAGE/"
find "$STAGE/tests" -type d -exec chmod 0755 {} +
find "$STAGE/tests" -type f -exec chmod 0644 {} +
while IFS= read -r relative; do
  [[ $relative =~ ^(public/[a-zA-Z0-9_./-]+|server/[a-zA-Z0-9_./-]+|private/cutscenes/[a-z0-9_-]+\.mp4|private/art/[a-z0-9-]+\.png|package\.json)$ ]]
  [[ $relative != *..* ]]
  [[ $(realpath -m -- "$APP/$(dirname -- "$relative")")/ == "$APP/"* ]]
  install -d -m 0755 -- "$(dirname -- "$STAGE/$relative")"
  if [[ -f $PACKAGE/patch/$relative && ! -L $PACKAGE/patch/$relative ]]; then
    cp --reflink=auto --remove-destination -- "$PACKAGE/patch/$relative" "$STAGE/$relative"
    chmod 0644 "$STAGE/$relative"
  else
    [[ $relative == public/art/* ]]
    rm -f -- "$STAGE/$relative"
  fi
done < files.txt
install -d -m 0755 -- "$STAGE/private"
echo 'Validando a Build 76 com o jogo rodando…'
(
  cd "$STAGE"
  # A separate process per test file releases its memory before the next one.
  for test_file in tests/*.test.mjs; do
    echo "Testando $test_file"
    setpriv "${credentials[@]}" env -i PATH=/usr/local/bin:/usr/bin:/bin LANG=C.UTF-8 NODE_OPTIONS=--max-old-space-size=128 \
      timeout --kill-after=10s 4m "$NODE" --test --test-isolation=none --test-concurrency=1 \
      --test-reporter=tap --test-timeout=90000 "$test_file"
  done
)
if [[ $MODE == --validar ]]; then echo 'Build 76 validada.'; exit 0; fi
DB=$(cd "$APP" && env -i "$NODE" --env-file="$APP/.env" - "$PID" <<'JS'
const {readFileSync,readdirSync,readlinkSync,realpathSync}=require('node:fs');
const proc='/proc/'+process.argv[2];
const inherited=readFileSync(proc+'/environ','utf8').split('\0').find(s=>s.startsWith('ALCA_DB='));
const path=realpathSync((inherited?inherited.slice(8):process.env.ALCA_DB)||'data/alca.sqlite');
const open=readdirSync(proc+'/fd').some(fd=>{
  try{return readlinkSync(proc+'/fd/'+fd)===path;}catch{return false;}
});
if(!open)throw Error('O caminho do SQLite não coincide com o arquivo aberto pelo serviço.');
console.log(path);
JS
)
case "$DB" in "$APP/public/"*|"$APP/server/"*|"$APP/private/"*) exit 1;; esac
[[ $(systemctl show "$SERVICE" -p MainPID --value) == "$PID" ]]
verify_health "$OLD" >/dev/null
install -d -m 0700 /var/backups/alca-rng
backup=$(mktemp -d /var/backups/alca-rng/pre-76.XXXXXX)
cp -- files.txt "$backup/files.txt"
printf '%s\n' "$DB" > "$backup/db-path"
printf '%s\n' "$OLD" > "$backup/versao-anterior"
cat > "$backup/rollback.sh" <<'ROLLBACK'
#!/usr/bin/env bash
set -euo pipefail
umask 077
APP=/opt/alca-rng
BACKUP=$(cd -- "$(dirname -- "$0")" && pwd -P)
[[ -f "$BACKUP/.pronto" ]]
DB=$(cat "$BACKUP/db-path")
SAVED=$(mktemp -d "$BACKUP/estado-substituido.XXXXXX")
systemctl stop alca-rng
while IFS= read -r path; do
  if [[ -e $BACKUP/code/$path || -L $BACKUP/code/$path ]]; then
    cp -a --remove-destination -- "$BACKUP/code/$path" "$APP/$path"
  else
    rm -f -- "$APP/$path"
  fi
done < "$BACKUP/files.txt"
for file in "$DB" "$DB-wal" "$DB-shm" "$DB-journal"; do
  if [[ -e $file ]]; then mv -- "$file" "$SAVED/"; fi
done
cp -a -- "$BACKUP/alca.sqlite" "$DB"
systemctl start alca-rng
curl -fsS --retry 10 --retry-connrefused --max-time 5 http://127.0.0.1:4173/api/health |
  python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") and x.get("build")==sys.argv[1],x; print(x)' "$(cat "$BACKUP/versao-anterior")"
ROLLBACK
chmod 0700 "$backup/rollback.sh"
echo "Backup: $backup"
stopped=1
systemctl stop "$SERVICE"
while IFS= read -r path; do
  if [[ -e $APP/$path || -L $APP/$path ]]; then
    mkdir -p -- "$(dirname -- "$backup/code/$path")"
    cp -a -- "$APP/$path" "$backup/code/$path"
  fi
done < "$backup/files.txt"
python3 - "$DB" "$backup/alca.sqlite" <<'PY'
import sqlite3, sys
from pathlib import Path
with sqlite3.connect(Path(sys.argv[1]).as_uri()+'?mode=ro', uri=True) as source:
    with sqlite3.connect(sys.argv[2]) as target:
        source.backup(target)
        if target.execute('PRAGMA integrity_check').fetchall()!=[('ok',)]:
            raise SystemExit('A verificação do backup SQLite falhou.')
PY
chown --reference="$DB" "$backup/alca.sqlite"
chmod --reference="$DB" "$backup/alca.sqlite"
touch "$backup/.pronto"
changing=1
while IFS= read -r path; do
  dest="$APP/$path"
  if [[ ! -f "$STAGE/$path" ]]; then rm -f -- "$dest"; continue; fi
  if [[ ! -d $(dirname -- "$dest") ]]; then install -d -m 0755 -- "$(dirname -- "$dest")"; fi
  temp=$(mktemp -- "$dest.update.XXXXXX")
  install -m 0644 -- "$STAGE/$path" "$temp"
  mv -fT -- "$temp" "$dest"
done < "$backup/files.txt"
systemctl start "$SERVICE"
curl -fsS --retry 10 --retry-connrefused --max-time 5 "$LOCAL_URL/api/health" |
  python3 -c 'import json,sys; x=json.load(sys.stdin); assert x.get("ok") and x.get("build")=="nexus-namek-76",x; print(x)'
curl -fsS --max-time 5 "$LOCAL_URL/api/discoveries" >/dev/null
for path in art/ap-jotaro-over-heaven.png api/private-art/ap-jotaro-over-heaven art/ap-dio-over-heaven.png api/private-art/ap-dio-over-heaven api/prime-video/prime_zeno _worker.js; do
  test "$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 "$LOCAL_URL/$path")" = 404
done
changing=0
stopped=0
echo "Build 76 ativa. Rollback: sudo bash $backup/rollback.sh"
