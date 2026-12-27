# PoC ETL — De documento funcional a artefactos validados

> **PoC • 100% Datos Sintéticos • Sin API keys ni código productivo**

**Demo en vivo:** [https://etl-agent-poc-ruo6.vercel.app/](https://etl-agent-poc-ruo6.vercel.app/)

![Flujo PoC ETL en 3 pasos](./demo_etl_poc.gif)

Aplicación web **100% estática** (sin backend, sin base de datos, sin build step y sin CDNs externos) que demuestra un flujo realista de Ingeniería de Datos en 3 etapas:

1. **01 Subir documento**: carga real de un Word (`.docx`) o PDF (`.pdf`) estándar en el navegador (con muestras sintéticas descargables incluidas), más vista previa de las muestras CSV.
2. **02 Verificar Markdown**: inspección/edición del Markdown extraído, preguntas de confirmación (gate humano antes de generar código) y vista previa viva del contrato JSON intermedio.
3. **03 Ejecutar motores**: ejecución determinística local con matriz comparativa y artefactos para **Informatica PowerCenter (`.xml`)**, **Microsoft SSIS (`.dtsx`)** y **Ab Initio (`.dml / .xfr`)**, leyendo el checklist real de `artifacts/validation_report.json`.

## Alcance real de extracción en navegador (sin backend)
- **`.docx`**: extracción real de texto desde `word/document.xml` usando `DecompressionStream("deflate-raw")` y `DOMParser` nativos del navegador (sin librerías).
- **`.pdf`**: lectura directa de streams de texto sin compresión (como `specs/doc_funcional_demo.pdf`). Si subís un PDF comprimido (`/FlateDecode`) o escaneado, la UI lo informa con honestidad y ofrece continuar con el Markdown sintético de referencia (en producción requiere un extractor backend como `PyMuPDF` u OCR).
- **`.md` / `.txt`**: lectura directa.

## Límites honestos por herramienta ETL
| Herramienta | Artefacto incluido | Alcance y límite real |
| :--- | :--- | :--- |
| **Informatica PowerCenter** | `artifacts/powercenter_demo.xml` | PoC estructural sintética (`POWERMART` .. `CONNECTOR`). **En producción debe validarse e importarse contra el `powrmart.dtd` del entorno licenciado.** |
| **Microsoft SSIS** | `artifacts/ssis_pattern_demo.dtsx` | Plantilla XML base parametrizada (`PackageFormatVersion="8"`, variables, Connection Manager sintético y GUIDs únicos). **Debe abrirse y validarse en Visual Studio / SSDT.** |
| **Ab Initio** | `artifacts/abinitio_clientes.dml` y `artifacts/abinitio_clientes.xfr` | Texto plano únicamente (`record`/`end` y `out :: reformat(in)`). **No se generan archivos `.mp` ni XML propietario**, ya que `.mp` y EME son formatos propietarios de Ab Initio. |

## Estructura del proyecto
```text
.
├── GEMINI.md                          # Reglas del proyecto (espejadas en .github/copilot-instructions.md)
├── .github/copilot-instructions.md    # Mismas reglas espejadas
├── assets/
│   └── demo_etl_poc.gif               # GIF animado del flujo en 3 pasos (sin audio)
├── specs/
│   ├── doc_funcional.md               # Especificación base en Markdown
│   ├── doc_funcional_demo.docx        # Documento Word OpenXML sintético (generado con Python stdlib)
│   ├── doc_funcional_demo.pdf         # Documento PDF 1.4 sintético (generado con Python stdlib)
│   ├── muestra_clientes.csv           # 10 filas sintéticas con casos borde
│   └── muestra_ventas.csv             # 15 filas sintéticas vinculadas por id_cliente
├── contracts/
│   └── etl_contract.json              # Contrato JSON intermedio
├── artifacts/
│   ├── powercenter_demo.xml
│   ├── ssis_pattern_demo.dtsx
│   ├── abinitio_clientes.dml
│   ├── abinitio_clientes.xfr
│   ├── validation_report.json         # Generado por scripts/validate_artifacts.py
│   └── bundle.js                      # Generado por scripts/validate_artifacts.py (compatible file://)
├── scripts/
│   ├── generate_sample_docs.py        # Genera doc_funcional_demo.docx y .pdf (Python stdlib)
│   └── validate_artifacts.py          # Validador determinístico (Python stdlib)
├── index.html                         # UI estática (rutas relativas ./)
├── styles.css                         # Estilo técnico sobrio y responsivo
├── app.js                             # Lógica pura JS + parsers locales + APP_CONFIG del footer
└── README.md
```

## Comandos locales (Python stdlib)
```bash
# Regenerar documentos sintéticos Word y PDF (opcional)
python scripts/generate_sample_docs.py

# Validar artefactos, specs (.md/.docx/.pdf/.csv) y regenerar report + bundle.js
python scripts/validate_artifacts.py
```

Para previsualizar en navegador:
- Doble clic en `index.html` (`file://`), o
- `python -m http.server 8000` y abrir `http://localhost:8000`.

## Configuración del footer
Editá `APP_CONFIG` al inicio de `app.js`:
```js
const APP_CONFIG = {
[![LinkedIn](https://img.shields.io/badge/in-LinkedIn-1f2937?style=flat-square&labelColor=0A66C2)](https://www.linkedin.com/in/marcos-sucre-tech)
[![Web](https://img.shields.io/badge/Web-SenderoByte-1f2937?style=flat-square&labelColor=0f766e)](https://www.senderobyte.com/marc)
  githubRepoUrl: "", // Si está vacío, el enlace de GitHub se oculta automáticamente.
};
```
