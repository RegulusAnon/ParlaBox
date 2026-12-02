# Parlabox - Your Parliament WikiBox simulator

**English** · [Português](README.pt.md) · [Русский](README.ru.md) · [Français](README.fr.md) · [Español](README.es.md)

A fully static, self-contained editor for **Wikipedia-style parliamentary composition wikiboxes** for **hypothetical or fictional** parliaments, assemblies and councils. Plain HTML + CSS + JavaScript, no backend, no build step, no dependencies. It runs on GitHub Pages or straight from your disk, online or offline.

![Preview](docs/preview.png)

## Features

- **Faithful Wikipedia look**: infobox `#f8f9fa` with a `1px solid #a2a9b1` border, black text, 88% font size, `line-height: 1.5em`, 22em width. Section headers in `#a2a9b1` with white text (customisable). Composition bars in the `{{Composition bar}}` style: `#AAAAAA` border, transparent empty part, `#CCCCCC` fill (or the entity colour), 100 px wide (adjustable).
- **Unlimited entities**: parties, federations, coalitions, government blocs, opposition blocs, caucuses and independents. Each has a name, abbreviation, colour (picker + hex field), seats, type and side.
- **Nesting at any depth**: parties inside federations, federations inside coalitions, and so on. Group seats are summed automatically.
- **Generated output**: a hemicycle diagram, a horizontal composition bar with a majority line, a list of political groups, and a wikitable with seats, percentages and individual bars.
- **Four views**: parties only, grouped (full hierarchy), top-level blocs only, and government × opposition. You can sort by editor order or by seat count.
- **Live updates** as you type.
- **PNG export** (1×–4×, white or transparent background). The image is drawn client-side on a canvas with no external library, so it works offline, and it repaints the exact layout and colours of the preview.
- **Other exports**: standalone HTML/CSS (inline styles), code to paste into Wikipedia/MediaWiki, and the hemicycle as SVG (ready for Wikimedia Commons).
- **Save/load the configuration as JSON**. The last state is also autosaved in the browser.
- **Five languages** (PT, EN, RU, FR, ES) for the whole interface and the generated wikibox terms (Government, Opposition, Seats, Percentage…).
- **Responsive** on desktop and mobile.

## Usage

1. Open `index.html` (or the GitHub Pages URL).
2. Pick a language in the top-right corner.
3. Fill in **General data**: name of the legislature, subtitle, total seats (`0` sums the seats automatically; anything above the sum becomes vacant seats) and an optional footnote.
4. In **Parties, federations, coalitions and blocs**:
   - **Add entity** creates a top-level entity.
   - `＋` adds a member inside an entity.
   - `⇥` puts the entity inside the one above, and `⇤` takes it out of its group.
   - `↑` / `↓` reorder entities, and `✕` removes one.
   - Members set to *Inherit from group* take their side from their parent.
5. Adjust **Display** and **Colours**.
6. Click **Export PNG**, or use the HTML, Wikipedia or SVG buttons.
7. Use **Save JSON** to keep your structure, and **Load JSON** to reopen it.

## Publishing on GitHub Pages

1. Create a repository (e.g. `parlabox`) and upload all the files, keeping the folder structure:
   ```bash
   git init
   git add .
   git commit -m "Parlabox"
   git branch -M main
   git remote add origin https://github.com/<username>/parlabox.git
   git push -u origin main
   ```
2. On GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select the branch `main` and the folder `/ (root)`, then click **Save**.
5. After a minute or two the editor is live at `https://<username>.github.io/parlabox/`.

The `.nojekyll` file is already included, so GitHub serves the files as they are.

## Hypothetical examples

The `examples/` folder contains three fictional structures. You can also load them from the **Hypothetical examples** menu.

| File | Structure | Seats | Shows |
|---|---|---|---|
| `nova-lusitania.json` | National Assembly of the Republic of Nova Lusitânia | 400 | A coalition containing a federation, plus opposition, independent and other sides |
| `valdoria.json` | Supreme Council of Valdoria | 101 | Government and opposition blocs, vacant seats, and the "parties only" view sorted by seats |
| `aurelia.json` | Congreso de la Unión Aureliana | 650 | A large chamber with two federations inside a coalition |

### JSON format

```json
{
  "version": 1,
  "settings": { "title": "…", "subtitle": "…", "totalSeats": 0, "view": "grouped", "headerColor": "#a2a9b1" },
  "entities": [
    { "name": "Coalition", "abbr": "C", "color": "#E4572E", "kind": "coalition", "side": "government",
      "children": [
        { "name": "Party A", "abbr": "PA", "color": "#D7263D", "seats": 88, "kind": "party", "side": "inherit", "children": [] }
      ] }
  ]
}
```

- `kind`: `party`, `federation`, `coalition`, `gov_bloc`, `opp_bloc`, `bloc`, `independent` or `other`.
- `side`: `government`, `opposition`, `independent`, `other` or `inherit` (children only).

## Project structure

```
index.html        app shell
css/app.css       editor interface
js/i18n.js        translations (pt, en, ru, fr, es)
js/presets.js     hypothetical examples
js/render.js      wikibox HTML generation + hemicycle
js/png.js         offline DOM → canvas → PNG renderer
js/app.js         editor logic
examples/         sample JSON files
```

## Notes

- This tool is meant for **hypothetical and fictional** structures. It is not affiliated with Wikipedia or the Wikimedia Foundation.
- Wikipedia does not allow `<canvas>` or inline images. The Wikipedia code therefore refers to the hemicycle as `[[File:…]]`: export the SVG, upload it to Commons with that name, and the code will display it.
- Licence: MIT.

---

**Powered by Patheon Team**
