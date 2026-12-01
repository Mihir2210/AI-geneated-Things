# The Ink Atelier

**Type a name. Watch it become calligraphy.**

A tiny, self-contained website that turns a typed name into handwritten calligraphy on textured
paper, animates the ink being written, and exports the result as a high-resolution PNG.

Built with plain HTML, CSS and JavaScript — no framework, no build step, no package dependencies.

---

## Features

- **Four calligraphy hands** — Signature, Pointed Pen, Copperplate and Brush.
- **Five ink colours** — noir, sepia, indigo, burgundy and moss.
- **Writing animation** — the name is revealed left to right while the gold flourish draws itself in.
- **Automatic fitting** — every name is measured at runtime and scaled to sit comfortably on the card,
  from a three-letter nickname to a long double-barrelled surname. The flourish scales with it.
- **PNG export** — redraws the piece on a 2400 × 1500 canvas with parchment, grain, border and swash.
- **Shareable state** — the name, hand and ink are stored in the URL and in `localStorage`.
- **Responsive** — works from a 320 px phone to a wide desktop card.
- **Considerate** — respects `prefers-reduced-motion`, and falls back to system script fonts if the
  web fonts cannot be loaded.

## Quick start

No installation required.

```sh
git clone <your-repo-url>
cd <your-repo>
```

Then open `index.html` in a browser.

Optionally serve it locally:

```sh
python -m http.server 8000
# visit http://localhost:8000
```

## Usage

1. Type a name on the home page.
2. Pick a hand and an ink colour.
3. Press **Enter** or click **Inscribe**.
4. Save the piece as a PNG, or choose **Write another**.

## URL parameters

A composition can be opened directly, which makes it easy to bookmark or share:

| Parameter | Values                                         | Default     |
| --------- | ---------------------------------------------- | ----------- |
| `name`    | Any name, up to 32 characters                  | —           |
| `style`   | `signature`, `pointed`, `copperplate`, `brush` | `signature` |
| `ink`     | `noir`, `sepia`, `indigo`, `burgundy`, `moss`  | `noir`      |

```text
index.html?name=Amelia+Hart&style=copperplate&ink=indigo
```

## How it works

- **Fitting** — the name is measured in SVG at a fixed size, then the font size is solved so the text
  spans the card. Very long names are gently condensed with `textLength` instead of overflowing.
- **Reveal** — a `clip-path` inset animates across the text group, so the letters appear to be written.
- **Flourish** — the ornamental paths use normalised `pathLength` with `stroke-dashoffset`, so they draw
  themselves after the name. Their width and position follow the measured text box.
- **Export** — the same composition is redrawn onto a `<canvas>` at 2400 × 1500 and downloaded as a PNG.

## Customizing

**Add an ink colour** — add an entry to `INKS` in `app.js`, then add a swatch button with
`data-ink="<key>"` and `style="--swatch: <hex>"` in `index.html`.

**Add a hand** — load the typeface in the Google Fonts `<link>`, add an entry to `STYLES`, then add a
`<button data-style="<key>">` to the `HAND` group.

**Change the paper copy** — edit the caption markup in `index.html` and the text drawn in
`downloadImage()` in `app.js`.

## Project structure

```text
.
├── index.html    # Home screen and studio card
├── styles.css    # Ink-and-paper theme, layout, animations
├── app.js        # State, fitting, reveal, URL persistence, PNG export
└── README.md
```

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. The site relies on SVG text measurement,
CSS `clip-path` animations and the Canvas API — all long-standing features. Older browsers still
render the page; motion and export quality may vary.

## License

No license has been chosen yet. If you publish this repository, add a `LICENSE` file — MIT is a
good default for a project like this.

## Acknowledgements

Typefaces: Great Vibes, Mrs Saint Delafield, Pinyon Script and Alex Brush, served by
[Google Fonts](https://fonts.google.com).
