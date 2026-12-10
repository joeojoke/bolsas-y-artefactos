"""Descarga el catálogo de la tienda WordPress/WooCommerce y lo guarda en data/catalogo.json.

Uso:  python scripts/actualizar_catalogo.py [URL_DE_LA_TIENDA]
Por defecto usa https://www.bolsasyartefactos.com

Solo lee información pública (la misma que ve cualquier visitante).
"""
import html
import json
import re
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

TIENDA = ([a for a in sys.argv[1:] if not a.startswith("--")] or [None])[0] or "https://www.bolsasyartefactos.com"
TIENDA = TIENDA.rstrip("/")
API = TIENDA + "/wp-json/wc/store"
SALIDA = Path(__file__).resolve().parent.parent / "data" / "catalogo.json"
HEADERS = {"User-Agent": "catalogo-bya/1.0", "Accept": "application/json"}


def get(url, intentos=4):
    for i in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=40) as r:
                return json.loads(r.read().decode("utf-8")), r.headers
        except Exception:
            if i == intentos - 1:
                raise
            time.sleep(2 * (i + 1))


def texto(h):
    h = re.sub(r"<br\s*/?>|</p>|</li>", "\n", h or "", flags=re.I)
    h = re.sub(r"<[^>]+>", "", h)
    h = html.unescape(h).replace("\xa0", " ")
    lineas = [re.sub(r"[ \t]+", " ", l).strip() for l in h.split("\n")]
    return "\n".join(l for l in lineas if l)


def ruta(url):
    """Guarda solo la ruta de la imagen (/wp-content/...), para poder cambiar de dominio después."""
    return re.sub(r"^https?://[^/]+", "", url or "")


def imagenes(x):
    """WooCommerce a veces manda la lista de imágenes como objeto en vez de lista."""
    if isinstance(x, dict):
        return list(x.values())
    return x or []


def productos():
    todos, pagina = [], 1
    while True:
        datos, hdr = get(f"{API}/products?per_page=100&page={pagina}")
        todos += datos
        if pagina >= int(hdr.get("X-WP-TotalPages", "1")):
            return todos
        pagina += 1


def variante(vid):
    v, _ = get(f"{API}/products/{vid}")
    return vid, v


def main():
    cache = Path(tempfile.gettempdir()) / "bya_catalogo_crudo.json"
    if "--cache" in sys.argv and cache.exists():
        lista, cats, variantes = json.loads(cache.read_text(encoding="utf-8"))
        variantes = {int(k): v for k, v in variantes.items()}
    else:
        print("Descargando productos de", TIENDA)
        lista = productos()
        cats, _ = get(f"{API}/products/categories?per_page=100")
        ids_var = [v["id"] for p in lista for v in p.get("variations", [])]
        print(f"{len(lista)} productos, {len(ids_var)} variantes. Descargando precios de variantes...")
        with ThreadPoolExecutor(max_workers=6) as ex:
            variantes = dict(ex.map(variante, ids_var))
        cache.write_text(json.dumps([lista, cats, variantes]), encoding="utf-8")

    salida = []
    for p in lista:
        opciones = [
            {
                "clave": "attribute_" + a["taxonomy"] if a.get("taxonomy") else "attribute_" + re.sub(r"[^a-z0-9]+", "-", a["name"].lower()).strip("-"),
                "nombre": a["name"],
                "valores": [{"slug": t["slug"], "nombre": html.unescape(t["name"])} for t in a.get("terms", [])],
            }
            for a in p.get("attributes", [])
            if a.get("has_variations")
        ]
        nombre_a_clave = {a["name"]: o["clave"] for a, o in zip([a for a in p["attributes"] if a.get("has_variations")], opciones)}
        vars_ = []
        for v in p.get("variations", []):
            d = variantes.get(v["id"])
            if not d:
                continue
            vars_.append({
                "id": v["id"],
                "attrs": {nombre_a_clave.get(a["name"], a["name"]): a["value"] for a in v["attributes"]},
                "precio": int(d["prices"]["price"] or 0),
                "stock": bool(d.get("is_in_stock")),
                "img": ruta(imagenes(d.get("images"))[0]["thumbnail"]) if imagenes(d.get("images")) else "",
            })
        imgs = imagenes(p.get("images"))
        img = imgs[0] if imgs else {}
        salida.append({
            "id": p["id"],
            "nombre": html.unescape(p["name"]).strip(),
            "slug": p["permalink"].rstrip("/").split("/")[-1],
            "url": ruta(p["permalink"]),
            "sku": p.get("sku", ""),
            "tipo": p["type"],
            "img": ruta(img.get("src", "")),
            "thumb": ruta(img.get("thumbnail", "")),
            "galeria": [ruta(i["src"]) for i in imgs[1:6]],
            "resumen": texto(p.get("short_description")),
            "descripcion": texto(p.get("description")),
            "categorias": [c["id"] for c in p.get("categories", [])],
            "etiquetas": [html.unescape(t["name"]) for t in p.get("tags", [])],
            "precio": int(p["prices"]["price"] or 0),
            "precioMin": int((p["prices"].get("price_range") or {}).get("min_amount") or p["prices"]["price"] or 0),
            "precioMax": int((p["prices"].get("price_range") or {}).get("max_amount") or p["prices"]["price"] or 0),
            "stock": bool(p.get("is_in_stock")),
            "comprable": bool(p.get("is_purchasable")),
            "opciones": opciones,
            "variantes": vars_,
        })

    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps({
        "generado": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "tienda": TIENDA,
        "categorias": [{"id": c["id"], "nombre": html.unescape(c["name"]), "padre": c["parent"], "cantidad": c["count"], "slug": c["slug"]} for c in cats],
        "productos": salida,
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Listo:", SALIDA, f"({SALIDA.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
