---
title: Drawing editor
order: 19
parent: how-to-draw
---
Admin → **Drawings** (`/admin/drawings`).

- **Upload** an SVG (300 KB max). Files without step layers, with transforms, text, images or nested groups are rejected with a clear message. Re-uploading an existing name replaces it and takes its sheets off the site until reviewed again.
- **Content agent suggestions** ("Needs new SVG: …") are listed at the top: mark Done or Dismiss.
- **Editor** (`/admin/drawings/<slug>`):
  - the detected step layers, each rendered with earlier steps grey and the new lines black; **← / →** reorder steps (instructions move too);
  - details: titles (UK/India/EU, USA, Hindi), theme, difficulty (sets the ages), shapes, licence, source, symmetric, one instruction per step;
  - the rule checks, with what to fix;
  - previews of every format (A4; click to open full size);
  - **Mark reviewed and publish sheets**: only when the checks pass and licence + source are filled; it creates any missing sheets and publishes them. **Mark not reviewed** takes them off the site;
  - **Make / rebuild sheets** re-renders the drawing's sheets in place.
- Saving details or moving steps rebuilds the sheets and makes the drawing unreviewed again (the text and pictures on the sheets changed).

Code: `src/lib/drawings/actions.ts`, `src/app/admin/drawings/`, preview `/api/admin/drawings/<slug>/preview?format=…|step=N`.
