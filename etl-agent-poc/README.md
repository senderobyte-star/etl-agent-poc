# PoC ETL Estática — De Especificación Funcional a Artefactos Validados

> **PoC &bull; 100% Datos Sintéticos &bull; Sin API keys ni código productivo**

Aplicación web **100% estática** (sin backend, sin base de datos, sin build step y sin CDNs externos) que demuestra un flujo realista de Ingeniería de Datos:

```text
Documento funcional + muestras CSV sintéticas
  -> Contrato JSON intermedio (contracts/etl_contract.json)
  -> Artefactos ETL (PowerCenter XML / SSIS DTSX / Ab Initio DML + XFR)
  -> Validación determinística en Python stdlib (scripts/validate_artifacts.py)
  -> Versionado en Git + vista web estática
```

## Dominio sintético de ejemplo
- **Flujo**: `stg_clientes` + `stg_ventas` &rarr; `dim_cliente` / `fact_ventas`
- **Clave de negocio**: `id_cliente`
- **Transformaciones**: limpieza de espacios/nulos, clasificación de `tipo_cliente` desde `segmento_raw`, cálculo de `monto_total` y columna de auditoría `fecha_carga` desde parámetro `p_fecha_carga`.
- **Casos borde incluidos**: espacios extra al inicio/fin y dobles internos, mayúsculas/minúsculas inconsistentes, nulos/vacíos y una venta `PENDIENTE` (`VTA-1009`) con `monto_unitario` vacío que dispara una advertencia real de calidad (`QC-04`).

## Límites honestos por herramienta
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
├── specs/
│   ├── doc_funcional.md               # Especificación segmentada y parametrizada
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
│   └── validate_artifacts.py          # Validador determinístico en Python stdlib
├── index.html                         # UI estática (rutas relativas ./)
├── styles.css                         # Estilo oscuro técnico responsivo
├── app.js                             # Lógica pura JS + configuración del footer (APP_CONFIG)
└── README.md
```

## Validación local (Python stdlib)
No requiere instalar paquetes ni entorno virtual:

```bash
python scripts/validate_artifacts.py
```

El script:
1. Verifica especificaciones, muestras CSV y contrato JSON.
2. Verifica XML bien formado, etiquetas mínimas y conectores de `powercenter_demo.xml`.
3. Verifica XML, GUIDs `DTS:DTSID` únicos y ausencia de placeholders vacíos en `ssis_pattern_demo.dtsx`.
4. Verifica bloques `record`/`end` en `.dml`, firma `out :: reformat(in)` en `.xfr` y ausencia de archivos `.mp`.
5. Valida consistencia cruzada de `id_cliente`, `tipo_cliente`, `fecha_carga` y los valores destino de `tipo_cliente`.
6. Confirma que `index.html`, `styles.css` y `app.js` no referencian CDNs externos.
7. Escribe `artifacts/validation_report.json` y `artifacts/bundle.js`.

> **Exit code**: devuelve `0` cuando no hay fallos (`FAIL`); las advertencias (`WARN`) se informan sin bloquear el flujo.

## Previsualización local
- **Apertura directa (`file://`)**: hacé doble clic en `index.html`. Gracias a `artifacts/bundle.js`, funciona sin errores CORS.
- **Con servidor estático local opcional**:
  ```bash
  python -m http.server 8000
  ```
  Luego abrí `http://localhost:8000`.

## Configuración del footer
En las primeras líneas de `app.js`, editá el objeto `APP_CONFIG`:
```js
const APP_CONFIG = {
  linkedinUrl: "https://www.linkedin.com/in/marcos-sucre-tech",
  websiteUrl: "https://senderobyte.vercel.app",
  githubRepoUrl: "", // Si está vacío, el enlace de GitHub no se muestra en la UI.
};
```

## Deploy en GitHub Pages o Vercel
La aplicación usa únicamente rutas relativas `./`, sin build step.

### GitHub Pages
1. Subí el repositorio a GitHub.
2. En **Settings → Pages**, seleccioná **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
3. Guardá los cambios; el sitio queda publicado con `index.html` en la raíz.

### Vercel
1. Importá el repositorio desde el panel de Vercel.
2. Framework Preset: **Other**.
3. Build Command: *(vacío)* y Output Directory: `.` (raíz).
4. Desplegá.

## Reglas de seguridad y datos
- Cero datos reales o de terceros.
- Cero API keys, tokens, contraseñas o secretos en el repositorio.
- Cero CDNs o dependencias de terceros.
