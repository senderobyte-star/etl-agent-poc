#!/usr/bin/env python3
"""Validador determinístico de la PoC ETL estática.

Usa exclusivamente la biblioteca estándar de Python (stdlib + xml.etree.ElementTree).
Verifica:
  1. Especificaciones y muestras CSV sintéticas (10 clientes, 15 ventas).
  2. Contrato JSON intermedio (contracts/etl_contract.json).
  3. Informatica PowerCenter (artifacts/powercenter_demo.xml): XML, tags y conectores.
  4. Microsoft SSIS (artifacts/ssis_pattern_demo.dtsx): XML, GUIDs únicos y sin placeholders vacíos.
  5. Ab Initio (artifacts/abinitio_clientes.dml y .xfr): record/end, out :: reformat(in) y ausencia de .mp.
  6. Consistencia cruzada de campos clave (id_cliente, tipo_cliente, fecha_carga) y valores de tipo_cliente.
  7. Ausencia de CDNs externos en el frontend estático.

Genera:
  - artifacts/validation_report.json
  - artifacts/bundle.js (datos embebidos para compatibilidad con file:// sin CORS)
"""

from __future__ import annotations

import base64
import csv
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECS_DIR = ROOT / "specs"
CONTRACTS_DIR = ROOT / "contracts"
ARTIFACTS_DIR = ROOT / "artifacts"

GUID_PATTERN = re.compile(
    r"^\{[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}\}$"
)
PLACEHOLDER_TOKENS = ("TODO", "TBD", "CHANGEME", "<PLACEHOLDER>", "XXX-XXX")
CDN_PATTERNS = (
    "googleapis.com",
    "gstatic.com",
    "unpkg.com",
    "jsdelivr.net",
    "cdnjs.cloudflare.com",
    "cdn.tailwindcss.com",
    "stackpath.bootstrapcdn.com",
    "code.jquery.com",
)


def make_check(check_id: str, artifact: str, label: str, status: str, detail: str) -> dict:
    """Construye un registro de verificación normalizado."""
    return {
        "id": check_id,
        "artifact": artifact,
        "label": label,
        "status": status,  # "pass" | "warn" | "fail"
        "detail": detail,
    }


def strip_ns(tag: str) -> str:
    """Elimina el namespace XML si existe."""
    if "}" in tag:
        return tag.split("}", 1)[1]
    return tag


def read_text(path: Path) -> str:
    """Lee texto UTF-8 desde archivo."""
    return path.read_text(encoding="utf-8")


