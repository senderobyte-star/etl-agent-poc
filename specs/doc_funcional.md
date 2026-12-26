# Especificación Funcional: Carga Diaria de Clientes y Ventas

> Documento **100% sintético** y parametrizado. No contiene datos reales ni reglas propietarias de terceros.

## 1. Resumen y objetivo
- **Proceso**: `carga_diaria_clientes_ventas`
- **Frecuencia**: Diaria (batch incremental por fecha de lote)
- **Flujo lógico**: `stg_clientes` + `stg_ventas` → `dim_cliente` / `fact_ventas`
- **Clave de negocio**: `id_cliente`
- **Columna de auditoría obligatoria**: `fecha_carga`

## 2. Parámetros de ejecución
| Parámetro | Tipo | Valor ejemplo | Descripción |
| :--- | :--- | :--- | :--- |
| `p_fecha_carga` | `date` / `string(YYYY-MM-DD)` | `2026-12-26` | Fecha lógica del lote ETL asignada a `fecha_carga`. |
| `p_entorno` | `string` | `DESA` | Entorno de ejecución (`DESA`, `TEST`, `PROD`). |
| `p_fuente_clientes` | `string` | `stg_clientes` | Tabla/archivo origen de clientes. |
| `p_fuente_ventas` | `string` | `stg_ventas` | Tabla/archivo origen de ventas. |

## 3. Entidades origen (staging)
### 3.1 `stg_clientes` (muestra: `specs/muestra_clientes.csv`, 10 filas)
- `id_cliente`: identificador de negocio (puede llegar con espacios o en minúsculas).
- `razon_social`: nombre comercial (puede contener espacios extra al inicio/fin o dobles).
- `segmento_raw`: código crudo de segmento (`EMP`, `Empresa`, `pyme`, `IND`, `VIP`, vacío o desconocido).
- `pais`: país de residencia fiscal (texto libre con posibles espacios).
- `email_contacto`: correo sintético de contacto (admite nulos).
- `fecha_alta`: fecha de alta en formato `YYYY-MM-DD`.
- `activo`: indicador (`S`, `N` o vacío).

### 3.2 `stg_ventas` (muestra: `specs/muestra_ventas.csv`, 15 filas)
- `id_venta`: identificador único de operación sintética.
- `id_cliente`: referencia a la clave de negocio de cliente (puede llegar con espacios o en minúsculas).
- `fecha_venta`: fecha de la transacción (`YYYY-MM-DD`).
- `producto_codigo`: código de SKU sintético.
- `cantidad`: unidades vendidas (entero positivo).
- `monto_unitario`: importe unitario decimal (puede llegar vacío en operaciones `PENDIENTE`).
- `moneda`: código ISO ficticio/estándar (`ARS`, `USD`).
- `estado`: estado comercial (`CONFIRMADA`, `PENDIENTE`, `ANULADA`).

## 4. Entidades destino (Data Warehouse)
### 4.1 `dim_cliente`
- `id_cliente` *(PK / clave de negocio)*: `UPPER(TRIM(id_cliente))`
- `razon_social`: limpieza de espacios extremos y colapso de espacios dobles internos; si es nulo/vacío → `'SIN INFORMACION'`
- `tipo_cliente`: derivación normalizada desde `segmento_raw`
- `pais`: `UPPER(TRIM(pais))`; si es nulo/vacío → `'NO_INFORMADO'`
- `email_contacto`: `LOWER(TRIM(email_contacto))`; si es nulo/vacío → `NULL` (sin invención)
- `fecha_alta`: fecha de alta original validada (`YYYY-MM-DD`)
- `es_activo`: `1` si `UPPER(TRIM(activo)) = 'S'`, en caso contrario `0`
- `fecha_carga`: valor del parámetro `p_fecha_carga`

### 4.2 `fact_ventas`
- `id_venta` *(PK técnica de operación)*: `UPPER(TRIM(id_venta))`
- `id_cliente` *(FK lógica a `dim_cliente`)*: `UPPER(TRIM(id_cliente))`
- `fecha_venta`: fecha original de la transacción (`YYYY-MM-DD`)
- `producto_codigo`: `UPPER(TRIM(producto_codigo))`
- `cantidad`: entero >= 0 (si nulo → `0`)
- `monto_unitario`: decimal (si nulo → `0.00`, registrando advertencia de calidad)
- `monto_total`: `cantidad * monto_unitario`
- `moneda`: `UPPER(TRIM(moneda))`
- `estado`: `UPPER(TRIM(estado))`
- `fecha_carga`: valor del parámetro `p_fecha_carga`

## 5. Regla de negocio: `tipo_cliente`
Se evalúa `segmento_norm = UPPER(TRIM(segmento_raw))`:
| Valor normalizado (`segmento_norm`) | Resultado (`tipo_cliente`) |
| :--- | :--- |
| `'EMP'`, `'EMPRESA'`, `'CORP'` | `'CORPORATIVO'` |
| `'PYME'` | `'PYME'` |
| `'IND'`, `'INDIVIDUAL'` | `'MINORISTA'` |
| `'VIP'` | `'PREFERENCIAL'` |
| `NULL`, `''`, o cualquier otro valor | `'NO_CLASIFICADO'` |

## 6. Reglas de calidad y auditoría
1. Toda fila en `dim_cliente` y `fact_ventas` debe incluir `fecha_carga` no nula igual a `p_fecha_carga`.
2. Ningún `id_cliente` normalizado puede quedar vacío tras limpieza.
3. Toda venta en `stg_ventas` debe vincularse por `id_cliente` normalizado con `dim_cliente`.
4. Si `monto_unitario` llega vacío/nulo en `stg_ventas`, el proceso debe emitir una **advertencia de calidad** y no descartar silenciosamente el registro.
5. Los artefactos generados se validan de forma determinística con `scripts/validate_artifacts.py` antes de integrarse en Git.
