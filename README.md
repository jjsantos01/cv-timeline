# CV Timeline Studio (v2)

Aplicación web editorial minimalista para transformar trayectorias profesionales en líneas de tiempo interactivas (verticales y horizontales) a partir de un esquema JSON simple generado con ayuda de cualquier LLM.

## Características principales

- **Vistas Vertical y Horizontal** compartiendo un mismo motor geométrico en SVG vectorial, con detección automática de colisiones y formato unificado de fechas (`YYYY-MM` y `present`).
- **Categorías libres con paleta editorial automática** (azul tinta, terracota, verde salvia, ocre, ciruela, etc.), con posibilidad de renombrar, ocultar, reordenar o personalizar colores.
- **Edición en vivo**: clic en el encabezado para editar nombre, titular y resumen; clic en cualquier tarjeta para editar fechas, organización, ubicación, descripción o logros, con deshacer/rehacer (`Ctrl+Z` / `Ctrl+Y`) y autoguardado local.
- **Prompt listo para LLM**: copia el prompt integrado para generar el JSON v2 desde cualquier PDF de LinkedIn e impórtalo directamente.
- **Exportación vectorial y autocontenida**:
  - **HTML Autocontenido (`.html`)**: archivo único con pop-up estructurado al pasar el cursor (hover) o hacer clic para fijar, más filtros interactivos por categoría.
  - **PDF 100% Vectorizado (`.pdf`)**: texto seleccionable y tipografía embebida (`Newsreader` y `Plus Jakarta Sans`), en modo **Página única continua** o **Carta / A4**, con secciones opcionales de fichas de detalle por categoría (estilo pop-up).
  - **SVG Vectorial (`.svg`)**.

## Desarrollo local

```bash
npm install
npm run dev
```

## Documentación técnica

Para arquitectura, mapa de módulos, esquema JSON v2, pipeline de exportación y reglas para agentes de código, consulta [docs/README.md](./docs/README.md) y [AGENTS.md](./AGENTS.md).

## Pruebas y compilación

```bash
npm test
npm run build
```
