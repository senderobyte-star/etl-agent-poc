/* Archivo generado automáticamente por scripts/validate_artifacts.py.
 * No editar a mano. Embebe datos sintéticos para soportar file:// sin CORS.
 */
window.ETL_POC_BUNDLE = {
  "generated_at": "2026-12-26T19:42:10Z",
  "specs": {
    "doc_funcional_md": "# Especificación Funcional: Carga Diaria de Clientes y Ventas\n\n> Documento **100% sintético** y parametrizado. No contiene datos reales ni reglas propietarias de terceros.\n\n## 1. Resumen y objetivo\n- **Proceso**: `carga_diaria_clientes_ventas`\n- **Frecuencia**: Diaria (batch incremental por fecha de lote)\n- **Flujo lógico**: `stg_clientes` + `stg_ventas` → `dim_cliente` / `fact_ventas`\n- **Clave de negocio**: `id_cliente`\n- **Columna de auditoría obligatoria**: `fecha_carga`\n\n## 2. Parámetros de ejecución\n| Parámetro | Tipo | Valor ejemplo | Descripción |\n| :--- | :--- | :--- | :--- |\n| `p_fecha_carga` | `date` / `string(YYYY-MM-DD)` | `2026-12-26` | Fecha lógica del lote ETL asignada a `fecha_carga`. |\n| `p_entorno` | `string` | `DESA` | Entorno de ejecución (`DESA`, `TEST`, `PROD`). |\n| `p_fuente_clientes` | `string` | `stg_clientes` | Tabla/archivo origen de clientes. |\n| `p_fuente_ventas` | `string` | `stg_ventas` | Tabla/archivo origen de ventas. |\n\n## 3. Entidades origen (staging)\n### 3.1 `stg_clientes` (muestra: `specs/muestra_clientes.csv`, 10 filas)\n- `id_cliente`: identificador de negocio (puede llegar con espacios o en minúsculas).\n- `razon_social`: nombre comercial (puede contener espacios extra al inicio/fin o dobles).\n- `segmento_raw`: código crudo de segmento (`EMP`, `Empresa`, `pyme`, `IND`, `VIP`, vacío o desconocido).\n- `pais`: país de residencia fiscal (texto libre con posibles espacios).\n- `email_contacto`: correo sintético de contacto (admite nulos).\n- `fecha_alta`: fecha de alta en formato `YYYY-MM-DD`.\n- `activo`: indicador (`S`, `N` o vacío).\n\n### 3.2 `stg_ventas` (muestra: `specs/muestra_ventas.csv`, 15 filas)\n- `id_venta`: identificador único de operación sintética.\n- `id_cliente`: referencia a la clave de negocio de cliente (puede llegar con espacios o en minúsculas).\n- `fecha_venta`: fecha de la transacción (`YYYY-MM-DD`).\n- `producto_codigo`: código de SKU sintético.\n- `cantidad`: unidades vendidas (entero positivo).\n- `monto_unitario`: importe unitario decimal (puede llegar vacío en operaciones `PENDIENTE`).\n- `moneda`: código ISO ficticio/estándar (`ARS`, `USD`).\n- `estado`: estado comercial (`CONFIRMADA`, `PENDIENTE`, `ANULADA`).\n\n## 4. Entidades destino (Data Warehouse)\n### 4.1 `dim_cliente`\n- `id_cliente` *(PK / clave de negocio)*: `UPPER(TRIM(id_cliente))`\n- `razon_social`: limpieza de espacios extremos y colapso de espacios dobles internos; si es nulo/vacío → `'SIN INFORMACION'`\n- `tipo_cliente`: derivación normalizada desde `segmento_raw`\n- `pais`: `UPPER(TRIM(pais))`; si es nulo/vacío → `'NO_INFORMADO'`\n- `email_contacto`: `LOWER(TRIM(email_contacto))`; si es nulo/vacío → `NULL` (sin invención)\n- `fecha_alta`: fecha de alta original validada (`YYYY-MM-DD`)\n- `es_activo`: `1` si `UPPER(TRIM(activo)) = 'S'`, en caso contrario `0`\n- `fecha_carga`: valor del parámetro `p_fecha_carga`\n\n### 4.2 `fact_ventas`\n- `id_venta` *(PK técnica de operación)*: `UPPER(TRIM(id_venta))`\n- `id_cliente` *(FK lógica a `dim_cliente`)*: `UPPER(TRIM(id_cliente))`\n- `fecha_venta`: fecha original de la transacción (`YYYY-MM-DD`)\n- `producto_codigo`: `UPPER(TRIM(producto_codigo))`\n- `cantidad`: entero >= 0 (si nulo → `0`)\n- `monto_unitario`: decimal (si nulo → `0.00`, registrando advertencia de calidad)\n- `monto_total`: `cantidad * monto_unitario`\n- `moneda`: `UPPER(TRIM(moneda))`\n- `estado`: `UPPER(TRIM(estado))`\n- `fecha_carga`: valor del parámetro `p_fecha_carga`\n\n## 5. Regla de negocio: `tipo_cliente`\nSe evalúa `segmento_norm = UPPER(TRIM(segmento_raw))`:\n| Valor normalizado (`segmento_norm`) | Resultado (`tipo_cliente`) |\n| :--- | :--- |\n| `'EMP'`, `'EMPRESA'`, `'CORP'` | `'CORPORATIVO'` |\n| `'PYME'` | `'PYME'` |\n| `'IND'`, `'INDIVIDUAL'` | `'MINORISTA'` |\n| `'VIP'` | `'PREFERENCIAL'` |\n| `NULL`, `''`, o cualquier otro valor | `'NO_CLASIFICADO'` |\n\n## 6. Reglas de calidad y auditoría\n1. Toda fila en `dim_cliente` y `fact_ventas` debe incluir `fecha_carga` no nula igual a `p_fecha_carga`.\n2. Ningún `id_cliente` normalizado puede quedar vacío tras limpieza.\n3. Toda venta en `stg_ventas` debe vincularse por `id_cliente` normalizado con `dim_cliente`.\n4. Si `monto_unitario` llega vacío/nulo en `stg_ventas`, el proceso debe emitir una **advertencia de calidad** y no descartar silenciosamente el registro.\n5. Los artefactos generados se validan de forma determinística con `scripts/validate_artifacts.py` antes de integrarse en Git.\n",
    "doc_funcional_docx_b64": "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",
    "doc_funcional_pdf_b64": "JVBERi0xLjQKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFsgNSAwIFIgXSAvQ291bnQgMSA+PgplbmRvYmoKMyAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhLUJvbGQgL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcgPj4KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSAzIDAgUiAvRjIgNCAwIFIgPj4gPj4gL0NvbnRlbnRzIDYgMCBSID4+CmVuZG9iago2IDAgb2JqCjw8IC9MZW5ndGggNDU4NyA+PgpzdHJlYW0KQlQgL0YyIDE1IFRmIDUwIDc4OCBUZCAoRXNwZWNpZmljYWNp824gRnVuY2lvbmFsOiBDYXJnYSBEaWFyaWEgZGUgQ2xpZW50ZXMgeSBWZW50YXMpIFRqIEVUCjAuNiB3IDAuMjUgMC4zIDAuMzggUkcgNTAgNzgxIG0gNTQ1IDc4MSBsIFMKQlQgL0YyIDkgVGYgNTAgNzY0IFRkIChQb0Mgc2ludOl0aWNhIHYxLjAgIHwgIFNpbiBkYXRvcyByZWFsZXMgbmkgY3JlZGVuY2lhbGVzICB8ICBMb3RlIGJhc2U6IDIwMjYtMTItMjYpIFRqIEVUCkJUIC9GMiAxMSBUZiA1MCA3MzMgVGQgKDEuIFJlc3VtZW4geSBvYmpldGl2bykgVGogRVQKQlQgL0YxIDkgVGYgNTAgNzE3IFRkIChEb2N1bWVudG8gMTAwJSBzaW506XRpY28geSBwYXJhbWV0cml6YWRvLiBObyBjb250aWVuZSBkYXRvcyByZWFsZXMsIHBlcnNvbmFsZXMgbmkgZGUpIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDcwNCBUZCAoICB0ZXJjZXJvcy4pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDY5MSBUZCAoUHJvY2VzbzogY2FyZ2FfZGlhcmlhX2NsaWVudGVzX3ZlbnRhcykgVGogRVQKQlQgL0YxIDkgVGYgNTAgNjc4IFRkIChGcmVjdWVuY2lhOiBEaWFyaWEgXChiYXRjaCBpbmNyZW1lbnRhbCBwb3IgZmVjaGEgZGUgbG90ZVwpKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA2NjUgVGQgKEZsdWpvIGzzZ2ljbzogc3RnX2NsaWVudGVzICsgc3RnX3ZlbnRhcyAtPiBkaW1fY2xpZW50ZSAvIGZhY3RfdmVudGFzKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA2NTIgVGQgKENsYXZlIGRlIG5lZ29jaW86IGlkX2NsaWVudGUgfCBDb2x1bW5hIGRlIGF1ZGl0b3LtYSBvYmxpZ2F0b3JpYTogZmVjaGFfY2FyZ2EpIFRqIEVUCkJUIC9GMiAxMSBUZiA1MCA2MzEgVGQgKDIuIFBhcuFtZXRyb3MgZGUgZWplY3VjafNuKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA2MTUgVGQgKHBfZmVjaGFfY2FyZ2EgXChkYXRlIFlZWVktTU0tREQsIGVqZW1wbG86IDIwMjYtMTItMjZcKTogZmVjaGEgbPNnaWNhIGRlbCBsb3RlIEVUTCBhc2lnbmFkYSkgVGogRVQKQlQgL0YxIDkgVGYgNTAgNjAyIFRkICggIGEgZmVjaGFfY2FyZ2EuKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA1ODkgVGQgKHBfZW50b3JubyBcKHN0cmluZywgZWplbXBsbzogREVTQVwpOiBlbnRvcm5vIGRlIGVqZWN1Y2nzbiBcKERFU0EsIFRFU1QsIFBST0RcKS4pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDU3NiBUZCAocF9mdWVudGVfY2xpZW50ZXMgXChzdHJpbmcsIGVqZW1wbG86IHN0Z19jbGllbnRlc1wpOiB0YWJsYS9hcmNoaXZvIG9yaWdlbiBkZSBjbGllbnRlcy4pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDU2MyBUZCAocF9mdWVudGVfdmVudGFzIFwoc3RyaW5nLCBlamVtcGxvOiBzdGdfdmVudGFzXCk6IHRhYmxhL2FyY2hpdm8gb3JpZ2VuIGRlIHZlbnRhcy4pIFRqIEVUCkJUIC9GMiAxMSBUZiA1MCA1NDIgVGQgKDMuIEVudGlkYWRlcyBvcmlnZW4gXChzdGFnaW5nXCkpIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDUyNiBUZCAoc3RnX2NsaWVudGVzIFwobXVlc3RyYV9jbGllbnRlcy5jc3YsIDEwIGZpbGFzXCk6IGlkX2NsaWVudGUsIHJhem9uX3NvY2lhbCwgc2VnbWVudG9fcmF3LCkgVGogRVQKQlQgL0YxIDkgVGYgNTAgNTEzIFRkICggIHBhaXMsIGVtYWlsX2NvbnRhY3RvLCBmZWNoYV9hbHRhLCBhY3Rpdm8uKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA1MDAgVGQgKENhc29zIGJvcmRlIGVuIGNsaWVudGVzOiBlc3BhY2lvcyBleHRyYSBhbCBpbmljaW8vZmluIHkgZG9ibGVzIGludGVybm9zLCBtaW76c2N1bGFzIGVuKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA0ODcgVGQgKCAgaWRfY2xpZW50ZSB5IHNlZ21lbnRvX3JhdywgdmFsb3JlcyB2YWPtb3MvbnVsb3MgeSBzZWdtZW50byBkZXNjb25vY2lkby4pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDQ3NCBUZCAoc3RnX3ZlbnRhcyBcKG11ZXN0cmFfdmVudGFzLmNzdiwgMTUgZmlsYXNcKTogaWRfdmVudGEsIGlkX2NsaWVudGUsIGZlY2hhX3ZlbnRhLCkgVGogRVQKQlQgL0YxIDkgVGYgNTAgNDYxIFRkICggIHByb2R1Y3RvX2NvZGlnbywgY2FudGlkYWQsIG1vbnRvX3VuaXRhcmlvLCBtb25lZGEsIGVzdGFkby4pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDQ0OCBUZCAoQ2Fzb3MgYm9yZGUgZW4gdmVudGFzOiBlc3BhY2lvcyB5IG1pbvpzY3VsYXMgZW4gaWRfY2xpZW50ZSwgbW9uZWRhcyBBUlMvVVNELCBlc3RhZG9zKSBUaiBFVApCVCAvRjEgOSBUZiA1MCA0MzUgVGQgKCAgQ09ORklSTUFEQS9QRU5ESUVOVEUvQU5VTEFEQSB5IHZlbnRhIFZUQS0xMDA5IGNvbiBtb250b191bml0YXJpbyB2YWPtby4pIFRqIEVUCkJUIC9GMiAxMSBUZiA1MCA0MTQgVGQgKDQuIEVudGlkYWRlcyBkZXN0aW5vIFwoRGF0YSBXYXJlaG91c2VcKSkgVGogRVQKQlQgL0YxIDkgVGYgNTAgMzk4IFRkIChkaW1fY2xpZW50ZTogaWRfY2xpZW50ZSA9IFVQUEVSXChUUklNXChpZF9jbGllbnRlXClcKTsgcmF6b25fc29jaWFsIHNpbiBlc3BhY2lvcyBkb2JsZXMpIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDM4NSBUZCAoICBcKG51bG8gLT4gJ1NJTiBJTkZPUk1BQ0lPTidcKTsgdGlwb19jbGllbnRlIGRlcml2YWRvOyBwYWlzID0gVVBQRVJcKFRSSU1cKENPQUxFU0NFXChwYWlzLCkgVGogRVQKQlQgL0YxIDkgVGYgNTAgMzcyIFRkICggICdOT19JTkZPUk1BRE8nXClcKVwpOyBlbWFpbF9jb250YWN0byBlbiBtaW76c2N1bGFzIFwodmFj7W8gLT4gTlVMTFwpOyBmZWNoYV9hbHRhIHZhbGlkYWRhOykgVGogRVQKQlQgL0YxIDkgVGYgNTAgMzU5IFRkICggIGVzX2FjdGl2byBcKFMtPjEsIG90cm8tPjBcKTsgZmVjaGFfY2FyZ2EgPSBwX2ZlY2hhX2NhcmdhLikgVGogRVQKQlQgL0YxIDkgVGYgNTAgMzQ2IFRkIChmYWN0X3ZlbnRhczogaWRfdmVudGEgeSBpZF9jbGllbnRlIG5vcm1hbGl6YWRvczsgZmVjaGFfdmVudGE7IHByb2R1Y3RvX2NvZGlnbyBlbikgVGogRVQKQlQgL0YxIDkgVGYgNTAgMzMzIFRkICggIG1hefpzY3VsYXM7IGNhbnRpZGFkIFwobnVsbyAtPiAwXCk7IG1vbnRvX3VuaXRhcmlvIFwobnVsbyAtPiAwLjAwIGNvbiBhZHZlcnRlbmNpYVwpOykgVGogRVQKQlQgL0YxIDkgVGYgNTAgMzIwIFRkICggIG1vbnRvX3RvdGFsID0gY2FudGlkYWQgKiBtb250b191bml0YXJpbzsgbW9uZWRhIHkgZXN0YWRvIGVuIG1hefpzY3VsYXM7IGZlY2hhX2NhcmdhID0pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDMwNyBUZCAoICBwX2ZlY2hhX2NhcmdhLikgVGogRVQKQlQgL0YyIDExIFRmIDUwIDI4NiBUZCAoNS4gUmVnbGEgZGUgbmVnb2NpbzogdGlwb19jbGllbnRlKSBUaiBFVApCVCAvRjEgOSBUZiA1MCAyNzAgVGQgKEV2YWx1YWNp824gc29icmUgc2VnbWVudG9fbm9ybSA9IFVQUEVSXChUUklNXChzZWdtZW50b19yYXdcKVwpOikgVGogRVQKQlQgL0YxIDkgVGYgNTAgMjU3IFRkICgtIEVNUCwgRU1QUkVTQSwgQ09SUCAtPiBDT1JQT1JBVElWTykgVGogRVQKQlQgL0YxIDkgVGYgNTAgMjQ0IFRkICgtIFBZTUUgLT4gUFlNRSkgVGogRVQKQlQgL0YxIDkgVGYgNTAgMjMxIFRkICgtIElORCwgSU5ESVZJRFVBTCAtPiBNSU5PUklTVEEpIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDIxOCBUZCAoLSBWSVAgLT4gUFJFRkVSRU5DSUFMKSBUaiBFVApCVCAvRjEgOSBUZiA1MCAyMDUgVGQgKC0gTlVMTCwgdmFj7W8gbyBjdWFscXVpZXIgb3RybyB2YWxvciAtPiBOT19DTEFTSUZJQ0FETykgVGogRVQKQlQgL0YyIDExIFRmIDUwIDE4NCBUZCAoNi4gUmVnbGFzIGRlIGNhbGlkYWQgeSBhdWRpdG9y7WEpIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDE2OCBUZCAoUUMtMDE6IGlkX2NsaWVudGUgbm9ybWFsaXphZG8gbm8gcHVlZGUgcXVlZGFyIG51bG8gbmkgdmFj7W8uKSBUaiBFVApCVCAvRjEgOSBUZiA1MCAxNTUgVGQgKFFDLTAyOiBmZWNoYV9jYXJnYSBvYmxpZ2F0b3JpYSBlIGlndWFsIGEgcF9mZWNoYV9jYXJnYSBlbiBkaW1fY2xpZW50ZSB5IGZhY3RfdmVudGFzLikgVGogRVQKQlQgL0YxIDkgVGYgNTAgMTQyIFRkIChRQy0wMzogaW50ZWdyaWRhZCByZWZlcmVuY2lhbCBs82dpY2EgZGUgaWRfY2xpZW50ZSBlbnRyZSBzdGdfdmVudGFzIHkgc3RnX2NsaWVudGVzLikgVGogRVQKQlQgL0YxIDkgVGYgNTAgMTI5IFRkIChRQy0wNDogZW1pdGlyIGFkdmVydGVuY2lhIHNpIG1vbnRvX3VuaXRhcmlvIGxsZWdhIG51bG8gbyB2YWPtbyBlbiBzdGdfdmVudGFzIFwobm8pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDExNiBUZCAoICBkZXNjYXJ0YXIgc2lsZW5jaW9zYW1lbnRlXCkuKSBUaiBFVApCVCAvRjEgOSBUZiA1MCAxMDMgVGQgKE5vdGEgZGUgaG9uZXN0aWRhZCB06WNuaWNhOiB2YWxpZGFyIFBvd2VyQ2VudGVyIGNvbnRyYSBwb3dybWFydC5kdGQgZW4gcHJvZHVjY2nzbiwgU1NJUykgVGogRVQKQlQgL0YxIDkgVGYgNTAgOTAgVGQgKCAgZW4gVmlzdWFsIFN0dWRpby9TU0RUIHkgdXNhciBzb2xvIHRleHRvIHBsYW5vIC5kbWwvLnhmciBwYXJhIEFiIEluaXRpbyBcKC5tcCB5IEVNRSBzb24pIFRqIEVUCkJUIC9GMSA5IFRmIDUwIDc3IFRkICggIHByb3BpZXRhcmlvc1wpLikgVGogRVQKQlQgL0YxIDggVGYgNTAgMzIgVGQgKFBvQyBFVEwgRXN04XRpY2EgXCgxMDAlIHNpbnTpdGljb1wpIJcgUOFnaW5hIDEgZGUgMSkgVGogRVQKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDA2NCAwMDAwMCBuIAowMDAwMDAwMTIzIDAwMDAwIG4gCjAwMDAwMDAyMjAgMDAwMDAgbiAKMDAwMDAwMDMyMiAwMDAwMCBuIAowMDAwMDAwNDU4IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNyAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNTA5NgolJUVPRgo=",
    "muestra_clientes_csv": "id_cliente,razon_social,segmento_raw,pais,email_contacto,fecha_alta,activo\nCLI-001,Comercial Sur Demo SRL,EMP,Argentina,contacto@comercialsur.example,2024-01-15,S\n  CLI-002  ,\"  Estudio   Norte Demo SA \",Empresa,  argentina ,admin@estudionorte.example,2024-03-08,S\nCLI-003,Taller del Valle,pyme,Chile,,2024-05-20,S\nCLI-004,Lucia Fernandez Demo,IND,Uruguay,lucia.demo@correo.example,2024-07-02,S\ncli-005,Distribuidora   Oeste,VIP,Argentina,ventas@distoeste.example,2024-08-19,S\nCLI-006,,OTRO,Paraguay,sin.nombre@correo.example,2024-09-10,N\nCLI-007,Insumos Austral SA,  pyme  ,Argentina,,2024-11-01,S\nCLI-008,Cafe Central Demo,,Chile,hola@cafecentral.example,2025-02-14,\nCLI-009,Grupo Andino Ficticio,CORP,Peru,  CONTACTO@ANDINO.EXAMPLE ,2025-04-28,S\nCLI-010,Mateo Rios Demo,individual,Uruguay,mateo.demo@correo.example,2025-06-30,N\n",
    "muestra_ventas_csv": "id_venta,id_cliente,fecha_venta,producto_codigo,cantidad,monto_unitario,moneda,estado\nVTA-1001,CLI-001,2026-12-20,SKU-A10,5,12500.50,ARS,CONFIRMADA\nVTA-1002,  CLI-002  ,2026-12-20,SKU-B20,2,45000.00,ARS,CONFIRMADA\nVTA-1003,CLI-003,2026-12-21,SKU-C30,10,3200.00,ARS,CONFIRMADA\nVTA-1004,CLI-004,2026-12-21,SKU-A10,1,12500.50,ARS,CONFIRMADA\nVTA-1005,cli-005,2026-12-22,SKU-D40,4,180.00,USD,CONFIRMADA\nVTA-1006,CLI-001,2026-12-22,SKU-B20,3,45000.00,ARS,CONFIRMADA\nVTA-1007,CLI-006,2026-12-23,SKU-E50,1,8900.00,ARS,ANULADA\nVTA-1008,CLI-007,2026-12-23,SKU-C30,6,3200.00,ARS,CONFIRMADA\nVTA-1009,CLI-008,2026-12-24,SKU-A10,2,,ARS,PENDIENTE\nVTA-1010,CLI-009,2026-12-24,SKU-D40,12,175.50,USD,CONFIRMADA\nVTA-1011,CLI-010,2026-12-25,SKU-E50,1,8900.00,ARS,ANULADA\nVTA-1012,CLI-002,2026-12-25,SKU-A10,8,12500.50,ARS,CONFIRMADA\nVTA-1013,CLI-005,2026-12-25,SKU-B20,2,95.00,USD,CONFIRMADA\nVTA-1014,CLI-003,2026-12-26,SKU-D40,3,180.00,USD,CONFIRMADA\nVTA-1015,CLI-007,2026-12-26,SKU-C30,5,3200.00,ARS,PENDIENTE\n"
  },
  "contract": {
    "schema_version": "1.0.0",
    "poc_notice": "Contrato sintético de demostración. Cero datos reales, cero credenciales.",
    "pipeline": {
      "id": "carga_diaria_clientes_ventas",
      "nombre": "Carga diaria de clientes y ventas",
      "frecuencia": "DIARIA",
      "patron_arquitectura": "Staging -> Limpieza/Clasificación -> Dimensión + Hechos con Auditoría",
      "clave_negocio": "id_cliente",
      "columna_auditoria": "fecha_carga",
      "origen_spec": "./specs/doc_funcional.md",
      "muestras": {
        "clientes": "./specs/muestra_clientes.csv",
        "ventas": "./specs/muestra_ventas.csv"
      }
    },
    "parametros": [
      {
        "nombre": "p_fecha_carga",
        "tipo": "string",
        "formato": "YYYY-MM-DD",
        "valor_ejemplo": "2026-12-26",
        "descripcion": "Fecha lógica del lote ETL asignada a fecha_carga."
      },
      {
        "nombre": "p_entorno",
        "tipo": "string",
        "valores_permitidos": [
          "DESA",
          "TEST",
          "PROD"
        ],
        "valor_ejemplo": "DESA",
        "descripcion": "Entorno lógico de ejecución."
      },
      {
        "nombre": "p_fuente_clientes",
        "tipo": "string",
        "valor_ejemplo": "stg_clientes",
        "descripcion": "Entidad staging de clientes."
      },
      {
        "nombre": "p_fuente_ventas",
        "tipo": "string",
        "valor_ejemplo": "stg_ventas",
        "descripcion": "Entidad staging de ventas."
      }
    ],
    "campos_clave_obligatorios": [
      "id_cliente",
      "tipo_cliente",
      "fecha_carga"
    ],
    "entidades": {
      "origen": [
        {
          "nombre": "stg_clientes",
          "filas_muestra": 10,
          "columnas": [
            {
              "nombre": "id_cliente",
              "tipo": "string",
              "nullable": false
            },
            {
              "nombre": "razon_social",
              "tipo": "string",
              "nullable": true
            },
            {
              "nombre": "segmento_raw",
              "tipo": "string",
              "nullable": true
            },
            {
              "nombre": "pais",
              "tipo": "string",
              "nullable": true
            },
            {
              "nombre": "email_contacto",
              "tipo": "string",
              "nullable": true
            },
            {
              "nombre": "fecha_alta",
              "tipo": "date",
              "nullable": true
            },
            {
              "nombre": "activo",
              "tipo": "string",
              "nullable": true
            }
          ]
        },
        {
          "nombre": "stg_ventas",
          "filas_muestra": 15,
          "columnas": [
            {
              "nombre": "id_venta",
              "tipo": "string",
              "nullable": false
            },
            {
              "nombre": "id_cliente",
              "tipo": "string",
              "nullable": false
            },
            {
              "nombre": "fecha_venta",
              "tipo": "date",
              "nullable": false
            },
            {
              "nombre": "producto_codigo",
              "tipo": "string",
              "nullable": false
            },
            {
              "nombre": "cantidad",
              "tipo": "integer",
              "nullable": true
            },
            {
              "nombre": "monto_unitario",
              "tipo": "decimal",
              "nullable": true
            },
            {
              "nombre": "moneda",
              "tipo": "string",
              "nullable": false
            },
            {
              "nombre": "estado",
              "tipo": "string",
              "nullable": false
            }
          ]
        }
      ],
      "destino": [
        {
          "nombre": "dim_cliente",
          "tipo": "dimension",
          "clave_negocio": [
            "id_cliente"
          ],
          "columnas": [
            {
              "nombre": "id_cliente",
              "tipo": "string",
              "regla": "UPPER(TRIM(id_cliente))"
            },
            {
              "nombre": "razon_social",
              "tipo": "string",
              "regla": "NORMALIZAR_ESPACIOS_COALESCE('SIN INFORMACION')"
            },
            {
              "nombre": "tipo_cliente",
              "tipo": "string",
              "regla": "MAPEO_SEGMENTO_TIPO_CLIENTE"
            },
            {
              "nombre": "pais",
              "tipo": "string",
              "regla": "UPPER(TRIM(COALESCE(pais, 'NO_INFORMADO')))"
            },
            {
              "nombre": "email_contacto",
              "tipo": "string",
              "regla": "LOWER(TRIM(NULLIF(email_contacto, '')))"
            },
            {
              "nombre": "fecha_alta",
              "tipo": "date",
              "regla": "DIRECTO_VALIDADO"
            },
            {
              "nombre": "es_activo",
              "tipo": "integer",
              "regla": "CASE WHEN UPPER(TRIM(activo)) = 'S' THEN 1 ELSE 0 END"
            },
            {
              "nombre": "fecha_carga",
              "tipo": "date",
              "regla": "PARAM(p_fecha_carga)"
            }
          ]
        },
        {
          "nombre": "fact_ventas",
          "tipo": "hechos",
          "clave_negocio": [
            "id_venta"
          ],
          "referencia_cliente": "id_cliente",
          "columnas": [
            {
              "nombre": "id_venta",
              "tipo": "string",
              "regla": "UPPER(TRIM(id_venta))"
            },
            {
              "nombre": "id_cliente",
              "tipo": "string",
              "regla": "UPPER(TRIM(id_cliente))"
            },
            {
              "nombre": "fecha_venta",
              "tipo": "date",
              "regla": "DIRECTO_VALIDADO"
            },
            {
              "nombre": "producto_codigo",
              "tipo": "string",
              "regla": "UPPER(TRIM(producto_codigo))"
            },
            {
              "nombre": "cantidad",
              "tipo": "integer",
              "regla": "COALESCE(cantidad, 0)"
            },
            {
              "nombre": "monto_unitario",
              "tipo": "decimal",
              "regla": "COALESCE(monto_unitario, 0.00)"
            },
            {
              "nombre": "monto_total",
              "tipo": "decimal",
              "regla": "COALESCE(cantidad, 0) * COALESCE(monto_unitario, 0.00)"
            },
            {
              "nombre": "moneda",
              "tipo": "string",
              "regla": "UPPER(TRIM(moneda))"
            },
            {
              "nombre": "estado",
              "tipo": "string",
              "regla": "UPPER(TRIM(estado))"
            },
            {
              "nombre": "fecha_carga",
              "tipo": "date",
              "regla": "PARAM(p_fecha_carga)"
            }
          ]
        }
      ]
    },
    "reglas_transformacion": {
      "limpieza_espacios_nulos": {
        "id_cliente": "TRIM + UPPER; obligatorio no vacío",
        "razon_social": "TRIM + colapsar espacios dobles; nulo/vacío -> 'SIN INFORMACION'",
        "pais": "TRIM + UPPER; nulo/vacío -> 'NO_INFORMADO'",
        "email_contacto": "TRIM + LOWER; nulo/vacío -> NULL"
      },
      "clasificacion_tipo_cliente": {
        "campo_origen": "segmento_raw",
        "campo_destino": "tipo_cliente",
        "normalizacion": "UPPER(TRIM(segmento_raw))",
        "mapa": {
          "EMP": "CORPORATIVO",
          "EMPRESA": "CORPORATIVO",
          "CORP": "CORPORATIVO",
          "PYME": "PYME",
          "IND": "MINORISTA",
          "INDIVIDUAL": "MINORISTA",
          "VIP": "PREFERENCIAL"
        },
        "default": "NO_CLASIFICADO",
        "valores_destino_esperados": [
          "CORPORATIVO",
          "PYME",
          "MINORISTA",
          "PREFERENCIAL",
          "NO_CLASIFICADO"
        ]
      },
      "auditoria": {
        "columna": "fecha_carga",
        "fuente": "p_fecha_carga",
        "obligatoria_en": [
          "dim_cliente",
          "fact_ventas"
        ]
      }
    },
    "reglas_calidad": [
      {
        "id": "QC-01",
        "descripcion": "id_cliente normalizado no puede ser nulo ni vacío."
      },
      {
        "id": "QC-02",
        "descripcion": "fecha_carga obligatoria e igual a p_fecha_carga en dim_cliente y fact_ventas."
      },
      {
        "id": "QC-03",
        "descripcion": "Integridad referencial lógica de id_cliente entre stg_ventas y stg_clientes."
      },
      {
        "id": "QC-04",
        "descripcion": "Emitir advertencia si monto_unitario llega nulo o vacío en stg_ventas."
      }
    ],
    "perfiles_salida": {
      "powercenter": {
        "etiqueta": "Informatica PowerCenter (.xml)",
        "archivos": [
          "./artifacts/powercenter_demo.xml"
        ],
        "patron_aplicado": "Mapping estructural: SQ -> EXP (limpieza/tipo_cliente/auditoría) -> LKP -> TARGET",
        "limite_honesto": "PoC estructural sintética. En producción debe validarse e importarse contra el powrmart.dtd del entorno licenciado de Informatica PowerCenter."
      },
      "ssis": {
        "etiqueta": "Microsoft SSIS (.dtsx)",
        "archivos": [
          "./artifacts/ssis_pattern_demo.dtsx"
        ],
        "patron_aplicado": "Plantilla PackageFormatVersion 8 con Variables, Connection Manager sintético, GUIDs únicos y 2 Data Flow Tasks + auditoría SQL",
        "limite_honesto": "Plantilla base parametrizada para versionar en Git. Requiere apertura, enlace de metadatos y validación real en Visual Studio / SSDT."
      },
      "abinitio": {
        "etiqueta": "Ab Initio (.dml / .xfr)",
        "archivos": [
          "./artifacts/abinitio_clientes.dml",
          "./artifacts/abinitio_clientes.xfr"
        ],
        "patron_aplicado": "Definición de esquema record/end (.dml) + transformación declarativa out :: reformat(in) (.xfr) en texto plano",
        "limite_honesto": "Solo se incluyen .dml y .xfr en texto plano. Los grafos .mp y el repositorio EME son formatos propietarios de Ab Initio y no se simulan ni se inventa XML propietario."
      }
    }
  },
  "artifacts": {
    "powercenter": {
      "filename": "powercenter_demo.xml",
      "path": "./artifacts/powercenter_demo.xml",
      "language": "xml",
      "content": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!--\n  PoC estructural sintética para Informatica PowerCenter.\n  ADVERTENCIA: Este XML NO fue exportado desde un repositorio licenciado ni incluye credenciales.\n  En un entorno productivo DEBE validarse contra el archivo powrmart.dtd oficial del entorno licenciado.\n  Contrato origen: ./contracts/etl_contract.json\n  Flujo: stg_clientes + stg_ventas -> dim_cliente / fact_ventas\n-->\n<POWERMART CREATION_DATE=\"2026-12-26 12:00:00\" REPOSITORY_VERSION=\"187.96\">\n  <REPOSITORY NAME=\"REPO_DW_SINTETICO\" VERSION=\"187\" CODEPAGE=\"UTF-8\" DATABASETYPE=\"PostgreSQL\">\n    <FOLDER NAME=\"FLD_POC_CLIENTES_VENTAS\" GROUP=\"etl_demo\" OWNER=\"poc_sintetico\" SHARED=\"NOTSHARED\" DESCRIPTION=\"PoC estructural sintética (validar contra powrmart.dtd en producción)\">\n\n      <!-- Orígenes sintéticos (Staging) -->\n      <SOURCE NAME=\"stg_clientes\" DATABASETYPE=\"PostgreSQL\" DBDNAME=\"DB_STG_SINTETICO\" DESCRIPTION=\"Staging de clientes sintéticos\">\n        <SOURCEFIELD NAME=\"id_cliente\" DATATYPE=\"varchar\" PRECISION=\"32\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n        <SOURCEFIELD NAME=\"razon_social\" DATATYPE=\"varchar\" PRECISION=\"150\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"segmento_raw\" DATATYPE=\"varchar\" PRECISION=\"40\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"pais\" DATATYPE=\"varchar\" PRECISION=\"60\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"email_contacto\" DATATYPE=\"varchar\" PRECISION=\"120\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"fecha_alta\" DATATYPE=\"date\" PRECISION=\"10\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"activo\" DATATYPE=\"varchar\" PRECISION=\"4\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n      </SOURCE>\n\n      <SOURCE NAME=\"stg_ventas\" DATABASETYPE=\"PostgreSQL\" DBDNAME=\"DB_STG_SINTETICO\" DESCRIPTION=\"Staging de ventas sintéticas\">\n        <SOURCEFIELD NAME=\"id_venta\" DATATYPE=\"varchar\" PRECISION=\"32\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n        <SOURCEFIELD NAME=\"id_cliente\" DATATYPE=\"varchar\" PRECISION=\"32\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n        <SOURCEFIELD NAME=\"fecha_venta\" DATATYPE=\"date\" PRECISION=\"10\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n        <SOURCEFIELD NAME=\"producto_codigo\" DATATYPE=\"varchar\" PRECISION=\"40\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n        <SOURCEFIELD NAME=\"cantidad\" DATATYPE=\"integer\" PRECISION=\"10\" SCALE=\"0\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"monto_unitario\" DATATYPE=\"decimal\" PRECISION=\"18\" SCALE=\"2\" NULLABLE=\"NULL\"/>\n        <SOURCEFIELD NAME=\"moneda\" DATATYPE=\"varchar\" PRECISION=\"8\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n        <SOURCEFIELD NAME=\"estado\" DATATYPE=\"varchar\" PRECISION=\"24\" SCALE=\"0\" NULLABLE=\"NOTNULL\"/>\n      </SOURCE>\n\n      <!-- Destinos sintéticos (Data Warehouse) -->\n      <TARGET NAME=\"dim_cliente\" DATABASETYPE=\"PostgreSQL\" DESCRIPTION=\"Dimensión de clientes sintéticos\">\n        <TARGETFIELD NAME=\"id_cliente\" DATATYPE=\"varchar\" PRECISION=\"32\" SCALE=\"0\" KEYTYPE=\"PRIMARY KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"razon_social\" DATATYPE=\"varchar\" PRECISION=\"150\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"tipo_cliente\" DATATYPE=\"varchar\" PRECISION=\"30\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"pais\" DATATYPE=\"varchar\" PRECISION=\"60\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"email_contacto\" DATATYPE=\"varchar\" PRECISION=\"120\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NULL\"/>\n        <TARGETFIELD NAME=\"fecha_alta\" DATATYPE=\"date\" PRECISION=\"10\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NULL\"/>\n        <TARGETFIELD NAME=\"es_activo\" DATATYPE=\"integer\" PRECISION=\"1\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"fecha_carga\" DATATYPE=\"date\" PRECISION=\"10\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n      </TARGET>\n\n      <TARGET NAME=\"fact_ventas\" DATABASETYPE=\"PostgreSQL\" DESCRIPTION=\"Tabla de hechos de ventas sintéticas\">\n        <TARGETFIELD NAME=\"id_venta\" DATATYPE=\"varchar\" PRECISION=\"32\" SCALE=\"0\" KEYTYPE=\"PRIMARY KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"id_cliente\" DATATYPE=\"varchar\" PRECISION=\"32\" SCALE=\"0\" KEYTYPE=\"FOREIGN KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"fecha_venta\" DATATYPE=\"date\" PRECISION=\"10\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"producto_codigo\" DATATYPE=\"varchar\" PRECISION=\"40\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"cantidad\" DATATYPE=\"integer\" PRECISION=\"10\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"monto_unitario\" DATATYPE=\"decimal\" PRECISION=\"18\" SCALE=\"2\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"monto_total\" DATATYPE=\"decimal\" PRECISION=\"18\" SCALE=\"2\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"moneda\" DATATYPE=\"varchar\" PRECISION=\"8\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"estado\" DATATYPE=\"varchar\" PRECISION=\"24\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n        <TARGETFIELD NAME=\"fecha_carga\" DATATYPE=\"date\" PRECISION=\"10\" SCALE=\"0\" KEYTYPE=\"NOT A KEY\" NULLABLE=\"NOTNULL\"/>\n      </TARGET>\n\n      <!-- Mapping principal -->\n      <MAPPING NAME=\"m_carga_clientes_ventas\" DESCRIPTION=\"Carga diaria sintética stg_clientes + stg_ventas -> dim_cliente / fact_ventas\" ISVALID=\"YES\">\n        <MAPPINGVARIABLE NAME=\"$$p_fecha_carga\" DATATYPE=\"string\" PRECISION=\"10\" DEFAULTVALUE=\"2026-12-26\" ISPARAM=\"YES\"/>\n        <MAPPINGVARIABLE NAME=\"$$p_entorno\" DATATYPE=\"string\" PRECISION=\"16\" DEFAULTVALUE=\"DESA\" ISPARAM=\"YES\"/>\n\n        <!-- Transformaciones -->\n        <TRANSFORMATION NAME=\"SQ_stg_clientes\" TYPE=\"Source Qualifier\" REUSABLE=\"NO\">\n          <TRANSFORMFIELD NAME=\"id_cliente\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"razon_social\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"150\"/>\n          <TRANSFORMFIELD NAME=\"segmento_raw\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"40\"/>\n          <TRANSFORMFIELD NAME=\"pais\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"60\"/>\n          <TRANSFORMFIELD NAME=\"email_contacto\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"120\"/>\n          <TRANSFORMFIELD NAME=\"fecha_alta\" DATATYPE=\"date/time\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"29\"/>\n          <TRANSFORMFIELD NAME=\"activo\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"4\"/>\n        </TRANSFORMATION>\n\n        <TRANSFORMATION NAME=\"EXP_limpieza_clientes\" TYPE=\"Expression\" REUSABLE=\"NO\" DESCRIPTION=\"Limpieza de espacios/nulos, regla de tipo_cliente y auditoría fecha_carga\">\n          <TRANSFORMFIELD NAME=\"id_cliente\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"razon_social\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"150\"/>\n          <TRANSFORMFIELD NAME=\"segmento_raw\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"40\"/>\n          <TRANSFORMFIELD NAME=\"pais\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"60\"/>\n          <TRANSFORMFIELD NAME=\"email_contacto\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"120\"/>\n          <TRANSFORMFIELD NAME=\"fecha_alta\" DATATYPE=\"date/time\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"29\"/>\n          <TRANSFORMFIELD NAME=\"activo\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"4\"/>\n          <TRANSFORMFIELD NAME=\"v_segmento_norm\" DATATYPE=\"string\" PORTTYPE=\"LOCAL VARIABLE\" PRECISION=\"40\" EXPRESSION=\"UPPER(LTRIM(RTRIM(IIF(ISNULL(segmento_raw), '', segmento_raw))))\"/>\n          <TRANSFORMFIELD NAME=\"o_id_cliente\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"32\" EXPRESSION=\"UPPER(LTRIM(RTRIM(id_cliente)))\"/>\n          <TRANSFORMFIELD NAME=\"o_razon_social\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"150\" EXPRESSION=\"IIF(ISNULL(razon_social) OR LTRIM(RTRIM(razon_social)) = '', 'SIN INFORMACION', REG_REPLACE(LTRIM(RTRIM(razon_social)), '\\s+', ' '))\"/>\n          <TRANSFORMFIELD NAME=\"o_tipo_cliente\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"30\" EXPRESSION=\"DECODE(TRUE, v_segmento_norm = 'EMP' OR v_segmento_norm = 'EMPRESA' OR v_segmento_norm = 'CORP', 'CORPORATIVO', v_segmento_norm = 'PYME', 'PYME', v_segmento_norm = 'IND' OR v_segmento_norm = 'INDIVIDUAL', 'MINORISTA', v_segmento_norm = 'VIP', 'PREFERENCIAL', 'NO_CLASIFICADO')\"/>\n          <TRANSFORMFIELD NAME=\"o_pais\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"60\" EXPRESSION=\"IIF(ISNULL(pais) OR LTRIM(RTRIM(pais)) = '', 'NO_INFORMADO', UPPER(LTRIM(RTRIM(pais))))\"/>\n          <TRANSFORMFIELD NAME=\"o_email_contacto\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"120\" EXPRESSION=\"IIF(ISNULL(email_contacto) OR LTRIM(RTRIM(email_contacto)) = '', NULL, LOWER(LTRIM(RTRIM(email_contacto))))\"/>\n          <TRANSFORMFIELD NAME=\"o_es_activo\" DATATYPE=\"integer\" PORTTYPE=\"OUTPUT\" PRECISION=\"1\" EXPRESSION=\"IIF(UPPER(LTRIM(RTRIM(IIF(ISNULL(activo), '', activo)))) = 'S', 1, 0)\"/>\n          <TRANSFORMFIELD NAME=\"o_fecha_carga\" DATATYPE=\"date/time\" PORTTYPE=\"OUTPUT\" PRECISION=\"29\" EXPRESSION=\"TO_DATE($$p_fecha_carga, 'YYYY-MM-DD')\"/>\n        </TRANSFORMATION>\n\n        <TRANSFORMATION NAME=\"SQ_stg_ventas\" TYPE=\"Source Qualifier\" REUSABLE=\"NO\">\n          <TRANSFORMFIELD NAME=\"id_venta\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"id_cliente\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"fecha_venta\" DATATYPE=\"date/time\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"29\"/>\n          <TRANSFORMFIELD NAME=\"producto_codigo\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"40\"/>\n          <TRANSFORMFIELD NAME=\"cantidad\" DATATYPE=\"integer\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"10\"/>\n          <TRANSFORMFIELD NAME=\"monto_unitario\" DATATYPE=\"decimal\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"18\" SCALE=\"2\"/>\n          <TRANSFORMFIELD NAME=\"moneda\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"8\"/>\n          <TRANSFORMFIELD NAME=\"estado\" DATATYPE=\"string\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"24\"/>\n        </TRANSFORMATION>\n\n        <TRANSFORMATION NAME=\"EXP_auditoria_ventas\" TYPE=\"Expression\" REUSABLE=\"NO\" DESCRIPTION=\"Normalización de clave id_cliente, cálculo de monto_total y fecha_carga\">\n          <TRANSFORMFIELD NAME=\"id_venta\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"id_cliente\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"fecha_venta\" DATATYPE=\"date/time\" PORTTYPE=\"INPUT/OUTPUT\" PRECISION=\"29\"/>\n          <TRANSFORMFIELD NAME=\"producto_codigo\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"40\"/>\n          <TRANSFORMFIELD NAME=\"cantidad\" DATATYPE=\"integer\" PORTTYPE=\"INPUT\" PRECISION=\"10\"/>\n          <TRANSFORMFIELD NAME=\"monto_unitario\" DATATYPE=\"decimal\" PORTTYPE=\"INPUT\" PRECISION=\"18\" SCALE=\"2\"/>\n          <TRANSFORMFIELD NAME=\"moneda\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"8\"/>\n          <TRANSFORMFIELD NAME=\"estado\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"24\"/>\n          <TRANSFORMFIELD NAME=\"o_id_venta\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"32\" EXPRESSION=\"UPPER(LTRIM(RTRIM(id_venta)))\"/>\n          <TRANSFORMFIELD NAME=\"o_id_cliente\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"32\" EXPRESSION=\"UPPER(LTRIM(RTRIM(id_cliente)))\"/>\n          <TRANSFORMFIELD NAME=\"o_producto_codigo\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"40\" EXPRESSION=\"UPPER(LTRIM(RTRIM(producto_codigo)))\"/>\n          <TRANSFORMFIELD NAME=\"o_cantidad\" DATATYPE=\"integer\" PORTTYPE=\"OUTPUT\" PRECISION=\"10\" EXPRESSION=\"IIF(ISNULL(cantidad), 0, cantidad)\"/>\n          <TRANSFORMFIELD NAME=\"o_monto_unitario\" DATATYPE=\"decimal\" PORTTYPE=\"OUTPUT\" PRECISION=\"18\" SCALE=\"2\" EXPRESSION=\"IIF(ISNULL(monto_unitario), 0, monto_unitario)\"/>\n          <TRANSFORMFIELD NAME=\"o_monto_total\" DATATYPE=\"decimal\" PORTTYPE=\"OUTPUT\" PRECISION=\"18\" SCALE=\"2\" EXPRESSION=\"IIF(ISNULL(cantidad), 0, cantidad) * IIF(ISNULL(monto_unitario), 0, monto_unitario)\"/>\n          <TRANSFORMFIELD NAME=\"o_moneda\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"8\" EXPRESSION=\"UPPER(LTRIM(RTRIM(moneda)))\"/>\n          <TRANSFORMFIELD NAME=\"o_estado\" DATATYPE=\"string\" PORTTYPE=\"OUTPUT\" PRECISION=\"24\" EXPRESSION=\"UPPER(LTRIM(RTRIM(estado)))\"/>\n          <TRANSFORMFIELD NAME=\"o_fecha_carga\" DATATYPE=\"date/time\" PORTTYPE=\"OUTPUT\" PRECISION=\"29\" EXPRESSION=\"TO_DATE($$p_fecha_carga, 'YYYY-MM-DD')\"/>\n        </TRANSFORMATION>\n\n        <TRANSFORMATION NAME=\"LKP_dim_cliente\" TYPE=\"Lookup Procedure\" REUSABLE=\"NO\" DESCRIPTION=\"Validación referencial de id_cliente en dim_cliente\">\n          <TRANSFORMFIELD NAME=\"in_id_cliente\" DATATYPE=\"string\" PORTTYPE=\"INPUT\" PRECISION=\"32\"/>\n          <TRANSFORMFIELD NAME=\"lkp_id_cliente\" DATATYPE=\"string\" PORTTYPE=\"LOOKUP/OUTPUT\" PRECISION=\"32\"/>\n          <TABLEATTRIBUTE NAME=\"Lookup table name\" VALUE=\"dim_cliente\"/>\n          <TABLEATTRIBUTE NAME=\"Lookup condition\" VALUE=\"lkp_id_cliente = in_id_cliente\"/>\n        </TRANSFORMATION>\n\n        <!-- Instancias -->\n        <INSTANCE NAME=\"stg_clientes\" TRANSFORMATION_NAME=\"stg_clientes\" TRANSFORMATION_TYPE=\"Source Definition\" TYPE=\"SOURCE\"/>\n        <INSTANCE NAME=\"SQ_stg_clientes\" TRANSFORMATION_NAME=\"SQ_stg_clientes\" TRANSFORMATION_TYPE=\"Source Qualifier\" TYPE=\"TRANSFORMATION\"/>\n        <INSTANCE NAME=\"EXP_limpieza_clientes\" TRANSFORMATION_NAME=\"EXP_limpieza_clientes\" TRANSFORMATION_TYPE=\"Expression\" TYPE=\"TRANSFORMATION\"/>\n        <INSTANCE NAME=\"dim_cliente\" TRANSFORMATION_NAME=\"dim_cliente\" TRANSFORMATION_TYPE=\"Target Definition\" TYPE=\"TARGET\"/>\n\n        <INSTANCE NAME=\"stg_ventas\" TRANSFORMATION_NAME=\"stg_ventas\" TRANSFORMATION_TYPE=\"Source Definition\" TYPE=\"SOURCE\"/>\n        <INSTANCE NAME=\"SQ_stg_ventas\" TRANSFORMATION_NAME=\"SQ_stg_ventas\" TRANSFORMATION_TYPE=\"Source Qualifier\" TYPE=\"TRANSFORMATION\"/>\n        <INSTANCE NAME=\"EXP_auditoria_ventas\" TRANSFORMATION_NAME=\"EXP_auditoria_ventas\" TRANSFORMATION_TYPE=\"Expression\" TYPE=\"TRANSFORMATION\"/>\n        <INSTANCE NAME=\"LKP_dim_cliente\" TRANSFORMATION_NAME=\"LKP_dim_cliente\" TRANSFORMATION_TYPE=\"Lookup Procedure\" TYPE=\"TRANSFORMATION\"/>\n        <INSTANCE NAME=\"fact_ventas\" TRANSFORMATION_NAME=\"fact_ventas\" TRANSFORMATION_TYPE=\"Target Definition\" TYPE=\"TARGET\"/>\n\n        <!-- Conectores: Rama Clientes -->\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"id_cliente\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"id_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"razon_social\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"razon_social\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"segmento_raw\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"segmento_raw\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"pais\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"pais\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"email_contacto\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"email_contacto\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"fecha_alta\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"fecha_alta\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_clientes\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"activo\" TOINSTANCE=\"SQ_stg_clientes\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"activo\"/>\n\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"id_cliente\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"id_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"razon_social\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"razon_social\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"segmento_raw\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"segmento_raw\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"pais\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"pais\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"email_contacto\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"email_contacto\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"fecha_alta\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"fecha_alta\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_clientes\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"activo\" TOINSTANCE=\"EXP_limpieza_clientes\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"activo\"/>\n\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_id_cliente\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"id_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_razon_social\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"razon_social\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_tipo_cliente\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"tipo_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_pais\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"pais\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_email_contacto\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"email_contacto\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"fecha_alta\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"fecha_alta\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_es_activo\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"es_activo\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_limpieza_clientes\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_fecha_carga\" TOINSTANCE=\"dim_cliente\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"fecha_carga\"/>\n\n        <!-- Conectores: Rama Ventas -->\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"id_venta\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"id_venta\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"id_cliente\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"id_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"fecha_venta\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"fecha_venta\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"producto_codigo\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"producto_codigo\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"cantidad\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"cantidad\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"monto_unitario\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"monto_unitario\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"moneda\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"moneda\"/>\n        <CONNECTOR FROMINSTANCE=\"stg_ventas\" FROMINSTANCETYPE=\"Source Definition\" FROMFIELD=\"estado\" TOINSTANCE=\"SQ_stg_ventas\" TOINSTANCETYPE=\"Source Qualifier\" TOFIELD=\"estado\"/>\n\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"id_venta\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"id_venta\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"id_cliente\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"id_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"fecha_venta\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"fecha_venta\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"producto_codigo\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"producto_codigo\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"cantidad\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"cantidad\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"monto_unitario\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"monto_unitario\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"moneda\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"moneda\"/>\n        <CONNECTOR FROMINSTANCE=\"SQ_stg_ventas\" FROMINSTANCETYPE=\"Source Qualifier\" FROMFIELD=\"estado\" TOINSTANCE=\"EXP_auditoria_ventas\" TOINSTANCETYPE=\"Expression\" TOFIELD=\"estado\"/>\n\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_id_cliente\" TOINSTANCE=\"LKP_dim_cliente\" TOINSTANCETYPE=\"Lookup Procedure\" TOFIELD=\"in_id_cliente\"/>\n\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_id_venta\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"id_venta\"/>\n        <CONNECTOR FROMINSTANCE=\"LKP_dim_cliente\" FROMINSTANCETYPE=\"Lookup Procedure\" FROMFIELD=\"lkp_id_cliente\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"id_cliente\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"fecha_venta\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"fecha_venta\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_producto_codigo\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"producto_codigo\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_cantidad\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"cantidad\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_monto_unitario\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"monto_unitario\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_monto_total\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"monto_total\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_moneda\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"moneda\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_estado\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"estado\"/>\n        <CONNECTOR FROMINSTANCE=\"EXP_auditoria_ventas\" FROMINSTANCETYPE=\"Expression\" FROMFIELD=\"o_fecha_carga\" TOINSTANCE=\"fact_ventas\" TOINSTANCETYPE=\"Target Definition\" TOFIELD=\"fecha_carga\"/>\n      </MAPPING>\n    </FOLDER>\n  </REPOSITORY>\n</POWERMART>\n"
    },
    "ssis": {
      "filename": "ssis_pattern_demo.dtsx",
      "path": "./artifacts/ssis_pattern_demo.dtsx",
      "language": "xml",
      "content": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!--\n  Plantilla base XML para Microsoft SSIS (PackageFormatVersion 8).\n  ADVERTENCIA: Plantilla sintética para versionar en Git y validar posteriormente en Visual Studio / SSDT.\n  No contiene credenciales, servidores reales ni datos de terceros.\n  Contrato origen: ./contracts/etl_contract.json\n  Flujo: stg_clientes + stg_ventas -> dim_cliente / fact_ventas\n-->\n<DTS:Executable xmlns:DTS=\"www.microsoft.com/SqlServer/Dts\"\n  DTS:refId=\"Package\"\n  DTS:CreationDate=\"12/26/2026 12:00:00 PM\"\n  DTS:CreatorName=\"poc_sintetico\"\n  DTS:Description=\"Plantilla base parametrizada: carga diaria clientes y ventas (validar en SSDT/Visual Studio)\"\n  DTS:DTSID=\"{11111111-1111-4111-8111-100000000001}\"\n  DTS:ExecutableType=\"Microsoft.Package\"\n  DTS:ObjectName=\"pkg_carga_clientes_ventas_demo\"\n  DTS:PackageFormatVersion=\"8\"\n  DTS:VersionMajor=\"1\"\n  DTS:VersionMinor=\"0\">\n\n  <DTS:Property DTS:Name=\"PackageFormatVersion\">8</DTS:Property>\n  <DTS:Property DTS:Name=\"EntornoValidacion\">SSDT / Visual Studio (PoC sintética en Git)</DTS:Property>\n\n  <!-- Connection Managers sintéticos (sin credenciales ni secretos) -->\n  <DTS:ConnectionManagers>\n    <DTS:ConnectionManager\n      DTS:refId=\"Package.ConnectionManagers[CM_OLEDB_DW_Sintetico]\"\n      DTS:CreationName=\"OLEDB\"\n      DTS:Description=\"Conexión sintética de demostración al Data Warehouse ficticio\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000002}\"\n      DTS:ObjectName=\"CM_OLEDB_DW_Sintetico\">\n      <DTS:ObjectData>\n        <DTS:ConnectionManager\n          DTS:ConnectionString=\"Data Source=srv-dw-sintetico.local;Initial Catalog=dw_demo_sintetico;Provider=SQLNCLI11.1;Integrated Security=SSPI;Auto Translate=False;\" />\n      </DTS:ObjectData>\n    </DTS:ConnectionManager>\n  </DTS:ConnectionManagers>\n\n  <!-- Parámetros y variables de control -->\n  <DTS:Variables>\n    <DTS:Variable\n      DTS:CreationName=\"\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000003}\"\n      DTS:IncludeInDebugDump=\"2345\"\n      DTS:Namespace=\"User\"\n      DTS:ObjectName=\"p_fecha_carga\">\n      <DTS:VariableValue DTS:DataType=\"8\">2026-12-26</DTS:VariableValue>\n    </DTS:Variable>\n\n    <DTS:Variable\n      DTS:CreationName=\"\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000004}\"\n      DTS:IncludeInDebugDump=\"2345\"\n      DTS:Namespace=\"User\"\n      DTS:ObjectName=\"p_entorno\">\n      <DTS:VariableValue DTS:DataType=\"8\">DESA</DTS:VariableValue>\n    </DTS:Variable>\n\n    <DTS:Variable\n      DTS:CreationName=\"\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000005}\"\n      DTS:IncludeInDebugDump=\"2345\"\n      DTS:Namespace=\"User\"\n      DTS:ObjectName=\"v_lote_id\">\n      <DTS:VariableValue DTS:DataType=\"8\">LOTE-DEMO-20261226</DTS:VariableValue>\n    </DTS:Variable>\n\n    <DTS:Variable\n      DTS:CreationName=\"\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000006}\"\n      DTS:IncludeInDebugDump=\"6789\"\n      DTS:Namespace=\"User\"\n      DTS:ObjectName=\"v_filas_clientes\">\n      <DTS:VariableValue DTS:DataType=\"3\">0</DTS:VariableValue>\n    </DTS:Variable>\n\n    <DTS:Variable\n      DTS:CreationName=\"\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000007}\"\n      DTS:IncludeInDebugDump=\"6789\"\n      DTS:Namespace=\"User\"\n      DTS:ObjectName=\"v_filas_ventas\">\n      <DTS:VariableValue DTS:DataType=\"3\">0</DTS:VariableValue>\n    </DTS:Variable>\n  </DTS:Variables>\n\n  <!-- Flujo de control -->\n  <DTS:Executables>\n    <DTS:Executable\n      DTS:refId=\"Package\\SEQ_Carga_Clientes_Ventas\"\n      DTS:CreationName=\"STOCK:SEQUENCE\"\n      DTS:Description=\"Contenedor secuencial de carga diaria clientes y ventas\"\n      DTS:DTSID=\"{11111111-1111-4111-8111-100000000008}\"\n      DTS:ExecutableType=\"STOCK:SEQUENCE\"\n      DTS:ObjectName=\"SEQ_Carga_Clientes_Ventas\">\n\n      <DTS:Executables>\n        <!-- Tarea 1: Dimensión clientes -->\n        <DTS:Executable\n          DTS:refId=\"Package\\SEQ_Carga_Clientes_Ventas\\DFT_Cargar_Dim_Cliente\"\n          DTS:CreationName=\"Microsoft.Pipeline\"\n          DTS:Description=\"Limpieza de espacios/nulos, clasificación de tipo_cliente y fecha_carga en dim_cliente\"\n          DTS:DTSID=\"{11111111-1111-4111-8111-100000000009}\"\n          DTS:ExecutableType=\"Microsoft.Pipeline\"\n          DTS:ObjectName=\"DFT_Cargar_Dim_Cliente\">\n          <DTS:Property DTS:Name=\"Origen\">stg_clientes</DTS:Property>\n          <DTS:Property DTS:Name=\"Destino\">dim_cliente</DTS:Property>\n          <DTS:Property DTS:Name=\"ClaveNegocio\">id_cliente</DTS:Property>\n          <DTS:Property DTS:Name=\"Expresion_id_cliente\">UPPER(TRIM(id_cliente))</DTS:Property>\n          <DTS:Property DTS:Name=\"Expresion_tipo_cliente\">UPPER(TRIM(segmento_raw)) == \"EMP\" || UPPER(TRIM(segmento_raw)) == \"EMPRESA\" || UPPER(TRIM(segmento_raw)) == \"CORP\" ? \"CORPORATIVO\" : UPPER(TRIM(segmento_raw)) == \"PYME\" ? \"PYME\" : UPPER(TRIM(segmento_raw)) == \"IND\" || UPPER(TRIM(segmento_raw)) == \"INDIVIDUAL\" ? \"MINORISTA\" : UPPER(TRIM(segmento_raw)) == \"VIP\" ? \"PREFERENCIAL\" : \"NO_CLASIFICADO\"</DTS:Property>\n          <DTS:Property DTS:Name=\"Expresion_fecha_carga\">@[$User::p_fecha_carga]</DTS:Property>\n          <DTS:Property DTS:Name=\"ReglaNulos\">razon_social nula -> \"SIN INFORMACION\"; pais nulo -> \"NO_INFORMADO\"; email vacio -> NULL</DTS:Property>\n        </DTS:Executable>\n\n        <!-- Tarea 2: Tabla de hechos ventas -->\n        <DTS:Executable\n          DTS:refId=\"Package\\SEQ_Carga_Clientes_Ventas\\DFT_Cargar_Fact_Ventas\"\n          DTS:CreationName=\"Microsoft.Pipeline\"\n          DTS:Description=\"Normalización de id_cliente, cálculo de monto_total y asignación de fecha_carga en fact_ventas\"\n          DTS:DTSID=\"{11111111-1111-4111-8111-100000000010}\"\n          DTS:ExecutableType=\"Microsoft.Pipeline\"\n          DTS:ObjectName=\"DFT_Cargar_Fact_Ventas\">\n          <DTS:Property DTS:Name=\"Origen\">stg_ventas</DTS:Property>\n          <DTS:Property DTS:Name=\"Destino\">fact_ventas</DTS:Property>\n          <DTS:Property DTS:Name=\"ClaveNegocio\">id_venta</DTS:Property>\n          <DTS:Property DTS:Name=\"LookupReferencia\">dim_cliente.id_cliente</DTS:Property>\n          <DTS:Property DTS:Name=\"Expresion_id_cliente\">UPPER(TRIM(id_cliente))</DTS:Property>\n          <DTS:Property DTS:Name=\"Expresion_monto_total\">(ISNULL(cantidad) ? 0 : cantidad) * (ISNULL(monto_unitario) ? 0.00 : monto_unitario)</DTS:Property>\n          <DTS:Property DTS:Name=\"Expresion_fecha_carga\">@[$User::p_fecha_carga]</DTS:Property>\n        </DTS:Executable>\n\n        <!-- Tarea 3: Auditoría de lote -->\n        <DTS:Executable\n          DTS:refId=\"Package\\SEQ_Carga_Clientes_Ventas\\SQL_Auditoria_Lote\"\n          DTS:CreationName=\"Microsoft.ExecuteSQLTask\"\n          DTS:Description=\"Registro de auditoría de lote con fecha_carga y conteos de filas\"\n          DTS:DTSID=\"{11111111-1111-4111-8111-100000000011}\"\n          DTS:ExecutableType=\"Microsoft.ExecuteSQLTask\"\n          DTS:ObjectName=\"SQL_Auditoria_Lote\">\n          <DTS:Property DTS:Name=\"ConnectionName\">CM_OLEDB_DW_Sintetico</DTS:Property>\n          <DTS:Property DTS:Name=\"SqlStatementSource\">INSERT INTO ctl_auditoria_etl (lote_id, entorno, fecha_carga, filas_clientes, filas_ventas, estado) VALUES (?, ?, ?, ?, ?, 'OK');</DTS:Property>\n        </DTS:Executable>\n      </DTS:Executables>\n\n      <!-- Restricciones de precedencia -->\n      <DTS:PrecedenceConstraints>\n        <DTS:PrecedenceConstraint\n          DTS:refId=\"Package\\SEQ_Carga_Clientes_Ventas.PrecedenceConstraints[PC_Dim_a_Fact]\"\n          DTS:CreationName=\"\"\n          DTS:DTSID=\"{11111111-1111-4111-8111-100000000012}\"\n          DTS:From=\"Package\\SEQ_Carga_Clientes_Ventas\\DFT_Cargar_Dim_Cliente\"\n          DTS:LogicalAnd=\"True\"\n          DTS:ObjectName=\"PC_Dim_a_Fact\"\n          DTS:To=\"Package\\SEQ_Carga_Clientes_Ventas\\DFT_Cargar_Fact_Ventas\" />\n\n        <DTS:PrecedenceConstraint\n          DTS:refId=\"Package\\SEQ_Carga_Clientes_Ventas.PrecedenceConstraints[PC_Fact_a_Auditoria]\"\n          DTS:CreationName=\"\"\n          DTS:DTSID=\"{11111111-1111-4111-8111-100000000013}\"\n          DTS:From=\"Package\\SEQ_Carga_Clientes_Ventas\\DFT_Cargar_Fact_Ventas\"\n          DTS:LogicalAnd=\"True\"\n          DTS:ObjectName=\"PC_Fact_a_Auditoria\"\n          DTS:To=\"Package\\SEQ_Carga_Clientes_Ventas\\SQL_Auditoria_Lote\" />\n      </DTS:PrecedenceConstraints>\n    </DTS:Executable>\n  </DTS:Executables>\n</DTS:Executable>\n"
    },
    "abinitio_dml": {
      "filename": "abinitio_clientes.dml",
      "path": "./artifacts/abinitio_clientes.dml",
      "language": "abinitio",
      "content": "/*\n * Layout DML sintético en texto plano para Ab Initio.\n * AVISO DE PROPIEDAD: Los grafos (.mp) y el repositorio EME son formatos\n * propietarios de Ab Initio. Esta PoC NO genera ni simula archivos .mp\n * ni XML propietario; únicamente expone definiciones DML y reglas XFR.\n *\n * Contrato origen: ./contracts/etl_contract.json\n * Flujo: stg_clientes + stg_ventas -> dim_cliente / fact_ventas\n */\n\n/* Layout de entrada: stg_clientes */\nrecord\n  string(\",\") id_cliente;\n  string(\",\") razon_social = NULL(\"\");\n  string(\",\") segmento_raw = NULL(\"\");\n  string(\",\") pais = NULL(\"\");\n  string(\",\") email_contacto = NULL(\"\");\n  string(\",\") fecha_alta = NULL(\"\");\n  string(\"\\n\") activo = NULL(\"\");\nend;\n\n/* Layout de entrada: stg_ventas */\nrecord\n  string(\",\") id_venta;\n  string(\",\") id_cliente;\n  string(\",\") fecha_venta;\n  string(\",\") producto_codigo;\n  decimal(\",\") cantidad = NULL(\"\");\n  decimal(\",\") monto_unitario = NULL(\"\");\n  string(\",\") moneda;\n  string(\"\\n\") estado;\nend;\n\n/* Layout de salida: dim_cliente */\nrecord\n  string(\"|\") id_cliente;\n  string(\"|\") razon_social;\n  string(\"|\") tipo_cliente;\n  string(\"|\") pais;\n  string(\"|\") email_contacto = NULL(\"\");\n  date(\"YYYY-MM-DD\")(\"|\") fecha_alta = NULL(\"\");\n  decimal(1)(\"|\") es_activo;\n  date(\"YYYY-MM-DD\")(\"\\n\") fecha_carga;\nend;\n"
    },
    "abinitio_xfr": {
      "filename": "abinitio_clientes.xfr",
      "path": "./artifacts/abinitio_clientes.xfr",
      "language": "abinitio",
      "content": "/*\n * Transformación XFR sintética en texto plano para Ab Initio.\n * AVISO DE PROPIEDAD: Los grafos (.mp) y el repositorio EME son formatos\n * propietarios de Ab Initio. Esta PoC NO genera ni simula archivos .mp\n * ni XML propietario; este archivo contiene exclusivamente lógica XFR.\n *\n * Parámetro esperado: p_fecha_carga (YYYY-MM-DD)\n * Contrato origen: ./contracts/etl_contract.json\n */\n\n/* Función auxiliar de clasificación de segmento -> tipo_cliente */\nout :: clasificar_tipo_cliente(segmento_raw) =\nbegin\n  let string(\"\") seg = string_upcase(string_lrtrim(first_defined(segmento_raw, \"\")));\n  out :: if (seg == \"EMP\" || seg == \"EMPRESA\" || seg == \"CORP\")\n           \"CORPORATIVO\"\n         else if (seg == \"PYME\")\n           \"PYME\"\n         else if (seg == \"IND\" || seg == \"INDIVIDUAL\")\n           \"MINORISTA\"\n         else if (seg == \"VIP\")\n           \"PREFERENCIAL\"\n         else\n           \"NO_CLASIFICADO\";\nend;\n\n/* Transformación principal: stg_clientes -> dim_cliente */\nout :: reformat(in) =\nbegin\n  let string(\"\") razon_limpia = string_lrtrim(first_defined(in.razon_social, \"\"));\n  let string(\"\") pais_limpio = string_lrtrim(first_defined(in.pais, \"\"));\n  let string(\"\") email_limpio = string_lrtrim(first_defined(in.email_contacto, \"\"));\n  let string(\"\") activo_norm = string_upcase(string_lrtrim(first_defined(in.activo, \"\")));\n\n  out.id_cliente     :: string_upcase(string_lrtrim(in.id_cliente));\n  out.razon_social   :: if (razon_limpia == \"\") \"SIN INFORMACION\" else re_replace(razon_limpia, \"[ ]+\", \" \");\n  out.tipo_cliente   :: clasificar_tipo_cliente(in.segmento_raw);\n  out.pais           :: if (pais_limpio == \"\") \"NO_INFORMADO\" else string_upcase(pais_limpio);\n  out.email_contacto :: if (email_limpio == \"\") NULL else string_downcase(email_limpio);\n  out.fecha_alta     :: in.fecha_alta;\n  out.es_activo      :: if (activo_norm == \"S\") 1 else 0;\n  out.fecha_carga    :: (date(\"YYYY-MM-DD\")) p_fecha_carga;\nend;\n"
    }
  },
  "validation_report": {
    "schema_version": "1.0.0",
    "generated_at": "2026-12-26T19:42:10Z",
    "validator": "scripts/validate_artifacts.py (Python stdlib)",
    "python_version": "3.15.2",
    "overall_status": "PASS_WITH_WARNINGS",
    "summary": {
      "total": 25,
      "passed": 24,
      "warnings": 1,
      "failed": 0
    },
    "checks": [
      {
        "id": "SPEC-01",
        "artifact": "cross",
        "label": "Documento funcional parametrizado completo",
        "status": "pass",
        "detail": "Incluye entidades origen/destino, clave id_cliente, regla tipo_cliente y auditoría fecha_carga."
      },
      {
        "id": "SPEC-DOCX",
        "artifact": "cross",
        "label": "Documento fuente Word (.docx) válido",
        "status": "pass",
        "detail": "Archivo OpenXML válido (3268 bytes) con word/document.xml parseable."
      },
      {
        "id": "SPEC-PDF",
        "artifact": "cross",
        "label": "Documento fuente PDF (.pdf) válido",
        "status": "pass",
        "detail": "PDF 1.4 válido (5300 bytes) con texto seleccionable y marcador %%EOF."
      },
      {
        "id": "SPEC-02",
        "artifact": "cross",
        "label": "Muestra sintética de clientes (10 filas con casos borde)",
        "status": "pass",
        "detail": "10 filas válidas; 2 filas con espacios extra y 4 filas con campos vacíos/nulos intencionales."
      },
      {
        "id": "SPEC-03",
        "artifact": "cross",
        "label": "Integridad referencial de muestra_ventas.csv (15 filas)",
        "status": "pass",
        "detail": "Las 15 ventas vinculan por id_cliente normalizado contra muestra_clientes.csv."
      },
      {
        "id": "QC-04",
        "artifact": "cross",
        "label": "Calidad de datos: monto_unitario en ventas",
        "status": "warn",
        "detail": "Caso borde detectado (regla QC-04): VTA-1009 llega con monto_unitario vacío (estado PENDIENTE). Se imputa 0.00 en transformación con advertencia."
      },
      {
        "id": "CTR-01",
        "artifact": "cross",
        "label": "Contrato JSON intermedio válido",
        "status": "pass",
        "detail": "JSON válido con campos_clave_obligatorios: id_cliente, tipo_cliente, fecha_carga."
      },
      {
        "id": "PC-01",
        "artifact": "powercenter",
        "label": "XML bien formado (ElementTree)",
        "status": "pass",
        "detail": "Elemento raíz <POWERMART> parseado sin errores."
      },
      {
        "id": "PC-02",
        "artifact": "powercenter",
        "label": "Etiquetas estructurales mínimas",
        "status": "pass",
        "detail": "Presentes las 9 etiquetas: POWERMART, REPOSITORY, FOLDER, SOURCE, TARGET, MAPPING, TRANSFORMATION, INSTANCE, CONNECTOR."
      },
      {
        "id": "PC-03",
        "artifact": "powercenter",
        "label": "Integridad de conectores e instancias",
        "status": "pass",
        "detail": "49 conectores válidos enlazados entre 9 instancias."
      },
      {
        "id": "PC-04",
        "artifact": "powercenter",
        "label": "Aviso honesto de validación DTD",
        "status": "pass",
        "detail": "Documenta que en producción debe validarse contra powrmart.dtd del entorno licenciado."
      },
      {
        "id": "SSIS-01",
        "artifact": "ssis",
        "label": "XML bien formado (ElementTree)",
        "status": "pass",
        "detail": "Paquete raíz <Executable> parseado sin errores."
      },
      {
        "id": "SSIS-02",
        "artifact": "ssis",
        "label": "Estructura base SSIS (Variables, Conexiones, Tareas)",
        "status": "pass",
        "detail": "Contiene ConnectionManagers, Variables y Executables."
      },
      {
        "id": "SSIS-03",
        "artifact": "ssis",
        "label": "GUIDs únicos y con formato válido",
        "status": "pass",
        "detail": "13 atributos DTS:DTSID verificados sin duplicados."
      },
      {
        "id": "SSIS-04",
        "artifact": "ssis",
        "label": "Ausencia de placeholders vacíos",
        "status": "pass",
        "detail": "No hay TODO/TBD, valores de variable vacíos ni ConnectionString vacío."
      },
      {
        "id": "SSIS-05",
        "artifact": "ssis",
        "label": "Aviso honesto de validación en SSDT",
        "status": "pass",
        "detail": "Documenta que la plantilla debe abrirse y validarse en Visual Studio / SSDT."
      },
      {
        "id": "ABI-01",
        "artifact": "abinitio",
        "label": "Sin archivos .mp propietarios inventados",
        "status": "pass",
        "detail": "Confirmado: cero archivos .mp en /artifacts (solo texto plano .dml y .xfr)."
      },
      {
        "id": "ABI-02",
        "artifact": "abinitio",
        "label": "Sintaxis record/end balanceada en .dml",
        "status": "pass",
        "detail": "3 bloques record ... end; balanceados en abinitio_clientes.dml."
      },
      {
        "id": "ABI-03",
        "artifact": "abinitio",
        "label": "Firma out :: reformat(in) y bloques begin/end en .xfr",
        "status": "pass",
        "detail": "Firma out :: reformat(in) presente con 2 bloques begin/end; balanceados."
      },
      {
        "id": "ABI-04",
        "artifact": "abinitio",
        "label": "Documentación explícita de propiedad (.mp y EME)",
        "status": "pass",
        "detail": "Ambos artefactos documentan que .mp y EME son formatos propietarios de Ab Initio."
      },
      {
        "id": "CRS-id_cliente",
        "artifact": "cross",
        "label": "Consistencia de campo clave 'id_cliente'",
        "status": "pass",
        "detail": "Presente en etl_contract.json, PowerCenter XML, SSIS DTSX y Ab Initio DML/XFR."
      },
      {
        "id": "CRS-tipo_cliente",
        "artifact": "cross",
        "label": "Consistencia de campo clave 'tipo_cliente'",
        "status": "pass",
        "detail": "Presente en etl_contract.json, PowerCenter XML, SSIS DTSX y Ab Initio DML/XFR."
      },
      {
        "id": "CRS-fecha_carga",
        "artifact": "cross",
        "label": "Consistencia de campo clave 'fecha_carga'",
        "status": "pass",
        "detail": "Presente en etl_contract.json, PowerCenter XML, SSIS DTSX y Ab Initio DML/XFR."
      },
      {
        "id": "CRS-TIPO",
        "artifact": "cross",
        "label": "Consistencia de valores de tipo_cliente",
        "status": "pass",
        "detail": "Los 5 valores (CORPORATIVO, PYME, MINORISTA, PREFERENCIAL, NO_CLASIFICADO) coinciden en los 3 artefactos."
      },
      {
        "id": "SEC-CDN",
        "artifact": "cross",
        "label": "Sin CDNs externos en frontend",
        "status": "pass",
        "detail": "Revisados 3 archivos estáticos (index.html, styles.css, app.js): cero referencias a CDNs externos."
      }
    ]
  }
};
