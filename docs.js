// Inline notes for the editor: each property gets a comment with its options,
// and each layout/paint block lists other properties you could switch on.
// ✱ = accepts expressions (zoom and/or data). Units: px = screen pixels, ems = × text size.
(function () {
  const DOC = {
    // every layer
    id: 'unique name; customers and code find layers by it',
    type: "'background' | 'fill' | 'line' | 'symbol' | 'circle' | 'fill-extrusion' | 'raster' | 'hillshade' | 'heatmap'",
    source: 'a key from "sources" (real tiles also need "source-layer")',
    'source-layer': 'layer inside the vector tile: transportation, building, poi, water, place…',
    minzoom: '0–24: hidden below this zoom (cheaper than a zoom filter)',
    maxzoom: '0–24: hidden from this zoom up',
    filter: '✱ only features that pass are drawn: ==, in + literal, match → true/false, all/any, has',
    // fill
    'fill-color': '✱ default #000000',
    'fill-opacity': '✱ 0–1, default 1; applies to fill and outline',
    'fill-outline-color': '✱ 1 px outline; for thicker use a line layer',
    'fill-pattern': "✱ sprite image tiled inside the polygon; overrides fill-color",
    'fill-translate': "✱ [right, down] px shift; arrays inside expressions need ['literal', …]",
    'fill-translate-anchor': "'map' (default: turns with the map) | 'viewport' (fixed on screen)",
    'fill-antialias': 'default true; false avoids seams between touching polygons',
    'fill-sort-key': '✱ within the layer, higher draws on top',
    // line
    'line-color': '✱ default #000000',
    'line-width': '✱ px, default 1; casing = fill width + 2 × outline',
    'line-opacity': '✱ 0–1',
    'line-cap': "'butt' (default, flat) | 'round' | 'square'",
    'line-join': "'miter' (default, sharp) | 'bevel' | 'round'",
    'line-dasharray': '[dash, gap, …] in multiples of line-width; zoom step only, not data',
    'line-gap-width': '✱ px: two lines with a gap (a casing without a fill)',
    'line-offset': '✱ px sideways (+ = right of drawing direction)',
    'line-blur': '✱ px of soft edge',
    'line-sort-key': '✱ within the layer, higher draws on top',
    'line-translate': '✱ [right, down] px',
    'line-pattern': '✱ sprite image repeated along the line',
    // symbol layout
    'symbol-placement': "'point' (default) | 'line' (repeats along) | 'line-center' (once); not data-driven",
    'symbol-spacing': 'px between repeats along a line, default 250',
    'symbol-sort-key': '✱ LOWER is placed first, so it wins collisions',
    'symbol-z-order': "'auto' | 'viewport-y' | 'source'",
    'text-field': "✱ what to write: ['get','name'], coalesce, format, concat",
    'text-font': 'font stack; must exist on the glyph server (no CSS web fonts)',
    'text-size': '✱ px, default 16',
    'text-transform': "✱ 'none' | 'uppercase' | 'lowercase'",
    'text-letter-spacing': '✱ ems; 0.1–0.3 for spaced area names',
    'text-max-width': '✱ ems before wrapping, default 10',
    'text-anchor': "✱ 'center' | 'left' | 'right' | 'top' | 'bottom' | 'top-left' …",
    'text-variable-anchor': 'positions to try in order until one fits (overrides text-anchor)',
    'text-offset': '✱ ems [right, down] from the anchor',
    'text-radial-offset': '✱ ems away from the point (use with variable anchors)',
    'text-justify': "✱ 'auto' | 'left' | 'center' | 'right'",
    'text-max-angle': 'line labels: max bend between characters, default 45',
    'text-padding': '✱ px of empty space required around the label, default 2',
    'text-allow-overlap': 'true = draw even if it collides (rarely the fix)',
    'text-optional': 'with an icon: keep the icon if the text does not fit',
    'text-pitch-alignment': "'auto' | 'map' (lies flat) | 'viewport' (faces you)",
    'icon-image': "✱ sprite image name; ['get','class'] or ['concat','poi-',…] + coalesce/image fallback",
    'icon-size': '✱ multiplier of the image size; >1.2 blurs raster icons',
    'icon-allow-overlap': 'true = draw even if it collides',
    'icon-text-fit': "'none' | 'width' | 'height' | 'both': stretch icon around text (shields)",
    // symbol paint
    'text-color': '✱ default #000000',
    'text-halo-color': '✱ usually the background colour; default transparent',
    'text-halo-width': '✱ px, max ¼ of text-size; 1–1.5 typical',
    'text-halo-blur': '✱ px of softness; 0–0.5 keeps text crisp',
    'text-opacity': '✱ 0–1',
    'icon-color': '✱ recolours SDF icons only ("sdf": true in the sprite)',
    'icon-opacity': '✱ 0–1',
    // fill-extrusion
    'fill-extrusion-color': '✱ lit by the root "light"; prefer mid-light colours',
    'fill-extrusion-height': '✱ metres to the top (render_height)',
    'fill-extrusion-base': '✱ metres where the walls start (render_min_height)',
    'fill-extrusion-opacity': 'zoom ramp only, ONE value per layer (not data)',
    'fill-extrusion-vertical-gradient': 'default true: walls darker at the foot',
    'fill-extrusion-translate': '✱ [right, down] px',
    // background
    'background-color': '✱ default #000000',
  };

  const MORE = { // commented-out options shown under a block, by layer type and block
    fill: { paint: ["'fill-outline-color': '#ccc'", "'fill-pattern': 'wetland'", "'fill-translate': [0, 0]", "'fill-translate-anchor': 'map'", "'fill-antialias': true"], layout: ["'fill-sort-key': ['get', 'rank']", "'visibility': 'visible' | 'none'"] },
    line: { paint: ["'line-opacity': 1", "'line-dasharray': [3, 2]", "'line-gap-width': 0", "'line-offset': 0", "'line-blur': 0", "'line-translate': [0, 0]"], layout: ["'line-cap': 'round'", "'line-join': 'round'", "'line-sort-key': ['get', 'rank']", "'line-miter-limit': 2", "'visibility': 'none'"] },
    symbol: { layout: ["'symbol-sort-key': ['get', 'rank']", "'text-variable-anchor': ['left', 'right', 'top', 'bottom']", "'text-radial-offset': 1", "'text-padding': 2", "'text-optional': true", "'text-max-width': 10", "'text-letter-spacing': 0.1", "'icon-text-fit': 'none'", "'symbol-avoid-edges': false"], paint: ["'text-halo-blur': 0", "'text-opacity': 1", "'text-translate': [0, 0]", "'icon-color': '#000' (SDF only)", "'icon-opacity': 1"] },
    'fill-extrusion': { paint: ["'fill-extrusion-opacity': 0.9", "'fill-extrusion-vertical-gradient': true", "'fill-extrusion-translate': [0, 0]", "'fill-extrusion-pattern': 'bricks'"], layout: ["'visibility': 'none'"] },
  };

  // Strip // comments (outside strings) but keep line breaks, so error line numbers still match.
  function stripComments(t) {
    let out = '', inStr = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (inStr) { out += c; if (c === '\\') { out += t[++i] ?? ''; } else if (c === '"') inStr = false; continue; }
      if (c === '"') { inStr = true; out += c; continue; }
      if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; out += '\n'; continue; }
      out += c;
    }
    return out;
  }

  window.LAB_DOCS = { DOC, MORE, stripComments };
})();
