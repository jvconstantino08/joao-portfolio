# João Vitor Constantino — Portfolio

Static site (HTML + CSS + vanilla JS). No build step and no dependencies: Vercel serves the files as they are.

```
index.html               page content (English = source language, used for SEO)
assets/css/styles.css    all styles (design tokens at the top)
assets/js/i18n.js        Portuguese translations (one key per data-i18n attribute)
assets/js/world-map.js   dot-matrix world map (Global Mindset section)
assets/js/main.js        language switch, menu, active section, scroll reveals, copy email
assets/img/              optimized portrait (WebP + JPEG), Open Graph image, favicon
joao-photo.jpeg          original photo (kept as the source for the crops)
```

## Editing text

- English: edit the text directly in `index.html`.
- Portuguese: edit the value with the same key in `assets/js/i18n.js`.
- New text element: add `data-i18n="some.key"` in the HTML and the same key in `i18n.js`.

The language choice is saved in `localStorage` (`jvc-lang`). `?lang=pt` opens the Portuguese version directly.

## Domain

Current domain: https://joao-portfolio-seven.vercel.app — if it changes, update the canonical,
hreflang, og:url, og:image and twitter:image tags in `index.html`, plus `robots.txt` and `sitemap.xml`.

## Local preview

```
python3 -m http.server 8000
# open http://localhost:8000
```