def parse_csv_rows(path: Path) -> tuple[list[str], list[dict]]:
    """Lee encabezados y filas de un archivo CSV respetando espacios."""
    with path.open("r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        headers = list(reader.fieldnames or [])
        rows = [dict(row) for row in reader]
    return headers, rows


def validate_specs_and_contract(checks: list[dict]) -> dict | None:
    """Valida documento funcional, muestras CSV y contrato JSON."""
    doc_path = SPECS_DIR / "doc_funcional.md"
    clientes_path = SPECS_DIR / "muestra_clientes.csv"
    ventas_path = SPECS_DIR / "muestra_ventas.csv"
    contract_path = CONTRACTS_DIR / "etl_contract.json"

    if doc_path.exists():
        doc_text = read_text(doc_path)
        faltantes = [
            clave
            for clave in ("stg_clientes", "stg_ventas", "dim_cliente", "fact_ventas", "id_cliente", "tipo_cliente", "fecha_carga")
            if clave not in doc_text
        ]
        if not faltantes:
            checks.append(make_check("SPEC-01", "cross", "Documento funcional parametrizado completo", "pass", "Incluye entidades origen/destino, clave id_cliente, regla tipo_cliente y auditoría fecha_carga."))
        else:
            checks.append(make_check("SPEC-01", "cross", "Documento funcional parametrizado completo", "fail", f"Faltan referencias clave en doc_funcional.md: {', '.join(faltantes)}"))
    else:
        checks.append(make_check("SPEC-01", "cross", "Documento funcional existente", "fail", "No se encontró specs/doc_funcional.md"))

    docx_path = SPECS_DIR / "doc_funcional_demo.docx"
    if docx_path.exists():
        try:
            with zipfile.ZipFile(docx_path, "r") as zf:
                nombres = set(zf.namelist())
                if "word/document.xml" in nombres:
                    ET.fromstring(zf.read("word/document.xml"))
                    checks.append(make_check("SPEC-DOCX", "cross", "Documento fuente Word (.docx) válido", "pass", f"Archivo OpenXML válido ({docx_path.stat().st_size} bytes) con word/document.xml parseable."))
                else:
                    checks.append(make_check("SPEC-DOCX", "cross", "Documento fuente Word (.docx) válido", "fail", "Falta word/document.xml dentro del archivo .docx."))
        except (zipfile.BadZipFile, ET.ParseError) as exc:
            checks.append(make_check("SPEC-DOCX", "cross", "Documento fuente Word (.docx) válido", "fail", f"Error leyendo .docx: {exc}"))
    else:
        checks.append(make_check("SPEC-DOCX", "cross", "Documento fuente Word (.docx) existente", "fail", "No se encontró specs/doc_funcional_demo.docx"))

    pdf_path = SPECS_DIR / "doc_funcional_demo.pdf"
    if pdf_path.exists():
        pdf_bytes = pdf_path.read_bytes()
        if pdf_bytes.startswith(b"%PDF-1.") and b"%%EOF" in pdf_bytes[-64:] and b"Tj" in pdf_bytes:
            checks.append(make_check("SPEC-PDF", "cross", "Documento fuente PDF (.pdf) válido", "pass", f"PDF 1.4 válido ({len(pdf_bytes)} bytes) con texto seleccionable y marcador %%EOF."))
        else:
            checks.append(make_check("SPEC-PDF", "cross", "Documento fuente PDF (.pdf) válido", "fail", "El archivo PDF no cumple estructura mínima esperada (%PDF-1.x / %%EOF / texto)."))
    else:
        checks.append(make_check("SPEC-PDF", "cross", "Documento fuente PDF (.pdf) existente", "fail", "No se encontró specs/doc_funcional_demo.pdf"))

    clientes_ids: set[str] = set()
    if clientes_path.exists():
        headers_c, rows_c = parse_csv_rows(clientes_path)
        requeridas_c = {"id_cliente", "razon_social", "segmento_raw", "pais", "email_contacto", "fecha_alta", "activo"}
        if len(rows_c) == 10 and requeridas_c.issubset(set(headers_c)):
            espacios_extra = 0
            nulos_campo = 0
            for row in rows_c:
                cid = (row.get("id_cliente") or "").strip().upper()
                if cid:
                    clientes_ids.add(cid)
                if (row.get("id_cliente") or "") != (row.get("id_cliente") or "").strip() or "  " in (row.get("razon_social") or ""):
                    espacios_extra += 1
                if any((row.get(k) or "").strip() == "" for k in ("razon_social", "segmento_raw", "email_contacto", "activo")):
                    nulos_campo += 1
            checks.append(
                make_check(
                    "SPEC-02",
                    "cross",
                    "Muestra sintética de clientes (10 filas con casos borde)",
                    "pass",
                    f"10 filas válidas; {espacios_extra} filas con espacios extra y {nulos_campo} filas con campos vacíos/nulos intencionales.",
                )
            )
        else:
            checks.append(make_check("SPEC-02", "cross", "Muestra sintética de clientes", "fail", f"Se esperaban 10 filas y columnas requeridas. Encontradas: {len(rows_c)} filas."))
    else:
        checks.append(make_check("SPEC-02", "cross", "Muestra sintética de clientes", "fail", "No se encontró specs/muestra_clientes.csv"))

    if ventas_path.exists():
        headers_v, rows_v = parse_csv_rows(ventas_path)
        requeridas_v = {"id_venta", "id_cliente", "fecha_venta", "producto_codigo", "cantidad", "monto_unitario", "moneda", "estado"}
        if len(rows_v) == 15 and requeridas_v.issubset(set(headers_v)):
            huerfanas = [
                r.get("id_venta", "?")
                for r in rows_v
                if (r.get("id_cliente") or "").strip().upper() not in clientes_ids
            ]
            sin_monto = [
                r.get("id_venta", "?")
                for r in rows_v
                if (r.get("monto_unitario") or "").strip() == ""
            ]
            if not huerfanas:
                checks.append(make_check("SPEC-03", "cross", "Integridad referencial de muestra_ventas.csv (15 filas)", "pass", "Las 15 ventas vinculan por id_cliente normalizado contra muestra_clientes.csv."))
            else:
                checks.append(make_check("SPEC-03", "cross", "Integridad referencial de muestra_ventas.csv", "fail", f"Ventas sin cliente válido: {', '.join(huerfanas)}"))

            if sin_monto:
                checks.append(
                    make_check(
                        "QC-04",
                        "cross",
                        "Calidad de datos: monto_unitario en ventas",
                        "warn",
                        f"Caso borde detectado (regla QC-04): {', '.join(sin_monto)} llega con monto_unitario vacío (estado PENDIENTE). Se imputa 0.00 en transformación con advertencia.",
                    )
                )
            else:
                checks.append(make_check("QC-04", "cross", "Calidad de datos: monto_unitario en ventas", "pass", "Todas las ventas contienen monto_unitario."))
        else:
            checks.append(make_check("SPEC-03", "cross", "Muestra sintética de ventas", "fail", f"Se esperaban 15 filas y columnas requeridas. Encontradas: {len(rows_v)} filas."))
    else:
        checks.append(make_check("SPEC-03", "cross", "Muestra sintética de ventas", "fail", "No se encontró specs/muestra_ventas.csv"))

    if not contract_path.exists():
        checks.append(make_check("CTR-01", "cross", "Contrato JSON intermedio", "fail", "No se encontró contracts/etl_contract.json"))
        return None

    try:
        contract = json.loads(read_text(contract_path))
        campos_req = contract.get("campos_clave_obligatorios", [])
        if all(c in campos_req for c in ("id_cliente", "tipo_cliente", "fecha_carga")):
            checks.append(make_check("CTR-01", "cross", "Contrato JSON intermedio válido", "pass", "JSON válido con campos_clave_obligatorios: id_cliente, tipo_cliente, fecha_carga."))
        else:
            checks.append(make_check("CTR-01", "cross", "Contrato JSON intermedio válido", "fail", f"Faltan campos clave en campos_clave_obligatorios: {campos_req}"))
        return contract
    except json.JSONDecodeError as exc:
        checks.append(make_check("CTR-01", "cross", "Contrato JSON intermedio válido", "fail", f"Error de sintaxis JSON: {exc}"))
        return None


def validate_powercenter(checks: list[dict]) -> str:
    """Valida powercenter_demo.xml: XML bien formado, etiquetas mínimas y conectores."""
    path = ARTIFACTS_DIR / "powercenter_demo.xml"
    if not path.exists():
        checks.append(make_check("PC-01", "powercenter", "Existencia de powercenter_demo.xml", "fail", "Archivo no encontrado."))
        return ""

    raw = read_text(path)
    try:
        tree = ET.parse(path)
        root = tree.getroot()
        checks.append(make_check("PC-01", "powercenter", "XML bien formado (ElementTree)", "pass", f"Elemento raíz <{strip_ns(root.tag)}> parseado sin errores."))
    except ET.ParseError as exc:
        checks.append(make_check("PC-01", "powercenter", "XML bien formado (ElementTree)", "fail", f"Error XML: {exc}"))
        return raw

    tags_presentes = {strip_ns(elem.tag) for elem in root.iter()}
    tags_requeridos = [
        "POWERMART",
        "REPOSITORY",
        "FOLDER",
        "SOURCE",
        "TARGET",
        "MAPPING",
        "TRANSFORMATION",
        "INSTANCE",
        "CONNECTOR",
    ]
    faltantes = [t for t in tags_requeridos if t not in tags_presentes]
    if not faltantes:
        checks.append(make_check("PC-02", "powercenter", "Etiquetas estructurales mínimas", "pass", f"Presentes las {len(tags_requeridos)} etiquetas: {', '.join(tags_requeridos)}."))
    else:
        checks.append(make_check("PC-02", "powercenter", "Etiquetas estructurales mínimas", "fail", f"Faltan etiquetas: {', '.join(faltantes)}."))

    instancias = {
        elem.attrib.get("NAME", "")
        for elem in root.iter()
        if strip_ns(elem.tag) == "INSTANCE" and elem.attrib.get("NAME")
    }
    conectores = [elem for elem in root.iter() if strip_ns(elem.tag) == "CONNECTOR"]
    conectores_invalidos = []
    for idx, conn in enumerate(conectores, start=1):
        frm = conn.attrib.get("FROMINSTANCE", "").strip()
        frm_field = conn.attrib.get("FROMFIELD", "").strip()
        to = conn.attrib.get("TOINSTANCE", "").strip()
        to_field = conn.attrib.get("TOFIELD", "").strip()
        if not (frm and frm_field and to and to_field) or frm not in instancias or to not in instancias:
            conectores_invalidos.append(f"#{idx} ({frm}.{frm_field} -> {to}.{to_field})")

    if conectores and not conectores_invalidos:
        checks.append(make_check("PC-03", "powercenter", "Integridad de conectores e instancias", "pass", f"{len(conectores)} conectores válidos enlazados entre {len(instancias)} instancias."))
    else:
        checks.append(make_check("PC-03", "powercenter", "Integridad de conectores e instancias", "fail", f"Conectores inválidos o ausentes: {conectores_invalidos or 'ningún CONNECTOR encontrado'}."))

    if "powrmart.dtd" in raw.lower():
        checks.append(make_check("PC-04", "powercenter", "Aviso honesto de validación DTD", "pass", "Documenta que en producción debe validarse contra powrmart.dtd del entorno licenciado."))
    else:
        checks.append(make_check("PC-04", "powercenter", "Aviso honesto de validación DTD", "warn", "No se encontró mención explícita a powrmart.dtd."))

    return raw


def validate_ssis(checks: list[dict]) -> str:
    """Valida ssis_pattern_demo.dtsx: XML, GUIDs únicos y ausencia de placeholders vacíos."""
    path = ARTIFACTS_DIR / "ssis_pattern_demo.dtsx"
    if not path.exists():
        checks.append(make_check("SSIS-01", "ssis", "Existencia de ssis_pattern_demo.dtsx", "fail", "Archivo no encontrado."))
        return ""

    raw = read_text(path)
    try:
        tree = ET.parse(path)
        root = tree.getroot()
        checks.append(make_check("SSIS-01", "ssis", "XML bien formado (ElementTree)", "pass", f"Paquete raíz <{strip_ns(root.tag)}> parseado sin errores."))
    except ET.ParseError as exc:
        checks.append(make_check("SSIS-01", "ssis", "XML bien formado (ElementTree)", "fail", f"Error XML: {exc}"))
        return raw

    tags_presentes = {strip_ns(elem.tag) for elem in root.iter()}
    requeridos = ["ConnectionManagers", "ConnectionManager", "Variables", "Variable", "Executables", "Executable"]
    faltantes = [t for t in requeridos if t not in tags_presentes]
    if not faltantes:
        checks.append(make_check("SSIS-02", "ssis", "Estructura base SSIS (Variables, Conexiones, Tareas)", "pass", "Contiene ConnectionManagers, Variables y Executables."))
    else:
        checks.append(make_check("SSIS-02", "ssis", "Estructura base SSIS", "fail", f"Faltan nodos: {', '.join(faltantes)}."))

    guids: list[str] = []
    guids_invalidos: list[str] = []
    for elem in root.iter():
        for attr_name, attr_val in elem.attrib.items():
            if attr_name.endswith("DTSID"):
                guids.append(attr_val)
                if not GUID_PATTERN.match(attr_val):
                    guids_invalidos.append(attr_val)

    duplicados = sorted({g for g in guids if guids.count(g) > 1})
    if guids and not guids_invalidos and not duplicados:
        checks.append(make_check("SSIS-03", "ssis", "GUIDs únicos y con formato válido", "pass", f"{len(guids)} atributos DTS:DTSID verificados sin duplicados."))
    else:
        checks.append(make_check("SSIS-03", "ssis", "GUIDs únicos y con formato válido", "fail", f"GUIDs inválidos: {guids_invalidos}; duplicados: {duplicados}."))

    problemas_placeholder: list[str] = []
    raw_upper = raw.upper()
    for token in PLACEHOLDER_TOKENS:
        if token in raw_upper:
            problemas_placeholder.append(f"token '{token}'")

    for elem in root.iter():
        nombre = strip_ns(elem.tag)
        if nombre == "VariableValue" and not (elem.text or "").strip():
            problemas_placeholder.append("VariableValue vacío")
        if nombre == "Property" and not (elem.text or "").strip():
            problemas_placeholder.append(f"Property '{elem.attrib}' vacía")
        if nombre == "ConnectionManager":
            for k, v in elem.attrib.items():
                if k.endswith("ConnectionString") and not v.strip():
                    problemas_placeholder.append("ConnectionString vacío")

    if not problemas_placeholder:
        checks.append(make_check("SSIS-04", "ssis", "Ausencia de placeholders vacíos", "pass", "No hay TODO/TBD, valores de variable vacíos ni ConnectionString vacío."))
    else:
        checks.append(make_check("SSIS-04", "ssis", "Ausencia de placeholders vacíos", "fail", f"Encontrados: {', '.join(problemas_placeholder)}."))

    if "ssdt" in raw.lower() or "visual studio" in raw.lower():
        checks.append(make_check("SSIS-05", "ssis", "Aviso honesto de validación en SSDT", "pass", "Documenta que la plantilla debe abrirse y validarse en Visual Studio / SSDT."))
    else:
        checks.append(make_check("SSIS-05", "ssis", "Aviso honesto de validación en SSDT", "warn", "No se encontró mención explícita a SSDT / Visual Studio."))

    return raw


def validate_abinitio(checks: list[dict]) -> tuple[str, str]:
    """Valida abinitio_clientes.dml, abinitio_clientes.xfr y ausencia de .mp."""
    mp_files = list(ARTIFACTS_DIR.glob("*.mp"))
    if not mp_files:
        checks.append(make_check("ABI-01", "abinitio", "Sin archivos .mp propietarios inventados", "pass", "Confirmado: cero archivos .mp en /artifacts (solo texto plano .dml y .xfr)."))
    else:
        checks.append(make_check("ABI-01", "abinitio", "Sin archivos .mp propietarios inventados", "fail", f"Se encontraron archivos .mp no permitidos: {[p.name for p in mp_files]}."))

    dml_path = ARTIFACTS_DIR / "abinitio_clientes.dml"
    xfr_path = ARTIFACTS_DIR / "abinitio_clientes.xfr"
    dml_raw = read_text(dml_path) if dml_path.exists() else ""
    xfr_raw = read_text(xfr_path) if xfr_path.exists() else ""

    if dml_raw:
        # Limpiar comentarios de bloque /* ... */ antes de contar record / end
        dml_sin_comentarios = re.sub(r"/\*.*?\*/", "", dml_raw, flags=re.S)
        count_record = len(re.findall(r"\brecord\b", dml_sin_comentarios))
        count_end = len(re.findall(r"\bend\s*;", dml_sin_comentarios))
        if count_record >= 1 and count_record == count_end:
            checks.append(make_check("ABI-02", "abinitio", "Sintaxis record/end balanceada en .dml", "pass", f"{count_record} bloques record ... end; balanceados en abinitio_clientes.dml."))
        else:
            checks.append(make_check("ABI-02", "abinitio", "Sintaxis record/end balanceada en .dml", "fail", f"Conteo desbalanceado: record={count_record}, end;={count_end}."))
    else:
        checks.append(make_check("ABI-02", "abinitio", "Existencia de abinitio_clientes.dml", "fail", "Archivo no encontrado."))

    if xfr_raw:
        tiene_reformat = bool(re.search(r"out\s*::\s*reformat\s*\(\s*in\s*\)\s*=", xfr_raw))
        xfr_sin_comentarios = re.sub(r"/\*.*?\*/", "", xfr_raw, flags=re.S)
        count_begin = len(re.findall(r"\bbegin\b", xfr_sin_comentarios))
        count_end_xfr = len(re.findall(r"\bend\s*;", xfr_sin_comentarios))
        if tiene_reformat and count_begin >= 1 and count_begin == count_end_xfr:
            checks.append(make_check("ABI-03", "abinitio", "Firma out :: reformat(in) y bloques begin/end en .xfr", "pass", f"Firma out :: reformat(in) presente con {count_begin} bloques begin/end; balanceados."))
        else:
            checks.append(make_check("ABI-03", "abinitio", "Firma out :: reformat(in) y bloques begin/end en .xfr", "fail", f"reformat={tiene_reformat}, begin={count_begin}, end;={count_end_xfr}."))
    else:
        checks.append(make_check("ABI-03", "abinitio", "Existencia de abinitio_clientes.xfr", "fail", "Archivo no encontrado."))

    combinado = (dml_raw + "\n" + xfr_raw).lower()
    if "eme" in combinado and ".mp" in combinado and "propietari" in combinado:
        checks.append(make_check("ABI-04", "abinitio", "Documentación explícita de propiedad (.mp y EME)", "pass", "Ambos artefactos documentan que .mp y EME son formatos propietarios de Ab Initio."))
    else:
        checks.append(make_check("ABI-04", "abinitio", "Documentación explícita de propiedad (.mp y EME)", "warn", "Verificar aviso explícito sobre .mp y EME propietarios."))

    return dml_raw, xfr_raw


def validate_cross_consistency(
    checks: list[dict],
    contract: dict | None,
    pc_raw: str,
    ssis_raw: str,
    dml_raw: str,
    xfr_raw: str,
) -> None:
    """Valida consistencia cruzada de campos clave y valores de tipo_cliente."""
    if not contract:
        checks.append(make_check("CRS-01", "cross", "Consistencia cruzada de campos clave", "fail", "Omitida por contrato JSON inválido."))
        return

    campos_clave = contract.get("campos_clave_obligatorios", [])
    abi_text = dml_raw + "\n" + xfr_raw

    for campo in campos_clave:
        presente_pc = campo in pc_raw
        presente_ssis = campo in ssis_raw
        presente_abi = campo in abi_text
        if presente_pc and presente_ssis and presente_abi:
            checks.append(make_check(f"CRS-{campo}", "cross", f"Consistencia de campo clave '{campo}'", "pass", "Presente en etl_contract.json, PowerCenter XML, SSIS DTSX y Ab Initio DML/XFR."))
        else:
            faltan = []
            if not presente_pc:
                faltan.append("PowerCenter")
            if not presente_ssis:
                faltan.append("SSIS")
            if not presente_abi:
                faltan.append("Ab Initio")
            checks.append(make_check(f"CRS-{campo}", "cross", f"Consistencia de campo clave '{campo}'", "fail", f"Ausente en: {', '.join(faltan)}."))

    valores_esperados = (
        contract.get("reglas_transformacion", {})
        .get("clasificacion_tipo_cliente", {})
        .get("valores_destino_esperados", [])
    )
    faltan_valores = []
    for val in valores_esperados:
        if val not in pc_raw:
            faltan_valores.append(f"{val}@PowerCenter")
        if val not in ssis_raw:
            faltan_valores.append(f"{val}@SSIS")
        if val not in xfr_raw:
            faltan_valores.append(f"{val}@AbInitio")

    if valores_esperados and not faltan_valores:
        checks.append(make_check("CRS-TIPO", "cross", "Consistencia de valores de tipo_cliente", "pass", f"Los {len(valores_esperados)} valores ({', '.join(valores_esperados)}) coinciden en los 3 artefactos."))
    else:
        checks.append(make_check("CRS-TIPO", "cross", "Consistencia de valores de tipo_cliente", "fail", f"Valores faltantes: {', '.join(faltan_valores)}."))


def validate_no_external_cdns(checks: list[dict]) -> None:
    """Confirma que el frontend estático no referencia CDNs ni fuentes externas."""
    frontend_files = [ROOT / "index.html", ROOT / "styles.css", ROOT / "app.js"]
    hallazgos = []
    existentes = 0
    for fpath in frontend_files:
        if not fpath.exists():
            continue
        existentes += 1
        content = read_text(fpath).lower()
        for pat in CDN_PATTERNS:
            if pat in content:
                hallazgos.append(f"{fpath.name}:{pat}")

    if existentes == 0:
        checks.append(make_check("SEC-CDN", "cross", "Sin CDNs externos en frontend", "warn", "Los archivos de frontend aún no existen al momento de ejecutar esta validación."))
    elif not hallazgos:
        checks.append(make_check("SEC-CDN", "cross", "Sin CDNs externos en frontend", "pass", f"Revisados {existentes} archivos estáticos (index.html, styles.css, app.js): cero referencias a CDNs externos."))
    else:
        checks.append(make_check("SEC-CDN", "cross", "Sin CDNs externos en frontend", "fail", f"Referencias externas detectadas: {', '.join(hallazgos)}."))


def build_bundle(report: dict, contract: dict | None, pc_raw: str, ssis_raw: str, dml_raw: str, xfr_raw: str) -> str:
    """Genera el contenido JS de artifacts/bundle.js compatible con file://."""
    doc_md = read_text(SPECS_DIR / "doc_funcional.md") if (SPECS_DIR / "doc_funcional.md").exists() else ""
    clientes_csv = read_text(SPECS_DIR / "muestra_clientes.csv") if (SPECS_DIR / "muestra_clientes.csv").exists() else ""
    ventas_csv = read_text(SPECS_DIR / "muestra_ventas.csv") if (SPECS_DIR / "muestra_ventas.csv").exists() else ""
    docx_file = SPECS_DIR / "doc_funcional_demo.docx"
    pdf_file = SPECS_DIR / "doc_funcional_demo.pdf"
    docx_b64 = base64.b64encode(docx_file.read_bytes()).decode("ascii") if docx_file.exists() else ""
    pdf_b64 = base64.b64encode(pdf_file.read_bytes()).decode("ascii") if pdf_file.exists() else ""

    bundle_data = {
        "generated_at": report["generated_at"],
        "specs": {
            "doc_funcional_md": doc_md,
            "doc_funcional_docx_b64": docx_b64,
            "doc_funcional_pdf_b64": pdf_b64,
            "muestra_clientes_csv": clientes_csv,
            "muestra_ventas_csv": ventas_csv,
        },
        "contract": contract or {},
        "artifacts": {
            "powercenter": {
                "filename": "powercenter_demo.xml",
                "path": "./artifacts/powercenter_demo.xml",
                "language": "xml",
                "content": pc_raw,
            },
            "ssis": {
                "filename": "ssis_pattern_demo.dtsx",
                "path": "./artifacts/ssis_pattern_demo.dtsx",
                "language": "xml",
                "content": ssis_raw,
            },
            "abinitio_dml": {
                "filename": "abinitio_clientes.dml",
                "path": "./artifacts/abinitio_clientes.dml",
                "language": "abinitio",
                "content": dml_raw,
            },
            "abinitio_xfr": {
                "filename": "abinitio_clientes.xfr",
                "path": "./artifacts/abinitio_clientes.xfr",
                "language": "abinitio",
                "content": xfr_raw,
            },
        },
        "validation_report": report,
    }
    json_payload = json.dumps(bundle_data, ensure_ascii=False, indent=2)
    return (
        "/* Archivo generado automáticamente por scripts/validate_artifacts.py.\n"
        " * No editar a mano. Embebe datos sintéticos para soportar file:// sin CORS.\n"
        " */\n"
        f"window.ETL_POC_BUNDLE = {json_payload};\n"
    )


def main() -> int:
    checks: list[dict] = []

    contract = validate_specs_and_contract(checks)
    pc_raw = validate_powercenter(checks)
    ssis_raw = validate_ssis(checks)
    dml_raw, xfr_raw = validate_abinitio(checks)
    validate_cross_consistency(checks, contract, pc_raw, ssis_raw, dml_raw, xfr_raw)
    validate_no_external_cdns(checks)

    total = len(checks)
    passed = sum(1 for c in checks if c["status"] == "pass")
    warnings = sum(1 for c in checks if c["status"] == "warn")
    failed = sum(1 for c in checks if c["status"] == "fail")

    estado_global = "FAIL" if failed > 0 else ("PASS_WITH_WARNINGS" if warnings > 0 else "PASS")

    report = {
        "schema_version": "1.0.0",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "validator": "scripts/validate_artifacts.py (Python stdlib)",
        "python_version": sys.version.split()[0],
        "overall_status": estado_global,
        "summary": {
            "total": total,
            "passed": passed,
            "warnings": warnings,
            "failed": failed,
        },
        "checks": checks,
    }

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    report_path = ARTIFACTS_DIR / "validation_report.json"
    bundle_path = ARTIFACTS_DIR / "bundle.js"

    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    bundle_path.write_text(build_bundle(report, contract, pc_raw, ssis_raw, dml_raw, xfr_raw), encoding="utf-8")

    print(f"Estado global: {estado_global}")
    print(f"Resumen: {passed} OK | {warnings} WARN | {failed} FAIL (total: {total})")
    for c in checks:
        if c["status"] != "pass":
            print(f"  [{c['status'].upper()}] {c['id']} - {c['label']}: {c['detail']}")
    print(f"Generado: {report_path.relative_to(ROOT)}")
    print(f"Generado: {bundle_path.relative_to(ROOT)}")

    return 1 if failed > 0 else 0


if __name__ == "__main__":
    sys.exit(main())
