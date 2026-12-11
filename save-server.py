#!/usr/bin/env python3
import http.server, socketserver, json, os
from pathlib import Path

PORT = 8000
ALLOWED = {'devices.json', 'safety.json', 'quizzes.json', 'settings.json'}

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"  [{self.log_date_time_string()}] {fmt % args}")

    def do_GET(self):
        if self.path == '/api/health':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(b'{"ok":true,"server":"save-server-v2"}')
            return
        return super().do_GET()

    def do_POST(self):
        if not self.path.startswith('/api/save/'):
            self.send_error(404, 'not found'); return
        name = self.path.replace('/api/save/', '').split('?')[0]
        if name not in ALLOWED:
            self.send_error(403, 'forbidden'); return
        try:
            n = int(self.headers.get('Content-Length', 0))
            raw = self.rfile.read(n).decode('utf-8')
            data = json.loads(raw)
            path = Path('data') / name
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
            size = os.path.getsize(path)
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(b'{"ok":true}')
            print(f'  ✅ SAVED: {path} ({size//1024} KB)')
        except Exception as e:
            print(f'  ❌ ERROR: {e}')
            self.send_error(500, str(e))

    def end_headers(self):
        if self.path.endswith(('.html', '.js', '.css', '.json')) or self.path.startswith('/api/'):
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()

Handler.extensions_map['.json'] = 'application/json'

print('=' * 60)
print('  🚀 SAVE-SERVER v2')
print('=' * 60)
print(f'  🌐 http://localhost:{PORT}')
print(f'  🔍 http://localhost:{PORT}/api/health')
print(f'  💾 POST /api/save/<file> → يحفظ في data/')
print('=' * 60)
print()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('', PORT), Handler) as httpd:
    httpd.serve_forever()
