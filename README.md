# Map style interview lab

A practice page for a map designer technical interview. Open `index.html` through any static server
(`python3 -m http.server` in this folder → http://localhost:8000). To put it online: Settings → Pages → Source: GitHub Actions; the workflow in `.github/workflows/pages.yml` publishes it on every push to `main`.

![Before and after for all 15 exercises](screenshots/before-after-sheet.png)

- **Primer**: match, step, case and interpolate, with a live evaluator that highlights which branch fires.
- **22 exercises** (including 7 match · step · case drills): a broken or weak GL JS style layer, a live before/after map pair, an editor with checks,
  and coaching tabs. The editor shows the code with an inline comment on every property's options (stripped before it runs). Answers follow: principle used → stylistic decision vs a comparison point → how I execute it.
- **Where I start**: the style built bottom-up in 7 steps, with the code each step adds.
- **How I use Claude**: the six-part brief (reader, scale, data, decision, limits, proof), weak vs strong prompts with critiques, a prompt builder.
- **MapTiler**: 7 runtime tasks on real MapTiler styles (needs your key in `env.js`, see below) and a one-screen foundations sheet.
- **Interview answers** (`answers.html`): 66 likely interview questions in two columns. Each answer runs principle → example → problem (if needed) → solution → what I'm open to.
- **Practice mode**: a random exercise with the answers hidden until you reveal them.

Everything is local: MapLibre GL JS 5.24.2 (`vendor/`, BSD-3 licence), Noto Sans glyphs (embedded in `fonts.js`, OFL, from protomaps/basemaps-assets),
and a made-up town (`data.js`) whose sources and fields follow the OpenMapTiles schema used by MapTiler tiles. No API key.

## MapTiler key

The MapTiler section needs a key; nothing else does.

- Local: `cp env.example.js env.js`, paste the key. `env.js` is gitignored.
- GitHub Pages: add the repository secret `MAPTILER_API_KEY`; the workflow writes `env.js` at deploy time. The key is then visible to visitors like any browser map key, so restrict it to your origins in MapTiler Cloud.
- Claude artifacts block MapTiler's servers, so there the section shows the code and coaching without live maps.
