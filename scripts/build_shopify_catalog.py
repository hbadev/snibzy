"""Build Shopify import data and theme image fallbacks from the supplied workbook."""
import csv
import json
import re
import unicodedata
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = ROOT / "viral_dropshipping_100_products.xlsx"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def clean(value):
    return unicodedata.normalize("NFKD", value or "").encode("ascii", "ignore").decode().strip()


def slug(value):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", clean(value).lower())).strip("-")


with zipfile.ZipFile(WORKBOOK) as archive:
    strings = []
    if "xl/sharedStrings.xml" in archive.namelist():
        root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
        strings = ["".join(t.text or "" for t in si.findall(".//m:t", NS)) for si in root.findall("m:si", NS)]
    sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    rows = []
    for row in sheet.findall(".//m:sheetData/m:row", NS):
        values = {}
        for cell in row.findall("m:c", NS):
            column = re.match(r"[A-Z]+", cell.attrib["r"]).group()
            raw = cell.find("m:v", NS)
            inline = cell.find("m:is", NS)
            value = raw.text if raw is not None else "".join(t.text or "" for t in inline.findall(".//m:t", NS)) if inline is not None else ""
            values[column] = strings[int(value)] if cell.get("t") == "s" and value else value
        rows.append(values)
    headers = rows.pop(0)
    products = [{headers[key]: value for key, value in row.items()} for row in rows]

    image_dir = ROOT / "assets"
    for index, product in enumerate(products, 1):
        source = f"xl/media/image{index}.jpeg"
        if source in archive.namelist():
            name = f"snibzy-prod-{index:03d}.jpeg"
            (image_dir / name).write_bytes(archive.read(source))
            product["theme_image"] = name

catalog = []
import_rows = []
for product in products:
    title = clean(product.get("Product_Title_SEO"))
    handle = slug(product.get("URL_Handle_Slug") or title)
    category = clean(product.get("Category"))
    price = product.get("Recommended_Retail_USD") or "0"
    image_url = product.get("Product_Image_URL") or ""
    catalog.append({"id": product.get("Product_ID"), "handle": handle, "title": title, "category": category, "price": price, "image": image_url, "theme_image": product.get("theme_image", "")})
    import_rows.append({
        "URL handle": handle, "Title": title,
        "Description": f"<p>{clean(product.get('SEO_Meta_Description'))}</p>",
        "Vendor": "Snibzy", "Type": category, "Collection": category,
        "Tags": f"{slug(category)}, workbook-import",
        "Published on online store": "false", "Status": "draft",
        "SKU": product.get("Product_ID") or "", "Option1 name": "Title", "Option1 value": "Default Title",
        "Price": price, "Charge tax": "true", "Continue selling when out of stock": "deny",
        "Requires shipping": "true", "Fulfillment service": "manual",
        "Product image URL": image_url, "Image position": "1", "Image alt text": title[:125],
        "SEO title": title[:70], "SEO description": clean(product.get("SEO_Meta_Description"))[:320],
    })

(ROOT / "assets" / "snibzy-catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
output = ROOT / "shopify_products_import.csv"
with output.open("w", newline="", encoding="utf-8-sig") as stream:
    writer = csv.DictWriter(stream, fieldnames=import_rows[0].keys())
    writer.writeheader()
    writer.writerows(import_rows)
print(f"Prepared {len(catalog)} products and {len({item['category'] for item in catalog})} categories")
