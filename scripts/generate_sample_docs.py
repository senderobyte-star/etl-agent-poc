#!/usr/bin/env python3
"""Generador de documentos funcionales sintéticos estándar (.docx y .pdf).

Usa exclusivamente la biblioteca estándar de Python (stdlib):
  - specs/doc_funcional_demo.docx: OpenXML mínimo válido (abrible en Word / LibreOffice / Docs).
  - specs/doc_funcional_demo.pdf: PDF 1.4 válido con texto seleccionable (WinAnsi/Helvetica).

Cero dependencias externas. Cero datos reales ni credenciales.
"""

from __future__ import annotations

import zipfile
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape

ROOT = Path(__file__).resolve().parent.parent
SPECS_DIR = ROOT / "specs"

# Contenido estructurado sintético (espejo de specs/doc_funcional.md)
SECCIONES = [
    (
        "1. Resumen y objetivo",
        [
            "Documento 100% sintético y parametrizado. No contiene datos reales, personales ni de terceros.",
            "Proceso: carga_diaria_clientes_ventas",
            "Frecuencia: Diaria (batch incremental por fecha de lote)",
            "Flujo lógico: stg_clientes + stg_ventas -> dim_cliente / fact_ventas",
            "Clave de negocio: id_cliente | Columna de auditoría obligatoria: fecha_carga",
        ],
    ),
    (
        "2. Parámetros de ejecución",
        [
            "p_fecha_carga (date YYYY-MM-DD, ejemplo: 2026-12-26): fecha lógica del lote ETL asignada a fecha_carga.",
            "p_entorno (string, ejemplo: DESA): entorno de ejecución (DESA, TEST, PROD).",
            "p_fuente_clientes (string, ejemplo: stg_clientes): tabla/archivo origen de clientes.",
            "p_fuente_ventas (string, ejemplo: stg_ventas): tabla/archivo origen de ventas.",
        ],
    ),
    (
        "3. Entidades origen (staging)",
        [
            "stg_clientes (muestra_clientes.csv, 10 filas): id_cliente, razon_social, segmento_raw, pais, email_contacto, fecha_alta, activo.",
            "Casos borde en clientes: espacios extra al inicio/fin y dobles internos, minúsculas en id_cliente y segmento_raw, valores vacíos/nulos y segmento desconocido.",
            "stg_ventas (muestra_ventas.csv, 15 filas): id_venta, id_cliente, fecha_venta, producto_codigo, cantidad, monto_unitario, moneda, estado.",
            "Casos borde en ventas: espacios y minúsculas en id_cliente, monedas ARS/USD, estados CONFIRMADA/PENDIENTE/ANULADA y venta VTA-1009 con monto_unitario vacío.",
        ],
    ),
    (
        "4. Entidades destino (Data Warehouse)",
        [
            "dim_cliente: id_cliente = UPPER(TRIM(id_cliente)); razon_social sin espacios dobles (nulo -> 'SIN INFORMACION'); tipo_cliente derivado; pais = UPPER(TRIM(COALESCE(pais, 'NO_INFORMADO'))); email_contacto en minúsculas (vacío -> NULL); fecha_alta validada; es_activo (S->1, otro->0); fecha_carga = p_fecha_carga.",
            "fact_ventas: id_venta y id_cliente normalizados; fecha_venta; producto_codigo en mayúsculas; cantidad (nulo -> 0); monto_unitario (nulo -> 0.00 con advertencia); monto_total = cantidad * monto_unitario; moneda y estado en mayúsculas; fecha_carga = p_fecha_carga.",
        ],
    ),
    (
        "5. Regla de negocio: tipo_cliente",
        [
            "Evaluación sobre segmento_norm = UPPER(TRIM(segmento_raw)):",
            "- EMP, EMPRESA, CORP -> CORPORATIVO",
            "- PYME -> PYME",
            "- IND, INDIVIDUAL -> MINORISTA",
            "- VIP -> PREFERENCIAL",
            "- NULL, vacío o cualquier otro valor -> NO_CLASIFICADO",
        ],
    ),
    (
        "6. Reglas de calidad y auditoría",
        [
            "QC-01: id_cliente normalizado no puede quedar nulo ni vacío.",
            "QC-02: fecha_carga obligatoria e igual a p_fecha_carga en dim_cliente y fact_ventas.",
            "QC-03: integridad referencial lógica de id_cliente entre stg_ventas y stg_clientes.",
            "QC-04: emitir advertencia si monto_unitario llega nulo o vacío en stg_ventas (no descartar silenciosamente).",
            "Nota de honestidad técnica: validar PowerCenter contra powrmart.dtd en producción, SSIS en Visual Studio/SSDT y usar solo texto plano .dml/.xfr para Ab Initio (.mp y EME son propietarios).",
        ],
    ),
]


