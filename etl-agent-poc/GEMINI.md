# Reglas del Proyecto — PoC ETL Estática

Estas reglas aplican a toda persona o asistente de IA que trabaje en este repositorio. Deben mantenerse espejadas en `.github/copilot-instructions.md`.

## 1. Idioma obligatorio
- Todo el proyecto debe estar escrito en **español**: respuestas, código comentado, interfaz de usuario (UI), mensajes de validación, contratos, especificaciones y documentación (`README.md`, etc.).
- Se conservan en inglés únicamente las palabras clave técnicas estándar de cada tecnología (por ejemplo: `POWERMART`, `DTS:DTSID`, `record`, `end`, `out :: reformat(in)`, nombres de etiquetas XML y comandos de CLI).

## 2. Datos 100% sintéticos
- Usar exclusivamente **datos sintéticos** inventados para la PoC.
- Prohibido incluir datos reales, personales, corporativos, de clientes o de terceros.

## 3. Seguridad y credenciales
- **Nunca** guardar credenciales, contraseñas, tokens, claves privadas ni API keys en el código, artefactos, muestras CSV ni configuraciones.
- Los nombres de servidores, bases de datos y conexiones en plantillas deben ser claramente ficticios (por ejemplo: `srv-dw-sintetico.local`, `dw_demo_sintetico`).

## 4. Honestidad técnica y formatos propietarios
- **No inventar atributos ni archivos propietarios no verificados.**
- **Informatica PowerCenter**: el archivo `artifacts/powercenter_demo.xml` es una PoC estructural sintética; en un entorno productivo debe validarse contra el archivo `powrmart.dtd` oficial de la instalación licenciada.
- **Microsoft SSIS**: el archivo `artifacts/ssis_pattern_demo.dtsx` es una plantilla XML base para versionar en Git y debe abrirse y validarse en Visual Studio / SSDT.
- **Ab Initio**: incluir únicamente texto plano `.dml` y `.xfr`. **Prohibido** inventar archivos `.mp` o XML propietario; tanto `.mp` como EME son formatos propietarios de Ab Initio.

## 5. Arquitectura estática sin dependencias externas
- Sin backend, sin base de datos, sin build step.
- Sin CDNs externos, fuentes remotas ni librerías de terceros en `index.html`, `styles.css` o `app.js`.
- Usar rutas relativas `./` para garantizar compatibilidad con GitHub Pages, Vercel y apertura directa con `file://`.
- El validador (`scripts/validate_artifacts.py`) debe usar exclusivamente la biblioteca estándar de Python (`stdlib`).
