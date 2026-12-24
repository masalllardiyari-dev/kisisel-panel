#!/bin/bash
# Paneli sahte yapay zekâ ve boş veritabanıyla açar, telefon ekranlarını dener.
# Gerekenler: npm install, python playwright, google-chrome. Görüntüler: /tmp/panel-test
cd "$(dirname "$0")/.." || exit 1
rm -rf /tmp/panel-test && mkdir -p /tmp/panel-test
python3 - <<'P'
import json
c=json.loads(''.join(l for l in open('wrangler.jsonc') if not l.strip().startswith('//')))
c['main']='test/sahte-ai.js'; del c['ai']
json.dump(c,open('wrangler.test.json','w'))
P
setsid npx wrangler dev -c wrangler.test.json --port 8799 --persist-to "$(mktemp -d)" >/tmp/panel-test/sunucu.log 2>&1 &
P=$!
trap 'pkill -P $P 2>/dev/null; pkill -f "wrangler.test.json"; rm -f wrangler.test.json' EXIT
for i in $(seq 40); do curl -s -m 2 localhost:8799/api/state >/dev/null && break; sleep 1; done
timeout 200 python3 test/${1:-mobil}.py
