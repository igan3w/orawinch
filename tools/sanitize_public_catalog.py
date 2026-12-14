#!/usr/bin/env python3
"""Remove commercial values from the public catalog and its embedded seed.

Run after each catalog export: python3 tools/sanitize_public_catalog.py --apply .
Before publishing: python3 tools/sanitize_public_catalog.py --check .
Do not export or distribute a diff against an unsanitized baseline.
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from decimal import Decimal, InvalidOperation
import json
import os
from pathlib import Path
import re
import stat
import sys
from tempfile import NamedTemporaryFile


FILES = ("ora_catalog_full.json", "index.html", "orawinch-pdp-data.js")
RANK = "catalogTieOrder"
PRICE_KEYS = {
    "price", "pricing", "unitprice", "listprice", "regularprice", "saleprice",
    "salesprice", "sellingprice", "retailprice", "consumerprice", "customerprice",
    "baseprice", "displayprice", "marketprice", "purchaseprice", "normalprice",
    "supplyprice", "costprice", "wholesaleprice", "originalprice", "originprice",
    "discountprice", "discountedprice", "promotionalprice", "finalprice",
    "optionprice", "optionpricedelta", "priceadjustment", "priceamount", "pricekrw",
    "optionamount", "optioncharge", "optioncost", "addprice", "addonprice",
    "additionalprice", "extraprice", "surcharge", "unitcost", "totalprice", "msrp",
    "판매가", "공급가", "소비자가", "정가", "옵션가", "추가금", "단가",
}
RAW_METRICS = {
    "salesamount", "salescount", "salesvolume", "salesunits", "salesqty",
    "salesquantity", "operatingrevenue", "netrevenue", "grossrevenue",
}
CURRENCY = re.compile(r"(?:[₩￦]\s*\d|(?<![\d.])\d[\d,]*(?:\.\d+)?\s*(?:원(?![가-힣])|[만억천백]\s*원|KRW\b))", re.I)
NUMBER = re.compile(r"[-+]?\d[\d_]*(?:\.\d[\d_]*)?(?:e[-+]?\d+)?\Z", re.I)
JS_KEY_TOKEN = r"""(?:[A-Za-z_$][\w$]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")"""
JS_KEY = re.compile(r"^\s*(" + JS_KEY_TOKEN + r")\s*:")
JS_PRICE_LITERAL = re.compile(r"(?<![\w$])(" + JS_KEY_TOKEN + r")\s*:\s*([-+]?\d[\d_]*(?:\.\d[\d_]*)?(?:e[-+]?\d+)?)", re.I)
JS_PRICE_MEMBER = re.compile(r"\b(?:it|rec|o|option|prod|product)\.([A-Za-z_$][\w$]*)\b")
ERP_TOKEN = re.compile(r"\berpSales[\w$]*\b", re.I)
ASSET = re.compile(r"""(?:ASSET_BASE\s*\+\s*)?(['"])(?:\\.|(?!\1).)*?\.(?:png|jpe?g|webp|gif|svg|avif|bmp)(?:[?#](?:\\.|(?!\1).)*)?\1\Z""", re.I)


class UnsafeCatalog(ValueError):
    pass


def compact(key):
    return re.sub(r"[^\w]", "", str(key).lower()).replace("_", "")


def restricted(key):
    s = compact(key)
    return s in PRICE_KEYS or s in RAW_METRICS or (
        s.startswith("erpsales") and not s.endswith(("rank", "order", "priority"))
    )


def decimal(value, default=0):
    try:
        n = Decimal(str(value))
        return n if n.is_finite() else Decimal(default)
    except (InvalidOperation, ValueError):
        return Decimal(default)


def ordered_fields(row):
    return (
        decimal(row.get("priorityGroup") or (1 if row.get("featured") else 4)),
        decimal(row.get("sortOrder") or 9999),
    )


def scrub(data, stats):
    if isinstance(data, dict):
        result = {}
        for key, value in data.items():
            if restricted(key):
                stats["private JSON fields removed"] += 1
            else:
                result[key] = scrub(value, stats)
        return result
    if isinstance(data, list):
        return [scrub(value, stats) for value in data]
    if isinstance(data, str) and CURRENCY.search(data):
        raise UnsafeCatalog("Unexpected currency literal in a catalog text field; review and remove it before publication.")
    return data


def sanitize_catalog(data, stats):
    if not isinstance(data, list) or not data or any(not isinstance(row, dict) for row in data):
        raise UnsafeCatalog("Expected a nonempty public catalog array of product objects.")
    if any(not row.get("id") or not row.get("code") for row in data):
        raise UnsafeCatalog("Expected a product identifier and model code on each public catalog record.")
    # Encode only relative position inside an existing (priority group, sort order) tie.
    # Zero/non-ERP rows never get a sales-volume or sales-amount field.
    groups = defaultdict(list)
    for position, row in enumerate(data):
        groups[ordered_fields(row)].append((position, row))
    ranks = {}
    recalculated = set()
    for items in groups.values():
        if not any("erpSales1yCount" in row for _, row in items):
            continue
        recalculated.update(position for position, _ in items)
        counts = {decimal(row.get("erpSales1yCount")) for _, row in items}
        if len(counts) > 1:
            ordinal = {count: rank for rank, count in enumerate(sorted(counts, reverse=True), 1)}
            ranks.update((position, ordinal[decimal(row.get("erpSales1yCount"))]) for position, row in items)
    result = []
    for i, row in enumerate(data):
        cleaned = scrub(row, stats)
        if i in recalculated:
            cleaned.pop(RANK, None)
        if i in ranks:
            cleaned[RANK] = ranks[i]
        result.append(cleaned)
    if ranks:
        stats["opaque tie ranks carried over"] += len(ranks)
    return result


def tokens(src, start, end):
    """Yield structure characters not inside quoted literals or comments."""
    i = start
    while i < end:
        c = src[i]
        if c in ("'", '"', "`"):
            quote = c
            i += 1
            while i < end and src[i] != quote:
                i += 2 if src[i] == "\\" else 1
            if i >= end:
                raise UnsafeCatalog("Unclosed string in the public JavaScript seed.")
        elif src.startswith("//", i):
            next_line = src.find("\n", i, end)
            i = end if next_line < 0 else next_line
            continue
        elif src.startswith("/*", i):
            close = src.find("*/", i + 2, end)
            if close < 0:
                raise UnsafeCatalog("Unclosed comment in public JavaScript.")
            i = close + 2
            continue
        elif c in "()[]{},":
            yield i, c
        i += 1


PAIR = {"(": ")", "[": "]", "{": "}"}


def closing(src, opening, limit=None):
    stack = []
    for at, c in tokens(src, opening, len(src) if limit is None else limit):
        if c in PAIR:
            stack.append(PAIR[c])
        elif c in PAIR.values():
            if not stack or stack.pop() != c:
                raise UnsafeCatalog("Mismatched delimiters in public JavaScript.")
            if not stack:
                return at
    raise UnsafeCatalog("Unclosed collection or function in public JavaScript.")


def elements(src, start, end):
    stack = []
    left = start
    result = []
    for at, c in tokens(src, start, end):
        if c in PAIR:
            stack.append(PAIR[c])
        elif c in PAIR.values():
            if not stack or stack.pop() != c:
                raise UnsafeCatalog("Mismatched delimiters in a public catalog entry.")
        elif c == "," and not stack:
            result.append((left, at))
            left = at + 1
    if src[left:end].strip():
        result.append((left, end))
    return result


def find_literal(src, name):
    matches = list(re.finditer(r"\bconst\s+" + re.escape(name) + r"\s*=\s*(\[)", src))
    if len(matches) != 1:
        raise UnsafeCatalog("Expected exactly one public initializer: " + name)
    lo = matches[0].start(1)
    return lo, closing(src, lo)


def replace_spans(src, spans):
    for lo, hi, value in sorted(spans, reverse=True):
        src = src[:lo] + value + src[hi:]
    return src


def remove_seed_prices(src, stats):
    start, end = find_literal(src, "SPLIT_SERIES_GROUPS")
    spots = []
    models = 0
    for group_lo, group_hi in elements(src, start + 1, end):
        group = src[group_lo:group_hi]
        hits = list(re.finditer(r"\bmodels\s*:\s*(\[)", group))
        if len(hits) != 1:
            raise UnsafeCatalog("A public catalog seed group does not have one models array.")
        opening = group_lo + hits[0].start(1)
        for lo, hi in elements(src, opening + 1, closing(src, opening, group_hi)):
            models += 1
            trimmed = re.match(r"\s*\[", src[lo:hi])
            if not trimmed:
                raise UnsafeCatalog("Expected a public model tuple.")
            row_open = lo + trimmed.end() - 1
            row_end = closing(src, row_open, hi)
            fields = elements(src, row_open + 1, row_end)
            if len(fields) not in (4, 5, 6):
                raise UnsafeCatalog("Unexpected shape in a public model tuple.")
            if len(fields) < 5:
                continue
            a, b = fields[4]
            value = src[a:b].strip()
            if len(fields) == 5 and (ASSET.fullmatch(value) or value == "ORA_NO_IMG_SVG"):
                continue  # The new fifth slot is the existing model image, not a price.
            # Structurally discard the old fifth column, but only when schema is clear.
            if len(fields) == 6:
                ia, ib = fields[5]
                if not (ASSET.fullmatch(src[ia:ib].strip()) or src[ia:ib].strip() == "ORA_NO_IMG_SVG"):
                    raise UnsafeCatalog("Expected an image after the retired price column in the model tuple.")
            elif not NUMBER.fullmatch(value.strip("'\"")) and value not in {"null", "undefined"}:
                raise UnsafeCatalog("Unable to identify the trailing public model field safely.")
            spots.append((a - 1, b, ""))
            stats["inline model price columns removed"] += 1
    if not models:
        raise UnsafeCatalog("The embedded product catalog unexpectedly contains no models.")
    return replace_spans(src, spots)


def remove_addon_prices(src, stats):
    start, end = find_literal(src, "PDP_ADDON_CATALOG")
    spots = []
    for lo, hi in elements(src, start + 1, end):
        opening = re.match(r"\s*\{", src[lo:hi])
        if not opening:
            raise UnsafeCatalog("Expected an object in the public option catalog.")
        obj_lo = lo + opening.end() - 1
        obj_hi = closing(src, obj_lo, hi)
        survivors = []
        for a, b in elements(src, obj_lo + 1, obj_hi):
            field = src[a:b]
            key = JS_KEY.match(field)
            if key is None:
                raise UnsafeCatalog("Unexpected field in the public option catalog.")
            if restricted(key.group(1).strip("'\"")):
                stats["inline option price fields removed"] += 1
            else:
                survivors.append(field)
        spots.append((obj_lo + 1, obj_hi, ",".join(survivors).rstrip() + " "))
    return replace_spans(src, spots)


def validate_public_bundle(src):
    if ERP_TOKEN.search(src):
        raise UnsafeCatalog("A raw ERP sales metric is still referenced by a public JavaScript asset.")
    if any(restricted(key) for key in JS_PRICE_MEMBER.findall(src)):
        raise UnsafeCatalog("A public product/option still reads a price field.")
    for key, number in JS_PRICE_LITERAL.findall(src):
        if restricted(key.strip("'\"")) and decimal(number.replace("_", "")) != 0:
            raise UnsafeCatalog("A nonzero public product/option price property remains.")


def bump(ver):
    return ver if ver.endswith("-public1") else ver + "-public1"


def sanitize_index(src, stats):
    src = remove_seed_prices(src, stats)
    src = remove_addon_prices(src, stats)
    src = re.sub(r"(?m)^\s*price:\s*m\[4\]\s*\|\|\s*0,\s*\n", "", src)
    src = re.sub(r"(safeHttpsImg\(m\[)5(\]\s*\|\|\s*g\.img\))", r"\g<1>4\2", src)
    if "safeHttpsImg(m[4] || g.img)" not in src:
        raise UnsafeCatalog("Catalog seed image mapping changed; review the public model tuple.")
    src = re.sub(r",\s*price:\s*o\.price\b", "", src)
    for obj in ("", ".it"):
        old = f"return Number(b{obj}.erpSales1yCount || 0) - Number(a{obj}.erpSales1yCount || 0);"
        new = f"return Number(a{obj}.{RANK} || Number.MAX_SAFE_INTEGER) - Number(b{obj}.{RANK} || Number.MAX_SAFE_INTEGER);"
        src = src.replace(old, new)
    src = re.sub(r"(orawinch-pdp-data\.js\?v=)([\w-]+)", lambda m: m[1] + bump(m[2]), src)
    validate_public_bundle(src)
    return src


def sanitize_pdp(src):
    marker = "async function fetchOraCatalogJson"
    functions = list(re.finditer(r"async function fetchOraCatalogJson(?:WithFallback)?\(\)\s*(\{)", src))
    if len(functions) != 1:
        raise UnsafeCatalog("Unexpected public PDP loader shape.")
    m = functions[0]
    lo, hi = m.start(1), closing(src, m.start(1))
    old_loader = src[lo:hi + 1]
    ver = re.search(r"const ver\s*=\s*'([\w-]+)'", old_loader)
    if not ver:
        raise UnsafeCatalog("Public catalog cache version is missing.")
    new_loader = r"""{
    const ver = '@VERSION@';
    // Only the verified static export belongs in the public browser, including mirrors.
    const loc = typeof location === 'undefined' ? null : location;
    const localOrMirror = loc && (loc.protocol === 'file:' || /(^|\.)onrender\.com$/i.test(loc.hostname || ''));
    const catalogRoot = localOrMirror ? 'https://www.orawinch.co.kr' : getStaticRoot();
    return fetch(`${catalogRoot}/ora_catalog_full.json?v=${ver}`);
  }""".replace("@VERSION@", bump(ver[1]))
    src = src[:m.start()] + marker + "() " + new_loader + src[hi + 1:]
    src = src.replace("fetchOraCatalogJsonWithFallback()", "fetchOraCatalogJson()")
    src = re.sub(r"(?m)^(\s*)it\.erpSales1yCount\s*=.*;\n", r"\1it.catalogTieOrder = Number(rec.catalogTieOrder || 0);\n", src)
    src = re.sub(r"(?m)^\s*it\.erpSales1yAmount\s*=.*;\n", "", src)
    src = re.sub(r"(?m)^(\s*)erpSales1yCount\s*:.*,\n", r"\1catalogTieOrder: Number(rec.catalogTieOrder || 0),\n", src)
    src = re.sub(r"(?m)^\s*erpSales1yAmount\s*:.*,\n", "", src)
    src = re.sub(r"(?m)^\s*price\s*:\s*0,\n", "", src)
    # Fail closed if a future bundle puts back a route to the unreviewed Render export.
    if src.count("/ora_catalog_full.json") != 1 or "fetchOraCatalogJsonWithFallback" in src:
        raise UnsafeCatalog("A public catalog fetch outside the guarded static asset needs review.")
    validate_public_bundle(src)
    return src


def validate_generated_landings(root):
    # The generator must never accidentally export prices to crawlable HTML.
    for name in ("product", "category", "products", "categories"):
        folders = root / name
        if folders.is_symlink():
            raise UnsafeCatalog("Refusing a symlink for the public landing tree.")
        if not folders.is_dir():
            continue
        for p in folders.rglob("*"):
            if p.suffix.lower() not in {".html", ".htm"}:
                continue
            if p.is_symlink():
                raise UnsafeCatalog("Refusing a symlink for a public landing file.")
            text = p.read_text(encoding="utf-8")
            validate_public_bundle(text)
            if CURRENCY.search(text):
                raise UnsafeCatalog("Unexpected currency amount in a public product/category landing.")

def prepare(root):
    stats = Counter()
    validate_generated_landings(root)
    paths = [root / f for f in FILES]
    if any(p.is_symlink() for p in paths):
        raise UnsafeCatalog("Refusing to open a symlink as a public output file.")
    before = {path: path.read_text(encoding="utf-8") for path in paths}
    catalog = sanitize_catalog(json.loads(before[paths[0]]), stats)
    after = {
        paths[0]: json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n",
        paths[1]: sanitize_index(before[paths[1]], stats),
        paths[2]: sanitize_pdp(before[paths[2]]),
    }
    return before, after, stats


def replace_file(path, text):
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as tmp:
        temporary = Path(tmp.name)
        try:
            tmp.write(text)
            tmp.flush()
            os.chmod(temporary, stat.S_IMODE(path.stat().st_mode))
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    modes = p.add_mutually_exclusive_group(required=True)
    modes.add_argument("--check", action="store_true", help="Check without writing; fail if sanitization is pending.")
    modes.add_argument("--apply", action="store_true", help="Sanitize only the checked public output files.")
    p.add_argument("root", type=Path, help="Root of the static orawinch site copy.")
    args = p.parse_args(argv)
    try:
        before, after, stats = prepare(args.root)
        changed = [f for f in after if after[f] != before[f]]
        if args.check and changed:
            print("Public release not clean: " + ", ".join(f.name for f in changed), file=sys.stderr)
            print("Run --apply before publication and do not export before/after diffs.", file=sys.stderr)
            return 1
        if args.apply:
            for f in changed:
                replace_file(f, after[f])
        print(f"Public catalog guard: {len(changed)} file(s) {'updated' if args.apply else 'pending'}; no values logged.")
        for field, count in sorted(stats.items()):
            print(f"{field}: {count}")
    except (UnsafeCatalog, OSError, json.JSONDecodeError) as exc:
        # Don't print an input line or an exception including an embedded price.
        print("Public catalog guard failed: " + (str(exc) if isinstance(exc, UnsafeCatalog) else type(exc).__name__), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
