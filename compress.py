"""WCompress: peluncur lokal. Menyajikan web/ (aplikasi yang sama persis dengan versi online).

Jalankan:  python3 compress.py
Hanya library standar Python; semua proses terjadi di browser, file tidak dikirim ke mana pun.
"""
import functools
import http.server
import pathlib
import threading
import webbrowser

WEB = pathlib.Path(__file__).parent / "web"
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(WEB))
handler.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                          ".webmanifest": "application/manifest+json", ".wasm": "application/wasm"}

if __name__ == "__main__":
    # port 0 = OS memilihkan port kosong; bind ke 127.0.0.1 saja (tidak terbuka ke jaringan)
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as srv:
        url = f"http://127.0.0.1:{srv.server_address[1]}"
        threading.Timer(0.5, webbrowser.open, args=(url,)).start()
        print(f"Buka {url}  (tekan Ctrl+C untuk berhenti)")
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass
