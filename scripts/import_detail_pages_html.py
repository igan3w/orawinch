#!/usr/bin/env python3
"""
Import HTML detail pages from Google Drive ZIP bundles (or extracted folders)
into orawinch/ora_detail_pages/ and sync 1:1 to oratech-manager/public/ora_detail_pages/.

Usage:
  python3 repos/orawinch/scripts/import_detail_pages_html.py <zip_or_dir> [<zip_or_dir> ...]
"""
import datetime
import hashlib
import json
import os
import re
import shutil
import sys
import zipfile

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT_DIR, "ora_detail_pages")
SHARED_ASSETS_DIR = os.path.join(OUT_DIR, "_shared_assets")
MANIFEST_PATH = os.path.join(OUT_DIR, "manifest.json")

MIRROR_DIR = os.path.normpath(os.path.join(ROOT_DIR, "..", "oratech-manager", "public", "ora_detail_pages"))

EMBED_CSS = (
    "<style id=\"ora-embed-reset\">"
    "html,body{margin:0!important;padding:0!important;background:#fff!important;overflow-x:hidden!important;}"
    "img{max-width:100%!important;height:auto!important;}"
    "</style>"
)


def normalize_code(folder_name: str) -> str:
    return re.sub(r"[^A-Za-z0-9._\-]+", "_", folder_name.strip()).strip("_").upper()


def transform_html(raw_html: str) -> str:
    # Rewrite relative assets/ references to ../_shared_assets/
    html = re.sub(r'(["\'\(])assets/', r'\1../_shared_assets/', raw_html)
    # Keep script-src 'none' CSP safe while allowing same-origin relative images
    html = re.sub(
        r"img-src\s+'self'\s+file:\s+data:;",
        "img-src 'self' data: https:;",
        html,
        flags=re.IGNORECASE,
    )
    if 'id="ora-embed-reset"' not in html:
        if "</head>" in html:
            html = html.replace("</head>", EMBED_CSS + "</head>", 1)
        elif "<style>" in html:
            html = html.replace("<style>", EMBED_CSS + "<style>", 1)
        else:
            html = EMBED_CSS + html
    return html


def load_manifest() -> dict:
    if os.path.exists(MANIFEST_PATH):
        try:
            with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict) and isinstance(data.get("items"), dict):
                    return data
        except Exception:
            pass
    return {"version": "", "count": 0, "items": {}}


def save_manifest(manifest: dict) -> None:
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%dT%H:%M:%S+09:00")
    manifest["version"] = now
    manifest["count"] = len(manifest["items"])
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2, sort_keys=True)


def import_from_zip(zip_path: str, manifest: dict) -> int:
    imported = 0
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d")
    with zipfile.ZipFile(zip_path, "r") as z:
        names = z.namelist()
        html_entries = [n for n in names if n.endswith("/상세.html") or n == "상세.html"]
        for html_entry in html_entries:
            parts = [p for p in html_entry.split("/") if p]
            if len(parts) < 2:
                continue
            model_folder = parts[-2]
            prefix = "/".join(parts[:-1]) + "/"
            code = normalize_code(model_folder)
            if not code:
                continue

            # Extract & rewrite HTML
            raw_html = z.read(html_entry).decode("utf-8", errors="ignore")
            out_html = transform_html(raw_html)
            model_out_dir = os.path.join(OUT_DIR, code)
            os.makedirs(model_out_dir, exist_ok=True)
            with open(os.path.join(model_out_dir, "index.html"), "w", encoding="utf-8") as f:
                f.write(out_html)

            # Extract referenced assets into deduplicated _shared_assets/
            asset_prefix = prefix + "assets/"
            asset_count = 0
            for entry in names:
                if entry.startswith(asset_prefix) and not entry.endswith("/"):
                    fname = os.path.basename(entry)
                    if not fname:
                        continue
                    dst = os.path.join(SHARED_ASSETS_DIR, fname)
                    if not os.path.exists(dst):
                        with open(dst, "wb") as af:
                            af.write(z.read(entry))
                    asset_count += 1

            manifest["items"][code] = {
                "path": f"{code}/index.html",
                "rawFolder": model_folder,
                "assets": asset_count,
                "updatedAt": now,
            }
            imported += 1
    return imported


def import_from_dir(dir_path: str, manifest: dict) -> int:
    imported = 0
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d")
    for root, dirs, files in os.walk(dir_path):
        if "상세.html" not in files:
            continue
        model_folder = os.path.basename(root)
        code = normalize_code(model_folder)
        if not code:
            continue
        raw_html = open(os.path.join(root, "상세.html"), "r", encoding="utf-8", errors="ignore").read()
        out_html = transform_html(raw_html)
        model_out_dir = os.path.join(OUT_DIR, code)
        os.makedirs(model_out_dir, exist_ok=True)
        with open(os.path.join(model_out_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(out_html)

        assets_src = os.path.join(root, "assets")
        asset_count = 0
        if os.path.isdir(assets_src):
            for fname in os.listdir(assets_src):
                src_f = os.path.join(assets_src, fname)
                if not os.path.isfile(src_f):
                    continue
                dst_f = os.path.join(SHARED_ASSETS_DIR, fname)
                if not os.path.exists(dst_f):
                    shutil.copy2(src_f, dst_f)
                asset_count += 1

        manifest["items"][code] = {
            "path": f"{code}/index.html",
            "rawFolder": model_folder,
            "assets": asset_count,
            "updatedAt": now,
        }
        imported += 1
    return imported


def sync_to_mirror() -> None:
    if not os.path.isdir(os.path.dirname(MIRROR_DIR)):
        return
    os.makedirs(MIRROR_DIR, exist_ok=True)
    for root, dirs, files in os.walk(OUT_DIR):
        rel = os.path.relpath(root, OUT_DIR)
        dst_root = MIRROR_DIR if rel == "." else os.path.join(MIRROR_DIR, rel)
        os.makedirs(dst_root, exist_ok=True)
        for fn in files:
            src_f = os.path.join(root, fn)
            dst_f = os.path.join(dst_root, fn)
            if not os.path.exists(dst_f) or os.path.getsize(src_f) != os.path.getsize(dst_f):
                shutil.copy2(src_f, dst_f)


def main():
    if len(sys.argv) < 2:
        print("Usage: import_detail_pages_html.py <zip_or_dir> [...]")
        sys.exit(1)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(SHARED_ASSETS_DIR, exist_ok=True)
    manifest = load_manifest()
    total = 0
    for target in sys.argv[1:]:
        if os.path.isfile(target) and target.lower().endswith(".zip"):
            n = import_from_zip(target, manifest)
            print(f"[ZIP] {os.path.basename(target)} -> {n} models imported")
            total += n
        elif os.path.isdir(target):
            n = import_from_dir(target, manifest)
            print(f"[DIR] {target} -> {n} models imported")
            total += n
        else:
            print(f"[SKIP] Not found or unsupported: {target}")
    save_manifest(manifest)
    sync_to_mirror()
    print(f"Done! Imported {total} models in this run. Total in manifest: {manifest['count']}.")


if __name__ == "__main__":
    main()
