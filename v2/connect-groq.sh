#!/usr/bin/env bash
set -euo pipefail
read -rsp "Groq API key (입력 내용은 표시되지 않아요): " manna_key
printf '\n'
[[ "$manna_key" =~ ^gsk_[A-Za-z0-9_-]+$ ]] || { echo "Groq 키 형식을 확인해 주세요."; exit 1; }
# Check model access before touching the running service. Pass the key via stdin.
printf 'Authorization: Bearer %s\n' "$manna_key" | curl -fsS --max-time 20 --header @- \
  https://api.groq.com/openai/v1/models/qwen/qwen3.8-27b >/dev/null
sudo install -d -m 0755 /etc/systemd/system/manna-v2.service.d
printf 'GROQ_API_KEY=%s\n' "$manna_key" | sudo sh -eu -c '
  umask 077
  tmp=$(mktemp /etc/manna-groq.XXXXXX)
  trap '\''rm -f "$tmp"'\'' EXIT
  cat >"$tmp"
  mv "$tmp" /etc/manna-v2-groq.env
'
unset manna_key
printf '[Service]\nEnvironmentFile=/etc/manna-v2-groq.env\n' | sudo tee /etc/systemd/system/manna-v2.service.d/groq.conf >/dev/null
sudo systemctl daemon-reload
sudo systemctl restart manna-v2
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:3100/api/foods |
  python3 -c 'import json,sys; d=json.load(sys.stdin); print("이미지 모델:",d.get("visionModel"),"맛 분석 모델:",d.get("tasteModel"),"카드뉴스 모델:",d.get("textModel")); sys.exit(any(d.get(k)!="qwen/qwen3.8-27b" for k in ("visionModel","tasteModel")))'