def _docx_paragraph(text: str, style: str = "Normal", bold: bool = False) -> str:
    """Construye un párrafo OpenXML válido."""
    rpr = "<w:rPr><w:b/></w:rPr>" if bold else ""
    escaped = xml_escape(text)
    return (
        "<w:p>"
        f'<w:pPr><w:pStyle w:val="{style}"/></w:pPr>'
        f"<w:r>{rpr}<w:t xml:space=\"preserve\">{escaped}</w:t></w:r>"
        "</w:p>"
    )


def build_docx(output_path: Path) -> None:
    """Genera un archivo .docx OpenXML estándar usando zipfile."""
    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        '<Override PartName="/word/styles.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
        "</Types>"
    )

    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/>'
        "</Relationships>"
    )

    doc_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" '
        'Target="styles.xml"/>'
        "</Relationships>"
    )

    styles_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">'
        '<w:name w:val="Normal"/>'
        '<w:pPr><w:spacing w:after="100" w:line="260" w:lineRule="auto"/></w:pPr>'
        '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="21"/><w:color w:val="1F2937"/></w:rPr>'
        "</w:style>"
        '<w:style w:type="paragraph" w:styleId="Heading1">'
        '<w:name w:val="heading 1"/>'
        '<w:basedOn w:val="Normal"/>'
        '<w:pPr><w:spacing w:before="80" w:after="140"/></w:pPr>'
        '<w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="0F172A"/></w:rPr>'
        "</w:style>"
        '<w:style w:type="paragraph" w:styleId="Heading2">'
        '<w:name w:val="heading 2"/>'
        '<w:basedOn w:val="Normal"/>'
        '<w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr>'
        '<w:rPr><w:b/><w:sz w:val="24"/><w:color w:val="1E293B"/></w:rPr>'
        "</w:style>"
        "</w:styles>"
    )

    body_parts = [
        _docx_paragraph("Especificación Funcional: Carga Diaria de Clientes y Ventas", "Heading1"),
        _docx_paragraph("PoC sintética v1.0 | Sin datos reales, sin credenciales | Fecha base: 2026-12-26", "Normal", bold=True),
    ]
    for titulo, lineas in SECCIONES:
        body_parts.append(_docx_paragraph(titulo, "Heading2"))
        for linea in lineas:
            body_parts.append(_docx_paragraph(linea, "Normal"))

    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        "<w:body>"
        + "".join(body_parts)
        + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>'
        "</w:body></w:document>"
    )

    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types.encode("utf-8"))
        zf.writestr("_rels/.rels", root_rels.encode("utf-8"))
        zf.writestr("word/_rels/document.xml.rels", doc_rels.encode("utf-8"))
        zf.writestr("word/styles.xml", styles_xml.encode("utf-8"))
        zf.writestr("word/document.xml", document_xml.encode("utf-8"))


def _wrap_text(text: str, max_chars: int = 86) -> list[str]:
    """Envuelve texto largo por palabras para ajustarse al ancho de página A4."""
    words = text.split()
    if not words:
        return [""]
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        if len(current) + 1 + len(word) <= max_chars:
            current += " " + word
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def _pdf_escape(text: str) -> bytes:
    """Codifica texto en cp1252 (WinAnsi) y escapa caracteres reservados PDF."""
    raw = text.encode("cp1252", errors="replace")
    out = bytearray()
    for b in raw:
        if b in (ord("\\"), ord("("), ord(")")):
            out.append(ord("\\"))
        out.append(b)
    return bytes(out)


