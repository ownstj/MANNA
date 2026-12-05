#!/usr/bin/env bash
# Ubuntu deployment for the existing manna-v2 systemd service.
set -euo pipefail
sudo apt-get install -y imagemagick poppler-utils
sudo -v
keyfile=/etc/manna-v2-gemini.env
if ! sudo test -s "$keyfile"; then
  read -rsp "Google AI Studio Gemini API key: " manna_key
  printf '\n'
  [[ "$manna_key" =~ ^[A-Za-z0-9_.-]+$ ]] || { echo "키 형식을 확인해 주세요."; exit 1; }
  printf 'GEMINI_API_KEY=%s\n' "$manna_key" | sudo sh -c 'umask 077; cat > "$1"' sh "$keyfile"
  unset manna_key
fi
sudo mkdir -p /etc/systemd/system/manna-v2.service.d
printf '[Service]\nEnvironmentFile=%s\n' "$keyfile" | sudo tee /etc/systemd/system/manna-v2.service.d/gemini.conf >/dev/null
sudo systemctl daemon-reload
sudo systemctl restart manna-v2
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:3100/api/foods |
  python3 -c 'import json,sys; sys.exit(0 if json.load(sys.stdin).get("visionModel") == "gemini-3.8-flash" else 1)'
echo "서버가 Gemini 3.8 Flash 설정을 읽었어요. 메뉴판 한 장으로 인식을 확인해 주세요."
