# CV Timeline Studio (v2)

Aplicación web editorial minimalista para transformar trayectorias profesionales en líneas de tiempo interactivas (verticales y horizontales) a partir de un esquema JSON simple generado con ayuda de cualquier LLM.

## Características principales

- **Interfaz bilingüe (Español / Inglés)** con selector independiente en la barra superior (`ES | EN`).
- **CV multilingüe**: el esquema JSON v2 soporta traducciones en múltiples idiomas (`translations`) para perfil, categorías y eventos; cambia de idioma del CV en vivo desde el estudio o gestiona idiomas en el encabezado.
- **Vistas Vertical y Horizontal** compartiendo un mismo motor geométrico en SVG vectorial, con detección automática de colisiones y formato unificado de fechas (`YYYY-MM` y `present`).
- **Categorías libres con paleta editorial automática** (azul tinta, terracota, verde salvia, ocre, ciruela, etc.), con posibilidad de renombrar por idioma, ocultar, reordenar o personalizar colores.
- **Edición en vivo**: clic en el encabezado para editar nombre, titular, resumen e idiomas del CV; clic en cualquier tarjeta para editar fechas, organización, ubicación, descripción o logros, con deshacer/rehacer (`Ctrl+Z` / `Ctrl+Y`) y autoguardado local.
- **Prompt multilingüe listo para LLM**: copia el prompt integrado en español o inglés; el LLM pregunta en qué idioma(s) deseas generar el CV y devuelve el JSON v2 listo para importar.
- **Exportación vectorial y autocontenida**:
  - **HTML Autocontenido (`.html`)**: archivo único con pop-up estructurado al pasar el cursor (hover) o hacer clic para fijar, filtros por categoría y selector interactivo de idioma integrado si el CV tiene varios idiomas.
  - **PDF 100% Vectorizado (`.pdf`)**: texto seleccionable y tipografía embebida (`Newsreader` y `Plus Jakarta Sans`), en modo **Página única continua** o **Carta / A4**, con secciones opcionales de fichas de detalle ATS-friendly por categoría y exportación en el idioma seleccionado.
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
