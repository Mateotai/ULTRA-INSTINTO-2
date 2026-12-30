#!/usr/bin/env python3
"""Envía un vídeo terminado a la centralita (https://cerebro-centralita.vercel.app).

Uso:
  python3 enviar_centralita.py video.mp4 --titulo "Título" --canal "Historias sin aviso" --fabrica "Fábrica de miedo 1"

La clave de fábrica la añade el proxy del entorno (credencial de red para
cerebro-centralita.vercel.app, cabecera X-Factory-Key) o la variable
CENTRALITA_KEY. No hace falta ningún permiso de Google: la centralita da un
enlace de subida de un solo uso y el vídeo se sube tal cual, sin recomprimir.
"""
import argparse, copy, json, mimetypes, os, sys, time, urllib.error, urllib.request

URL = os.environ.get("CENTRALITA_URL", "https://cerebro-centralita.vercel.app")
CHUNK = 32 * 1024 * 1024  # múltiplo de 256 KiB


def log(m):
    print(m, file=sys.stderr, flush=True)


def offset_actual(link, size):
    req = urllib.request.Request(link, data=b"", method="PUT", headers={"Content-Range": f"bytes */{size}"})
    try:
        urllib.request.urlopen(req, timeout=60)
    except urllib.error.HTTPError as e:
        if e.code == 308:
            r = e.headers.get("Range")
            return int(r.split("-")[1]) + 1 if r else 0
    return 0


ESPERAS = [120, 300, 600, 600]  # segundos entre intentos si Vercel bloquea (27 min en total)


def pedir_enlace(req):
    """Pide el enlace de subida. Si sale el bloqueo temporal de Vercel, espera y reintenta."""
    for espera in ESPERAS + [None]:
        try:
            # copia por intento: urllib modifica la petición al pasar por el proxy
            with urllib.request.urlopen(copy.copy(req), timeout=60) as r:
                return json.loads(r.read())["uploadUrl"]
        except urllib.error.HTTPError as e:
            texto = e.read().decode(errors="replace")
            if "Vercel Security Checkpoint" not in texto:
                sys.exit(f"La centralita rechazó la petición ({e.code}): {texto[:500]}")
            if espera is None:
                sys.exit(f"Vercel sigue bloqueando el envío ({e.code}, Security Checkpoint) tras {len(ESPERAS) + 1} intentos. El vídeo NO se ha enviado: prueba más tarde.")
            log(f"Bloqueo temporal de Vercel ({e.code}). Reintento en {espera // 60} min…")
            time.sleep(espera)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("file")
    p.add_argument("--titulo", required=True)
    p.add_argument("--canal", required=True, help="nombre exacto del canal, p. ej. «Historias sin aviso»")
    p.add_argument("--fabrica", required=True)
    a = p.parse_args()

    size = os.path.getsize(a.file)
    body = json.dumps({"nombre": os.path.basename(a.file), "size": size, "titulo": a.titulo,
                       "canal": a.canal, "fabrica": a.fabrica,
                       "mime": mimetypes.guess_type(a.file)[0] or "video/mp4"}).encode()
    req = urllib.request.Request(f"{URL}/api/nuevo", data=body, method="POST", headers={
        "Content-Type": "application/json",
        "X-Factory-Key": os.environ.get("CENTRALITA_KEY", "proxy-injected")})
    link = pedir_enlace(req)

    log(f"Subiendo {size / 1e6:.1f} MB a la centralita…")
    offset, fallos = 0, 0
    with open(a.file, "rb") as f:
        while True:
            f.seek(offset)
            chunk = f.read(CHUNK)
            req = urllib.request.Request(link, data=chunk, method="PUT", headers={
                "Content-Length": str(len(chunk)),
                "Content-Range": f"bytes {offset}-{offset + len(chunk) - 1}/{size}"})
            try:
                with urllib.request.urlopen(req, timeout=600) as r:
                    res = json.loads(r.read())
                print(json.dumps({"ok": True, "titulo": a.titulo, "canal": a.canal, "drive_id": res.get("id")}, ensure_ascii=False))
                return
            except urllib.error.HTTPError as e:
                if e.code == 308:
                    r = e.headers.get("Range")
                    offset = int(r.split("-")[1]) + 1 if r else 0
                    fallos = 0
                    log(f"  {offset / size:6.1%}")
                    continue
                if e.code < 500 or fallos >= 5:
                    sys.exit(f"Error subiendo ({e.code}): {e.read().decode(errors='replace')}")
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                if fallos >= 5:
                    sys.exit(f"Error de red: {e}")
            fallos += 1
            time.sleep(2 ** fallos)
            offset = offset_actual(link, size)


if __name__ == "__main__":
    main()