def build_pdf(output_path: Path) -> None:
    """Genera un PDF 1.4 válido con texto seleccionable sin compresión."""
    page_w, page_h = 595, 842  # A4 en puntos
    margin_x = 50
    top_y = 788
    bottom_y = 58

    # Construir líneas paginadas: (texto, fuente, tamaño, interlineado, extra_before)
    items: list[tuple[str, str, int, int, int]] = [
        ("Especificación Funcional: Carga Diaria de Clientes y Ventas", "F2", 15, 22, 0),
        ("PoC sintética v1.0  |  Sin datos reales ni credenciales  |  Lote base: 2026-12-26", "F2", 9, 15, 2),
        ("", "F1", 10, 8, 0),
    ]
    for titulo, lineas in SECCIONES:
        items.append((titulo, "F2", 11, 16, 8))
        for linea in lineas:
            for idx, envuelta in enumerate(_wrap_text(linea, max_chars=88)):
                prefix = "" if idx == 0 else "  "
                items.append((prefix + envuelta, "F1", 9, 13, 0))

    pages: list[list[str]] = []
    current_ops: list[str] = []
    y = top_y

    for text, font, size, leading, extra_before in items:
        needed = leading + extra_before
        if y - needed < bottom_y and current_ops:
            pages.append(current_ops)
            current_ops = []
            y = top_y
        y -= extra_before
        if text:
            # Línea sutil bajo el título principal
            if size == 15:
                current_ops.append(f"BT /{font} {size} Tf {margin_x} {y} Td ({_pdf_escape(text).decode('latin1')}) Tj ET")
                current_ops.append(f"0.6 w 0.25 0.3 0.38 RG {margin_x} {y - 7} m {page_w - margin_x} {y - 7} l S")
            else:
                current_ops.append(f"BT /{font} {size} Tf {margin_x} {y} Td ({_pdf_escape(text).decode('latin1')}) Tj ET")
        y -= leading

    if current_ops:
        pages.append(current_ops)

    # Pie de página con numeración
    total_pages = len(pages)
    for idx, ops in enumerate(pages, start=1):
        footer = f"PoC ETL Estática (100% sintético) — Página {idx} de {total_pages}"
        ops.append(f"BT /F1 8 Tf {margin_x} 32 Td ({_pdf_escape(footer).decode('latin1')}) Tj ET")

    # Ensamblar objetos PDF 1.4
    objects: list[bytes] = []
    # 1: Catalog, 2: Pages, 3: Font F1 (Helvetica), 4: Font F2 (Helvetica-Bold)
    font_f1_id = 3
    font_f2_id = 4

    page_ids: list[int] = []
    page_objs_start = 5
    for i in range(total_pages):
        page_ids.append(page_objs_start + i * 2)

    kids_str = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    objects.append(f"<< /Type /Pages /Kids [ {kids_str} ] /Count {total_pages} >>".encode("ascii"))
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")

    for i, ops in enumerate(pages):
        content_id = page_objs_start + i * 2 + 1
        stream_bytes = ("\n".join(ops) + "\n").encode("latin1")
        page_dict = (
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {page_w} {page_h}] "
            f"/Resources << /Font << /F1 {font_f1_id} 0 R /F2 {font_f2_id} 0 R >> >> "
            f"/Contents {content_id} 0 R >>"
        ).encode("ascii")
        content_obj = (
            f"<< /Length {len(stream_bytes)} >>\nstream\n".encode("ascii")
            + stream_bytes
            + b"endstream"
        )
        objects.append(page_dict)
        objects.append(content_obj)

    pdf_buf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets: list[int] = [0]
    for obj_num, body in enumerate(objects, start=1):
        offsets.append(len(pdf_buf))
        pdf_buf.extend(f"{obj_num} 0 obj\n".encode("ascii"))
        pdf_buf.extend(body)
        pdf_buf.extend(b"\nendobj\n")

    xref_pos = len(pdf_buf)
    pdf_buf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    pdf_buf.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        pdf_buf.extend(f"{off:010d} 00000 n \n".encode("ascii"))

    pdf_buf.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    output_path.write_bytes(bytes(pdf_buf))


def main() -> None:
    SPECS_DIR.mkdir(parents=True, exist_ok=True)
    docx_path = SPECS_DIR / "doc_funcional_demo.docx"
    pdf_path = SPECS_DIR / "doc_funcional_demo.pdf"
    build_docx(docx_path)
    build_pdf(pdf_path)
    print(f"Generado: {docx_path.relative_to(ROOT)} ({docx_path.stat().st_size} bytes)")
    print(f"Generado: {pdf_path.relative_to(ROOT)} ({pdf_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
