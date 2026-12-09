#!/usr/bin/env bash
# Rotates the prod MongoDB passwords (vhf-app and vhf-admin) and updates every
# place they are used on the server:
#   - ~/vhf-e-superiori/backend/.env   (MONGODB_URI, used by the backend and mongodump backups)
#   - ~/db.sh                          (mongosh helper, both users)
# then restarts the vhf-backend pm2 process and checks it answers.
#
# MongoDB is self-hosted on the server (127.0.0.1:27017), so there is no web
# console step. New passwords are generated on the server and never printed or
# sent over the network. If anything fails after the passwords changed, the old
# passwords and files are restored.
#
# Usage: backend/scripts/rotate-mongo-password.sh user@host
set -euo pipefail
HOST="${1:?usage: $0 user@host}"

ssh "$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
NODE_BIN=$(ls -d "$HOME"/.nvm/versions/node/*/bin | sort -V | tail -1)
export PATH="$NODE_BIN:$PATH"
ENVF="$HOME/vhf-e-superiori/backend/.env"
DBSH="$HOME/db.sh"
TS=$(date +%Y%m%d-%H%M%S)

OLD_URI=$(sed -nE 's/^MONGODB_URI=//p' "$ENVF" | sed -E 's/^["'\'']//; s/["'\'']$//')
OLD_APP=$(python3 -c 'import sys,urllib.parse as u;print(u.unquote(u.urlsplit(sys.argv[1]).password or ""))' "$OLD_URI")
OLD_ADMIN=$(sed -n '/--admin)/,/;;/s/^ *PASSWORD="\(.*\)"/\1/p' "$DBSH")
[ -n "$OLD_APP" ] && [ -n "$OLD_ADMIN" ] || { echo "could not read current passwords"; exit 1; }

gen() { openssl rand -base64 64 | tr -dc 'A-Za-z0-9' | head -c 32; }
NEW_APP=$(gen); NEW_ADMIN=$(gen)
export OLD_APP OLD_ADMIN NEW_APP NEW_ADMIN

set_pw() { # $1 admin pw to log in with, $2 app pw, $3 admin pw
  A="$2" B="$3" mongosh --quiet --host 127.0.0.1 --port 27017 \
    --authenticationDatabase admin -u vhf-admin -p "$1" --eval '
      db.getSiblingDB("vhf-prod").changeUserPassword("vhf-app", process.env.A);
      db.getSiblingDB("admin").changeUserPassword("vhf-admin", process.env.B);
      print("passwords changed")'
}

restart_backend() {
  pm2 restart vhf-backend --update-env >/dev/null
  for _ in $(seq 1 20); do
    sleep 3
    code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:6961/api/event || true)
    [ "$code" = 200 ] && { echo "backend OK (GET /api/event -> 200)"; return 0; }
  done
  echo "backend did not answer 200 (last: $code)"; return 1
}

echo "1/5 checking current admin login"
mongosh --quiet --host 127.0.0.1 --port 27017 --authenticationDatabase admin \
  -u vhf-admin -p "$OLD_ADMIN" --eval 'db.runCommand({ping:1}).ok' >/dev/null

cp -p "$ENVF" "$ENVF.bak-$TS"; cp -p "$DBSH" "$DBSH.bak-$TS"
chmod 600 "$ENVF.bak-$TS" "$DBSH.bak-$TS"

CHANGED=0
rollback() {
  echo "!! failure, rolling back"
  if [ "$CHANGED" = 1 ]; then set_pw "$NEW_ADMIN" "$OLD_APP" "$OLD_ADMIN" || echo "!! could not restore passwords: log in as vhf-admin with the NEW admin password from $DBSH"; fi
  cp -p "$ENVF.bak-$TS" "$ENVF"; cp -p "$DBSH.bak-$TS" "$DBSH"
  restart_backend || true
}
trap rollback ERR

echo "2/5 changing passwords"
set_pw "$OLD_ADMIN" "$NEW_APP" "$NEW_ADMIN"
CHANGED=1

echo "3/5 updating .env and db.sh"
python3 - "$ENVF" "$DBSH" <<'PY'
import os, re, sys, urllib.parse as u
envf, dbsh = sys.argv[1], sys.argv[2]
old_app, new_app = os.environ["OLD_APP"], os.environ["NEW_APP"]
old_admin, new_admin = os.environ["OLD_ADMIN"], os.environ["NEW_ADMIN"]

lines = open(envf).read().split("\n")
for i, l in enumerate(lines):
    m = re.match(r'^MONGODB_URI=(["\']?)(.*?)\1\s*$', l)
    if m:
        p = u.urlsplit(m.group(2))
        netloc = f"{p.username}:{u.quote(new_app, safe='')}@{p.hostname}" + (f":{p.port}" if p.port else "")
        lines[i] = f"MONGODB_URI={m.group(1)}{u.urlunsplit(p._replace(netloc=netloc))}{m.group(1)}"
open(envf, "w").write("\n".join(lines))

s = open(dbsh).read()
assert s.count(f'PASSWORD="{old_app}"') == 1 and s.count(f'PASSWORD="{old_admin}"') == 1
s = s.replace(f'PASSWORD="{old_app}"', f'PASSWORD="{new_app}"').replace(f'PASSWORD="{old_admin}"', f'PASSWORD="{new_admin}"')
open(dbsh, "w").write(s)
PY
chmod 600 "$ENVF"; chmod 700 "$DBSH"

echo "4/5 verifying new credentials"
NEW_URI=$(sed -nE 's/^MONGODB_URI=//p' "$ENVF" | sed -E 's/^["'\'']//; s/["'\'']$//')
mongosh --quiet "$NEW_URI" --eval 'db.runCommand({ping:1}).ok' | grep -q 1
mongosh --quiet --host 127.0.0.1 --port 27017 --authenticationDatabase admin \
  -u vhf-admin -p "$NEW_ADMIN" --eval 'db.runCommand({ping:1}).ok' | grep -q 1

echo "5/5 restarting vhf-backend"
restart_backend
trap - ERR

rm -f "$ENVF.bak-$TS" "$DBSH.bak-$TS"   # they only hold the now-dead passwords
echo "done: both passwords rotated, .env (600) and db.sh (700) updated"
REMOTE
