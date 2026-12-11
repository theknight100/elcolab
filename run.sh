#!/bin/bash
cd "$(dirname "$0")"
pkill -9 -f 'http.server' 2>/dev/null
pkill -9 -f 'save-server' 2>/dev/null
sleep 1

if [ ! -f save-server.py ]; then
  echo "❌ save-server.py مفقود — أرسل لي"
  exit 1
fi

echo "════════════════════════════════════"
echo "  تشغيل save-server.py"
echo "════════════════════════════════════"
python3 save-server.py
