# SQL — KPIs n8n + Postgres

Scripts SQL para preparar la base de datos `raw.ventaspf` y optimizar el flujo de KPIs.

## 📂 Archivos incluidos

### 1. `prod_kpis.sql`

- Consulta principal en **modo producción**.
- Recibe parámetros (`country`, `city`, `zone`, `product`, `customer_email`, `date_from`, `date_to`, `series_granularity`, `limit_top`).
- Normaliza fechas (`YYYY-MM-DD` o `MM/DD/YYYY`) y textos (`btrim`).
- Devuelve un único JSON con:
  - `meta`: filtros aplicados.
  - `datasets`:
    - `summary`
    - `timeseries`
    - `top_products`
    - `top_cities`
    - `top_customers`.

👉 Este es el SQL que usa el nodo **Postgres → Execute Query** en n8n.

````sql
---

### 2. `ddl_indices_dt.sql`
- DDL (Data Definition Language) para performance.
- Añade columna **`dt`** (DATE) a partir de `orderdate`.
- Incluye función + trigger `set_dt_from_orderdate` para mantener `dt` en inserts/updates.
- Dos variantes:
  - **A (mixto)**: soporta `orderdate` como texto o DATE.
  - **B (simple)**: si `orderdate` ya es siempre DATE.
- Crea índices recomendados:
  - `dt`, `country`, `city`, `zone`, `product`, `custemail`.
  - Compuestos: `(dt, country)`, `(dt, city)`, `(dt, zone)`.

👉 Ejecuta este script una sola vez para normalizar fechas y acelerar queries.

---

### 3. `rollups_analytics.sql` (opcional)
- Crea esquema `analytics` con tabla `ventaspf_daily`.
- Agregados por día, país, ciudad y zona.
- Mejora el rendimiento de consultas de series largas.
- Incluye índices por `order_date` y combinados con geografía.

👉 Útil para dashboards de gran escala o consultas frecuentes.

---

## ⚡ Cómo aplicar los scripts

1. **DDL (primero)**
   ```sql
   \i ddl_indices_dt.sql ```

Añade columna dt y crea índices.

Verifica con:

SELECT dt, orderdate, country, city FROM raw.ventaspf LIMIT 10;

2. Consulta de KPIs

    Usa prod_kpis.sql dentro del nodo Postgres en n8n.

    Ejemplo rápido:
    ```\i prod_kpis.sql ```

3. Rollups (opcional)

    Ejecuta solo si requieres tabla de agregados diarios.

    Mantén un job en n8n/cron para refrescar.

🧩 Buenas prácticas
    Ejecutar ANALYZE raw.ventaspf; después del backfill.
    Revisar tamaño de índices con:



        ```sql \di+ raw.ventaspf*```

    Usar EXPLAIN ANALYZE para verificar que se aprovechan los índices.
    Programar limpieza de datos duplicados/inconsistentes antes de crear rollups.
    Mantener scripts versionados con fecha (ddl_indices_dt_2025-09.sql si aplicas cambios futuros).

🛡️ Seguridad

    No exponer queries directamente sin sanitización (ya están parametrizadas en prod_kpis.sql).

    Revisar permisos: el rol que usa n8n debe tener SELECT en raw.ventaspf, pero no necesariamente DROP o ALTER.
````
