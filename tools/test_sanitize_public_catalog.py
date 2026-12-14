import importlib.util
import json
from collections import Counter
from pathlib import Path
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "sanitize_public_catalog.py"
if not SOURCE.is_file():
    SOURCE = HERE.parent / "tools" / SOURCE.name
module = importlib.util.spec_from_file_location("catalog_sanitizer", SOURCE)
S = importlib.util.module_from_spec(module)
module.loader.exec_module(S)


INDEX = """<script>
const SPLIT_SERIES_GROUPS = [
  {
    cat: 'winch',
    models: [
      ['A', '320kg', 'six, seven', 'published capacity, Ø12mm', 10001, ASSET_BASE + 'a.png'],
      ['B', '820kg', '8m', 'quoted: \\'length\\'', 20202, ASSET_BASE + 'b.png']
    ]
  }
];
const PDP_ADDON_CATALOG = [
  { id: 'opt', code: 'OPT', name: '2m', price: 30303 }
];
const testitem = {
  price: m[4] || 0,
  img: safeHttpsImg(m[5] || g.img)
};
function options() { return [{ code: o.code, name: o.name, price: o.price }]; }
function cmp(a,b) { return Number(b.erpSales1yCount || 0) - Number(a.erpSales1yCount || 0); }
function cmp2(a,b) { return Number(b.it.erpSales1yCount || 0) - Number(a.it.erpSales1yCount || 0); }
const quote = { unitPrice: 0, qty: 12 };
</script><script src="orawinch-pdp-data.js?v=20260101a"></script>"""


PDP = """async function fetchOraCatalogJsonWithFallback() {
    const ver = '20260101a';
    return fetch(`https://oratech-manager.onrender.com/ora_catalog_full.json?v=${ver}`);
  }
function bootstrap() {
    const catalog = fetchOraCatalogJsonWithFallback();
    it.erpSales1yCount = Number(rec.erpSales1yCount || 0);
    it.erpSales1yAmount = Number(rec.erpSales1yAmount || 0);
    return {
      erpSales1yCount: Number(rec.erpSales1yCount || 0),
      erpSales1yAmount: Number(rec.erpSales1yAmount || 0),
      price: 0,
      liftSafe: true
    };
}"""


def testdata():
    return [
        {"id": "A", "code": "A", "erpSales1yCount": 101, "erpSales1yAmount": 80001,
         "priorityGroup": 2, "sortOrder": 70, "voltage": 440, "ratedLoad": 562,
         "detailImgs": [{"url": "asset/seed14.png"}], "priceNote": "Ask us",
         "options": [{"id": "KIT", "sale_price": "90111", "length": 87, "assets": ["file03.png"]}]},
        {"id": "B", "code": "B", "erpSales1yCount": 2, "erpSales1yAmount": 70301,
         "priorityGroup": 2, "sortOrder": 70, "options": [{"unitPrice": 50009, "qty": 16}]},
        {"id": "C", "code": "C", "erpSales1yCount": 99, "erpSales1yAmount": 40005,
         "priorityGroup": 2, "sortOrder": 71, "liftSafe": True},
    ]


class PublicCatalogGuardTests(unittest.TestCase):
    def test_structural_data_and_ranking(self):
        starting = testdata()
        output = S.sanitize_catalog(starting, Counter())
        a, b, c = output
        self.assertEqual((a[S.RANK],b[S.RANK],c.get(S.RANK)), (1, 2, None))
        self.assertEqual((a["priorityGroup"],a["sortOrder"],a["voltage"],a["ratedLoad"]), (2,70,440,562))
        self.assertEqual(a["options"], [{"id":"KIT","length":87,"assets":["file03.png"]}])
        self.assertEqual(b["options"], [{"qty":16}])
        self.assertEqual(a["detailImgs"], starting[0]["detailImgs"])
        self.assertEqual(a["priceNote"], starting[0]["priceNote"])
        self.assertTrue(c["liftSafe"])
        self.assertFalse(any("erpSales" in key for row in output for key in row))
        self.assertEqual(S.sanitize_catalog(output, Counter()), output)
        self.assertIn("erpSales1yAmount", starting[0])

    def test_price_slots_and_price_fields(self):
        stats = Counter()
        index = S.sanitize_index(INDEX, stats)
        self.assertEqual(stats["inline model price columns removed"], 2)
        self.assertEqual(stats["inline option price fields removed"], 1)
        self.assertTrue(all(n not in index for n in ("10001","20202","30303","erpSales","o.price")))
        self.assertIn("'six, seven', 'published capacity, Ø12mm', ASSET_BASE + 'a.png'", index)
        self.assertIn("safeHttpsImg(m[4] || g.img)", index)
        self.assertIn("unitPrice: 0, qty: 12", index)  # quote API sentinel is not an advertised price.
        self.assertIn("a.it.catalogTieOrder", index)
        self.assertIn("a.catalogTieOrder", index)
        self.assertIn("20260101a-public1", index)
        self.assertEqual(S.sanitize_index(index, Counter()), index)

    def test_protect_render_fallback_and_new_cache_asset(self):
        pdp = S.sanitize_pdp(PDP)
        self.assertIn("fetchOraCatalogJson();", pdp)
        self.assertEqual(pdp.count("/ora_catalog_full.json"), 1)
        self.assertIn("https://www.orawinch.co.kr", pdp)
        self.assertIn("/ora_catalog_full.json?v=", pdp)
        self.assertIn("catalogTieOrder", pdp)
        self.assertNotIn("erpSales", pdp)
        self.assertNotIn("oratech-manager.onrender.com", pdp)
        self.assertNotIn("price: 0", pdp)
        self.assertEqual(S.sanitize_pdp(pdp), pdp)

    def test_future_unreviewed_data_fails_closed(self):
        with self.assertRaises(S.UnsafeCatalog):
            S.sanitize_catalog([{"id": "P", "code": "P", "description": "판매가 11,111원"}], Counter())
        with self.assertRaises(S.UnsafeCatalog):
            S.sanitize_index(INDEX.replace("unitPrice: 0", "unitPrice: 10001"), Counter())
        with self.assertRaises(S.UnsafeCatalog):
            S.sanitize_index(INDEX.replace("ASSET_BASE + 'b.png'", "UNKNOWN_VALUE"), Counter())
        with self.assertRaises(S.UnsafeCatalog):
            S.sanitize_pdp(PDP + "\nfetch('https://example.org/ora_catalog_full.json');")

    def test_check_apply_check_cycle(self):
        with tempfile.TemporaryDirectory() as directory:
            d = Path(directory)
            (d / "ora_catalog_full.json").write_text(json.dumps(testdata()))
            (d / "index.html").write_text(INDEX)
            (d / "orawinch-pdp-data.js").write_text(PDP)
            self.assertEqual(S.main(["--check", directory]), 1)
            self.assertEqual(S.main(["--apply", directory]), 0)
            self.assertEqual(S.main(["--check", directory]), 0)
            product = d / "product"; product.mkdir()
            (product / "model.htm").write_text("<div>판매가 20,001원</div>")
            self.assertEqual(S.main(["--check", directory]), 2)


if __name__ == "__main__":
    unittest.main()
