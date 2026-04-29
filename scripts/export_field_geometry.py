#!/usr/bin/env python3
"""Export AcroForm fields sorted top-to-bottom, left-to-right (PDF coords, cy increases upward)."""

import json
import sys
from pathlib import Path

from pypdf import PdfReader
from pypdf.generic import NameObject


def main() -> int:
    repo = Path(__file__).resolve().parent.parent
    in_path = Path(sys.argv[1]) if len(sys.argv) > 1 else repo / "assets" / "templates" / "form4.pdf"
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else repo / "assets" / "mapping" / "form4_fields_geometry.json"

    reader = PdfReader(str(in_path))
    rows = []
    for pi, page in enumerate(reader.pages):
        annots = page.get("/Annots") or []
        for a in annots:
            obj = a.get_object() if hasattr(a, "get_object") else a
            if obj.get("/Subtype") != NameObject("/Widget"):
                continue
            t = obj.get("/T")
            if not t:
                continue
            partial = str(t)
            if partial.startswith("/"):
                partial = partial[1:]
            rect = obj.get("/Rect")
            if not rect:
                continue
            x0, y0, x1, y1 = map(float, rect)
            cx = (x0 + x1) / 2
            cy = (y0 + y1) / 2
            ft = obj.get("/FT")
            ft_s = str(ft) if ft else ""
            if ft_s.startswith("/"):
                ft_s = ft_s[1:]
            rows.append(
                {
                    "page": pi,
                    "partialName": partial,
                    "type": ft_s,
                    "cx": round(cx, 2),
                    "cy": round(cy, 2),
                    "x0": x0,
                    "y0": y0,
                    "x1": x1,
                    "y1": y1,
                }
            )

    rows.sort(key=lambda r: (-r["cy"], r["cx"]))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)
    print(f"Wrote {out_path} ({len(rows)} widgets)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
