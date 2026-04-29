#!/usr/bin/env python3
"""
Fill every AcroForm field with its own name so you can see which name goes where.

- Text fields: value = the field's partial name (/T), e.g. Text-TI-eR-G9G8 — same as pdf-lib's field.getName().
- Checkboxes: checked on the preview so you can spot them; value uses /Yes when applicable.

Usage (from repo root):
  python3 scripts/fill_pdf_field_names.py
  python3 scripts/fill_pdf_field_names.py path/to/template.pdf path/to/out.pdf
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject


def _as_str(v) -> str:
    if v is None:
        return ""
    s = str(v)
    if s.startswith("/"):
        s = s[1:]
    return s


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    in_default = repo_root / "assets" / "templates" / "form4.pdf"
    out_default = repo_root / "assets" / "templates" / "form4-fieldnames-preview.pdf"
    json_default = repo_root / "assets" / "mapping" / "form4_pdflib_field_names.json"

    in_path = Path(sys.argv[1]) if len(sys.argv) > 1 else in_default
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else out_default
    json_path = Path(sys.argv[3]) if len(sys.argv) > 3 else json_default

    if not in_path.is_file():
        print(f"Input PDF not found: {in_path}", file=sys.stderr)
        return 1

    reader = PdfReader(str(in_path))
    fields = reader.get_fields()
    if not fields:
        print("No AcroForm fields found in PDF.", file=sys.stderr)
        return 1

    # Values passed to update_page_form_field_values must use the same keys as get_fields().
    field_values: dict[str, str | NameObject] = {}
    manifest: list[dict] = []

    for key, meta in fields.items():
        if not isinstance(meta, dict):
            continue
        ft = meta.get("/FT")
        partial_t = _as_str(meta.get("/T"))
        # What we write inside the field (and what you type in pdf-lib): prefer /T, else dict key
        label = partial_t if partial_t else str(key)

        entry: dict = {
            "updateKey": str(key),
            "partialName": partial_t or None,
            "type": _as_str(ft) or None,
        }

        if ft == NameObject("/Tx") or ft == "/Tx":
            field_values[str(key)] = label
            entry["previewValue"] = label
        elif ft == NameObject("/Btn") or ft == "/Btn":
            # Checkbox / radio: show checked in preview; pdf-lib uses partial name too
            field_values[str(key)] = NameObject("/Yes")
            entry["previewValue"] = "/Yes"
        elif ft == NameObject("/Ch") or ft == "/Ch":
            opts = meta.get("/Opt")
            if isinstance(opts, list) and opts:
                first = opts[0]
                v = _as_str(first)
                field_values[str(key)] = v
                entry["previewValue"] = v
            else:
                field_values[str(key)] = label
                entry["previewValue"] = label
        else:
            field_values[str(key)] = label
            entry["previewValue"] = label

        manifest.append(entry)

    writer = PdfWriter()
    writer.append(reader)
    for page in writer.pages:
        writer.update_page_form_field_values(page, field_values, auto_regenerate=True)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "wb") as f:
        writer.write(f)

    json_path.parent.mkdir(parents=True, exist_ok=True)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"Wrote preview PDF: {out_path}")
    print(f"Wrote name list:   {json_path} ({len(manifest)} fields)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
