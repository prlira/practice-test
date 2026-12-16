// MapTiler mode: the same before/after idea, on real MapTiler tiles and styles.
// Needs MAPTILER_API_KEY from env.js (gitignored locally, written from a secret on GitHub Pages).
(function () {
  const C = [17.2509, 49.5938]; // Olomouc centre, where Labtown's made-up data also sits

  const MT = [
    {
      id: 'mt-water', title: 'Darker water at runtime', styles: ['streets-v4', 'streets-v4'], cam: { center: C, zoom: 12.5 },
      ask: 'A customer wants darker water in MapTiler Streets without forking the style. Your colleague\'s line does nothing. Why, and what do you write instead?',
      before: `// Task: darker water in MapTiler Streets, changed at runtime.
map.setPaintProperty('water-fill', 'fill-color', '#2a5d8f'); // a guessed layer id`,
      after: `// Find layers by WHAT they draw (source-layer + type), not by guessing ids:
// ids differ between styles and versions; the tile schema doesn't.
for (const layer of map.getStyle().layers) {
  if (layer.type === 'fill' && layer['source-layer'] === 'water') {
    map.setPaintProperty(layer.id, 'fill-color', '#2a5d8f');  // ✱ colour or expression
    // other options: 'fill-opacity' 0–1 · 'fill-outline-color' · 'fill-pattern' (sprite image)
  }
}
// Lines too? rivers live in source-layer 'waterway' (type 'line', 'line-color').`,
      explain: `<p>Three ways to customise a MapTiler basemap: <b>Map Designer</b> (no code, gives a style id), <b>edit the style.json</b> (big or precise changes, in Git), or <b>at runtime</b> in JavaScript (small or interactive tweaks). This is the third.</p>
<p>Runtime edits need the layer id, and ids are not a contract. The tile schema is: <code>source-layer: "water"</code> is water in every MapTiler style.</p>`,
      spot: `There's no layer called "water-fill", so the call fails with "does not exist" and nothing changes. And even a correct id breaks when the style is updated.`,
      say: { principle: 'Write changes against the schema, not against names that can change: customers get style updates without touching their code.', decision: 'Select layers by source-layer and type', compare: 'hard-coding a guessed layer id, which fails now and breaks on the next style release', execute: 'loop over map.getStyle().layers, match type fill and source-layer water, and call setPaintProperty on each match.' },
      careful: ['setPaintProperty changes this session only; for a lasting change use Map Designer or the style.json.', 'Darker water changes contrast for water labels: check their colour and halo.'],
      followups: [['How do you find layer ids quickly?', 'map.queryRenderedFeatures(point) on a click, or open the style in Maputnik.'], ['Why does this matter for MapTiler?', 'Customers reference styles by id; when the style is updated, their runtime code must keep working.']],
      ai: 'List every layer in this style whose source-layer is water or waterway, with its type and current colour. No changes yet.',
    },
    {
      id: 'mt-under', title: 'Your data under the labels', styles: ['streets-v4', 'streets-v4'], cam: { center: [17.25, 49.595], zoom: 13.2 },
      ask: 'Add the district polygons to MapTiler Streets. Right now they cover the street and place names. Fix the order and the look.',
      before: `map.addSource('districts', { type: 'geojson', data: LAB.landuse });
map.addLayer({ id: 'districts-fill', type: 'fill', source: 'districts',
  paint: { 'fill-color': ['match', ['get', 'class'], 'industrial', '#7a5bb5', '#e07a5f'] } });`,
      after: `map.addSource('districts', { type: 'geojson', data: LAB.landuse });
// layers draw first to last: put customer data just below the first label layer
const firstSymbolId = map.getStyle().layers.find((l) => l.type === 'symbol').id;
map.addLayer({ id: 'districts-fill', type: 'fill', source: 'districts',
  paint: {
    'fill-color': ['match', ['get', 'class'], 'industrial', '#7a5bb5', '#e07a5f'], // ✱ match: category → colour
    'fill-opacity': 0.45            // ✱ 0–1: let roads and buildings show through
    // other options: 'fill-outline-color' · 'fill-pattern' · 'fill-antialias'
  } }, firstSymbolId);              // beforeId = insert under this layer
map.addLayer({ id: 'districts-line', type: 'line', source: 'districts',
  paint: { 'line-color': '#b5523b', 'line-width': 1.5 } }, firstSymbolId);`,
      explain: `<p><code>map.addLayer(layer, beforeId)</code>: the second argument inserts the layer <i>before</i> (under) that one. Customer data usually sits just below the labels, so names stay readable. MapTiler's own samples do exactly this.</p>
<pre>background → landcover → water → roads → buildings → <b>your data</b> → labels</pre>`,
      spot: `Without beforeId the layer goes on top of everything, so the solid fill hides the labels, and at full opacity it hides the roads too.`,
      say: { principle: 'Leave room for data, and labels always win: the basemap is context, the customer\'s data is the message, and names hold both together.', decision: 'Insert under the first symbol layer, semi-transparent with a thin outline', compare: 'adding it on top at full opacity, which buries the names and the street grid', execute: 'find firstSymbolId from getStyle().layers, pass it as beforeId to addLayer, set fill-opacity around 0.45 and add a line layer for edges.' },
      careful: ['"First symbol layer" can be a road shield or a POI depending on the style; check where it lands.', 'A data-viz map may need the basemap quieter, not the data paler (next exercise).'],
      followups: [['Why not above the labels with a halo?', 'Then every label sits on the data colour and needs another halo; under the labels is simpler and is the convention.']],
      ai: 'Given this style\'s layer list, where should a semi-transparent choropleth go so labels and road casings still read? Name the layer to insert before.',
    },
    {
      id: 'mt-poi', title: 'Only transit POIs (setFilter)', styles: ['streets-v4', 'streets-v4'], cam: { center: C, zoom: 15.2 },
      ask: 'Show only bus and railway POIs. After the change the map fills with icons that used to be hidden at this zoom. What went wrong?',
      before: `for (const l of map.getStyle().layers) {
  if (l['source-layer'] === 'poi') {
    map.setFilter(l.id, ['in', ['get', 'class'], ['literal', ['bus', 'railway']]]);
  }
}`,
      after: `for (const l of map.getStyle().layers) {
  if (l['source-layer'] !== 'poi') continue;
  const original = map.getFilter(l.id);        // the designer's rank / zoom rules
  const mine = ['in', ['get', 'class'], ['literal', ['bus', 'railway']]];  // arrays need literal
  // setFilter REPLACES the filter, so keep the original and add mine
  map.setFilter(l.id, original ? ['all', original, mine] : mine);
  // or switch a layer off entirely: map.setLayoutProperty(l.id, 'visibility', 'none')
}`,
      explain: `<p><code>setFilter</code> replaces a layer's filter. MapTiler's POI layers already filter by rank and zoom, so replacing it throws away that hierarchy. Combine: <code>["all", original, mine]</code>.</p>
<p>Also: lists inside expressions need <code>["literal", …]</code>, and <code>visibility: "none"</code> switches a whole layer off.</p>`,
      spot: `The original filter (ranks per zoom) is replaced, so every bus stop and station in the tile shows at once.`,
      say: { principle: 'What appears, what drops out and what wins: a runtime change should narrow the designer\'s hierarchy, not erase it.', decision: 'Combine my filter with the original one', compare: 'replacing the filter, which also removes the rank rules and floods the map', execute: 'read getFilter, wrap ["all", original, mine] with the list in literal, and fall back to mine when there was no filter.' },
      careful: ['If the original is a legacy filter (["==", "class", "x"]), it can\'t be mixed with expressions in one "all"; convert it first.', 'Check the class values: OpenMapTiles uses "bus" and "railway".'],
      followups: [['Filter or a new layer?', 'For a lasting product feature, a dedicated transit layer in the style; for a toggle, setFilter on the existing ones.']],
      ai: 'Here is the current filter of a POI layer. Write the combined filter that keeps it and adds class in [bus, railway]. Warn me if the original is legacy syntax.',
    },
    {
      id: 'mt-3d', title: '3D buildings on a flat style', styles: ['streets-v4', 'streets-v4'], cam: { center: C, zoom: 16, pitch: 60, bearing: -20 },
      ask: 'Turn on 3D buildings in MapTiler Streets. The snippet you were given throws an error and would cover the labels.',
      before: `map.addLayer({
  id: 'building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building',
  paint: { 'fill-extrusion-color': '#888888', 'fill-extrusion-height': ['get', 'render_height'] }
});`,
      after: `const style = map.getStyle();
// the vector source's id differs between styles: read it, don't assume 'openmaptiles'
const src = Object.keys(style.sources).find((k) => style.sources[k].type === 'vector');
const firstSymbolId = style.layers.find((l) => l.type === 'symbol').id;
map.addLayer({
  id: 'building-3d', type: 'fill-extrusion', source: src, 'source-layer': 'building', minzoom: 14,
  filter: ['!=', ['get', 'hide_3d'], true],                       // parts flagged "don't extrude"
  paint: {
    'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'render_height'],
      0, '#e8e2d8', 50, '#cfc6b8', 150, '#a99f92'],                // ✱ darker with height
    'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'],
      14, 0, 15.5, ['get', 'render_height']],                      // ✱ grow in, zoom top-level
    'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'],
      14, 0, 15.5, ['get', 'render_min_height']],                  // ✱ walls start here
    'fill-extrusion-opacity': 0.9                                   // one value per layer
    // other options: 'fill-extrusion-vertical-gradient' (default true) · 'fill-extrusion-pattern'
  } }, firstSymbolId);
map.setLight({ anchor: 'viewport', intensity: 0.4, position: [1.15, 315, 40] }); // NW, like the hillshade`,
      explain: `<p>OpenMapTiles buildings carry <code>render_height</code> and <code>render_min_height</code>. A <b>fill-extrusion</b> layer turns them into 3D. Read the vector source id from the style (in MapTiler styles it isn't called "openmaptiles"), insert under the labels, and grow heights in with zoom so 3D doesn't pop.</p>`,
      spot: `"openmaptiles" is not a source in this style, so addLayer fails. Without beforeId the extrusions would draw over the labels, and a flat grey hides the skyline.`,
      say: { principle: '3D by scale and symbolic realism: real heights so places are recognisable, appearing gradually, in quiet colours under the labels.', decision: 'Extrusions that grow in from z14 to z15.5, coloured lighter-to-darker by height, under the labels with a north-west light', compare: 'a constant grey extrusion on top of everything that snaps in at once', execute: 'read the vector source id from getStyle, add fill-extrusion with zoom interpolate on height and base, insert before the first symbol layer, and setLight to match the hillshade direction.' },
      careful: ['If the style already has a fill-extrusion layer, hide it, or you\'ll draw buildings twice.', 'Light is global: it changes every extrusion and model in the style.'],
      followups: [['MapTiler\'s Buildings tileset?', 'It adds ids, height_min, roof_shape and colours: better for hover with feature-state and for LoD2 roofs.']],
      ai: 'Write a fill-extrusion layer for OpenMapTiles buildings that grows in between z14 and z15.5, inserted under labels, and tell me which fields I depend on.',
    },
    {
      id: 'mt-names', title: 'English labels without losing names', styles: ['streets-v4', 'streets-v4'], cam: { center: [17.4, 49.6], zoom: 9.5 },
      ask: 'Switch the labels to English. After the change many towns have no label and road numbers show nonsense. Fix it.',
      before: `for (const l of map.getStyle().layers) {
  if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
    map.setLayoutProperty(l.id, 'text-field', ['get', 'name:en']);
  }
}`,
      after: `for (const l of map.getStyle().layers) {
  const tf = l.layout && l.layout['text-field'];
  // only label layers that show a name (skip road refs, house numbers, elevations)
  if (l.type !== 'symbol' || !tf || !JSON.stringify(tf).includes('name')) continue;
  map.setLayoutProperty(l.id, 'text-field',
    ['coalesce', ['get', 'name:en'], ['get', 'name']]);  // ✱ English, else the local name
  // other option: ['format', …] for two lines (English small, local name large)
}
// With the MapTiler SDK this is one call: map.setLanguage(maptilersdk.Language.ENGLISH)`,
      explain: `<p>Tiles carry <code>name</code> and translations such as <code>name:en</code>. Many places have no English name, so <code>coalesce</code> falls back to the local one. Only label layers that show a name should change: road shields show <code>ref</code>, house numbers <code>housenumber</code>.</p>
<p>The MapTiler SDK's <code>setLanguage</code> does this for you: it rewrites name-based symbol layers on MapTiler sources and remembers the original, so you can switch back.</p>`,
      spot: `name:en is null for most small towns, so their labels vanish. And every symbol layer was rewritten, including road numbers and house numbers, which don't use names.`,
      say: { principle: 'Never lose a label, and change only what you mean to change.', decision: 'coalesce(name:en, name) on name-based label layers only', compare: 'overwriting every text-field with name:en, which blanks towns and breaks shields', execute: 'loop the symbol layers, skip any text-field that doesn\'t use a name field, and set coalesce of English then local; in the SDK, setLanguage.' },
      careful: ['Keeping name fields consistent across the style is what makes setLanguage possible: a design rule, not only code.', 'Different scripts need the right glyph ranges on the font server.'],
      followups: [['What is "visitor" mode?', 'Two lines: English small on top, local name larger below, when both exist and differ.']],
      ai: 'List the symbol layers in this style and what field each text-field uses. Mark which should change for an English map and which must stay.',
    },
    {
      id: 'mt-terrain', title: 'Terrain and hillshade from MapTiler', styles: ['dataviz-light', 'dataviz-light'], cam: { center: [17.23, 50.06], zoom: 11.6, pitch: 60, bearing: 160 },
      ask: 'Add relief to the Jeseníky mountains. The quick version is dark, sits on top of the roads and looks spiky. Make it readable.',
      before: `map.addSource('dem', { type: 'raster-dem',
  url: 'https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=' + KEY });
map.addLayer({ id: 'hillshade', type: 'hillshade', source: 'dem',
  paint: { 'hillshade-exaggeration': 1, 'hillshade-shadow-color': '#000000' } });
map.setTerrain({ source: 'dem', exaggeration: 3 });`,
      after: `const dem = { type: 'raster-dem', url: 'https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=' + KEY };
map.addSource('dem', dem);       // for shading
map.addSource('dem-3d', dem);    // for the 3D surface: MapLibre advises separate sources
const roads = map.getStyle().layers.find((l) => l['source-layer'] === 'transportation');
map.addLayer({ id: 'hillshade', type: 'hillshade', source: 'dem', paint: {
  'hillshade-method': 'multidirectional',               // 'standard' | 'basic' | 'combined' | 'igor' | 'multidirectional'
  'hillshade-illumination-direction': [270, 315, 0, 45], // degrees light comes FROM: W, NW, N, NE
  'hillshade-illumination-altitude': [30, 30, 30, 30],   // 0 horizon (hard) … 90 overhead (flat), default 45
  'hillshade-shadow-color': ['#6b6250'],                 // warm grey reads softer than black
  'hillshade-highlight-color': ['#ffffff'],              // transparent = shadows only
  'hillshade-exaggeration': 0.35                         // 0–1, 0.2–0.4 keeps it as context
  // other option: 'hillshade-illumination-anchor': 'viewport' (default) | 'map'
} }, roads && roads.id);          // under the roads
map.setTerrain({ source: 'dem-3d', exaggeration: 1.5 });   // say that it's exaggerated
map.setLight({ anchor: 'viewport', intensity: 0.4, position: [1.15, 315, 40] }); // same NW light`,
      explain: `<p>MapTiler's <b>Terrain-RGB v2</b> is a <code>raster-dem</code> source. It feeds two things: the <b>hillshade</b> layer (shading) and <b>setTerrain</b> (the 3D surface). Use two source ids for them. Put the hillshade under the roads, keep its strength around 0.35, light it from the north-west and align the root light with it.</p>`,
      spot: `Black shadows at full strength over the roads and labels make the map muddy; 3× exaggeration turns hills into spikes; one shared source can lower the quality of both shading and mesh.`,
      say: { principle: 'Make terrain readable, honestly, and use one light: relief supports the map, it doesn\'t compete with it.', decision: 'Soft multidirectional hillshade under the roads, NW light everywhere, 1.5× terrain that I name as exaggerated', compare: 'a black single-light hillshade on top of everything with 3× spikes', execute: 'two raster-dem sources from terrain-rgb-v2, a hillshade inserted before the first transportation layer with warm shadows at 0.35, setTerrain at 1.5 and setLight at azimuth 315.' },
      careful: ['With the SDK, wait for loadWithTerrain before a flyTo, or the camera moves before the ground has height.', 'More exaggeration on plains, less in mountains: say so in the legend or notes.'],
      followups: [['Hillshade exaggeration vs terrain exaggeration?', 'The first is shading strength 0–1; the second multiplies real heights in 3D.']],
      ai: 'Explain what each hillshade paint property does in one line, then suggest values for a quiet basemap where relief is context, not data.',
    },
    {
      id: 'mt-dataviz', title: 'Streets or Dataviz for a choropleth?', styles: ['streets-v4', 'dataviz-light'], cam: { center: [17.25, 49.595], zoom: 13.2 },
      ask: 'A customer puts a choropleth on Streets and it\'s hard to read. What do you recommend, and what would you change if they must stay on Streets?',
      before: `// left: Streets · right: Dataviz Light. Same data, same code on both.
map.addSource('districts', { type: 'geojson', data: LAB.landuse });
const firstSymbolId = map.getStyle().layers.find((l) => l.type === 'symbol').id;
map.addLayer({ id: 'districts-fill', type: 'fill', source: 'districts',
  paint: { 'fill-color': ['match', ['get', 'class'], 'industrial', '#7a5bb5', '#e07a5f'], 'fill-opacity': 0.6 } },
  firstSymbolId);`,
      after: null,
      explain: `<p>MapTiler ships <b>reference styles</b> (Streets, Outdoor, Dataviz, Satellite, Backdrop, Base…) and <b>variants</b> (light, dark, pastel…). A reference style sets the purpose and level of detail; a variant changes the colour scheme. Dataviz and Backdrop are designed to sit under data.</p>
<p>If they must stay on Streets: hide most POIs, desaturate landuse and parks, thin grey roads without casings at low zoom, grey road labels, keep place labels with halos, lighten water. That's essentially how a variant is designed.</p>`,
      spot: `Streets' coloured roads, parks and POIs compete with the choropleth's colours, so the data has no clear figure-ground.`,
      say: { principle: 'Leave room for data: the basemap should step back so the customer\'s message comes forward.', decision: 'Start from Dataviz (or Backdrop with relief)', compare: 'adapting Streets layer by layer, which is slower and ends up re-designing a variant', execute: 'swap the style id to dataviz-light and keep the overlay under the first symbol layer; if Streets is required, hide POIs, grey the roads and desaturate landuse with runtime setPaintProperty.' },
      careful: ['Test the choropleth colours against both light and dark variants.', 'Labels must still read over the data: check halos.'],
      followups: [['What makes a good data-viz basemap?', 'Low saturation, few colours, thin roads, labels kept but quiet, water distinguishable but light.']],
      ai: 'Compare MapTiler Streets and Dataviz as a base for a red–purple choropleth: list what competes with the data in each.',
    },
  ];

  const KEY = window.MAPTILER_API_KEY || '';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LAB = window.LAB_DATA;

  $('mtList').innerHTML = MT.map((e) => `<button data-id="${e.id}">${esc(e.title)}</button>`).join('');
  let cur = MT[0], mapA = null, mapB = null, sync = false, mineCode = null;
  const errA = [], errB = [];
  const showErrs = () => { $('mtErrs').textContent = [...errA.map((m) => 'Before: ' + m), ...errB.map((m) => 'Right: ' + m)].join('\n'); };
  const styleUrl = (id) => `https://api.maptiler.com/maps/${id}/style.json?key=${KEY}`;

  function run(map, styleId, code, errs) {
    const tok = (map._tok = (map._tok || 0) + 1);
    try { map.setTerrain(null); } catch { /* style not loaded yet */ }
    map.setStyle(styleUrl(styleId), { diff: false });
    map.once('style.load', () => {
      if (tok !== map._tok || !code) return;
      try { new Function('map', 'maplibregl', 'LAB', 'KEY', code)(map, maplibregl, LAB, KEY); }
      catch (err) { errs.push(err.message); showErrs(); }
    });
  }
  function makeMap(el, errs) {
    const m = new maplibregl.Map({ container: el, style: styleUrl('streets-v4'), center: C, zoom: 12, maxPitch: 75, attributionControl: { compact: true } });
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    m.on('error', (e) => { const msg = e.error?.message || String(e.error); if (!/Failed to fetch|AbortError/.test(msg)) { errs.push(msg); showErrs(); } });
    return m;
  }
  function draw(rightCode) {
    errA.length = 0; errB.length = 0; showErrs();
    const cam = { center: cur.cam.center, zoom: cur.cam.zoom, pitch: cur.cam.pitch || 0, bearing: cur.cam.bearing || 0 };
    sync = true; mapA.jumpTo(cam); mapB.jumpTo(cam); sync = false;
    run(mapA, cur.styles[0], cur.before, errA);
    run(mapB, cur.styles[1], rightCode ?? (cur.after || cur.before), errB);
  }
  function tabs(which) {
    document.querySelectorAll('#mtTabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === which)));
    const e = cur, y = e.say;
    $('mtBody').innerHTML = {
      concept: e.explain,
      spot: `<div class="spoil hidden" id="mtSpoil"><p>${e.spot}</p></div>`,
      say: `<div class="say3"><div><b>Principle used</b><p>${esc(y.principle)}</p></div><div><b>Stylistic decision</b><p>${esc(y.decision)}. <span class="vs">Compared with:</span> ${esc(y.compare)}.</p></div><div><b>How I execute it</b><p>${esc(y.execute)}</p></div></div>`,
      careful: '<ul>' + e.careful.map((c) => `<li>${esc(c)}</li>`).join('') + '</ul>' + '<dl class="fu">' + e.followups.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('') + '</dl>',
      model: e.after ? `<pre>${esc(e.after)}</pre>` : '<p>This one is a decision, not a code fix: the right map uses the Dataviz style with the same code.</p>',
      ai: `<pre style="white-space:pre-wrap">${esc(e.ai)}</pre>`,
    }[which];
    const sp = $('mtSpoil'); if (sp) sp.addEventListener('click', () => sp.classList.remove('hidden'), { once: true });
  }
  function select(id) {
    cur = MT.find((e) => e.id === id) || MT[0]; mineCode = null;
    document.querySelectorAll('#mtList button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === cur.id)));
    $('mtAsk').textContent = cur.ask;
    $('mtTitle').textContent = 'MapTiler · ' + cur.title;
    $('mtEd').value = cur.before;
    $('mtRight').textContent = cur.after ? 'After' : 'Dataviz';
    tabs('concept');
    if (mapA) draw();
  }
  $('mtList').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.id); });
  $('mtTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tabs(b.dataset.t); });
  $('mtRun').onclick = () => { if (!mapA) return; mineCode = $('mtEd').value; $('mtRight').textContent = 'My code'; draw(mineCode); };
  $('mtReset').onclick = () => { $('mtEd').value = cur.before; $('mtRight').textContent = cur.after ? 'After' : 'Dataviz'; if (mapA) draw(); };
  $('mtModel').onclick = () => { if (cur.after) $('mtEd').value = cur.after; };
  $('mtEd').addEventListener('keydown', (e) => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const t = e.target, s = t.selectionStart; t.setRangeText('  ', s, t.selectionEnd, 'end'); } });

  select(MT[0].id);
  if (!KEY) {
    $('mtMaps').style.display = 'none';
    $('mtMaps').insertAdjacentHTML('afterend', `<div class="nokey"><b>No MapTiler key on this page, so the live maps are off.</b> The code, coaching and model answers below all work.
      To run it: locally, copy <code>env.example.js</code> to <code>env.js</code> and paste your key (env.js is gitignored);
      on GitHub Pages, add the repository secret <code>MAPTILER_API_KEY</code> (the workflow writes env.js at deploy time).
      Allow your origins (localhost, your github.io) for the key in MapTiler Cloud. Claude artifacts can't load MapTiler tiles, so this part runs locally or on Pages.</div>`);
    ['mtRun'].forEach((i) => ($(i).disabled = true));
    return;
  }
  // only start the two MapTiler maps when the section scrolls into view (saves tile requests)
  const io = new IntersectionObserver((ents) => {
    if (!ents.some((e) => e.isIntersecting) || mapA) return;
    mapA = makeMap('mtA', errA); mapB = makeMap('mtB', errB);
    const link = (a, b) => a.on('move', () => { if (sync) return; sync = true; b.jumpTo({ center: a.getCenter(), zoom: a.getZoom(), pitch: a.getPitch(), bearing: a.getBearing() }); sync = false; });
    link(mapA, mapB); link(mapB, mapA);
    mapA.once('load', () => draw());
    io.disconnect();
  }, { rootMargin: '200px' });
  io.observe($('mtMaps'));
})();
