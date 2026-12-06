# CET138 — Full Stack Development ePortfolio

A six-page portfolio built with hand-written HTML, CSS and JavaScript, plus one page
that demonstrates Bootstrap 5. No build step, no package manager, no network connection
required at runtime.

**Live:** <https://deepbikram.github.io/full-stack-A1/>

## Run it

Open `index.html` directly, or serve the folder so that relative paths and
`localStorage` behave exactly as they will when marked:

```
cd portfolio
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Structure

```
portfolio/
├─ index.html          Overview: the three layers, request lifecycle, stacks
├─ html.html           Structure, semantics, tables, native form validation
├─ css.html            Cascade, box model, flexbox, grid, tokens, container queries
├─ bootstrap.html      Grid, components, utilities, forms, trade-offs
├─ javascript.html     DOM, events, validation, localStorage, filtering, async
├─ report.html         Referenced written report (~1,500 words, Harvard style)
├─ assets/
│  ├─ styles.css       One stylesheet, organised in thirteen sections
│  └─ main.js          Shared behaviour + every demo, one guarded block each
└─ vendor/
   └─ bootstrap/       Bootstrap 5.3.3 CSS and JS, vendored so it works offline
```

## How it maps to the brief

| Requirement | Where it is demonstrated |
|---|---|
| What is full stack development? | `index.html` (layers, lifecycle, stacks) and `report.html` (referenced essay) |
| HTML | `html.html` — five demos, all native HTML |
| CSS | `css.html` — eight interactive demos |
| Bootstrap Framework | `bootstrap.html` — grid, components, utilities, forms, comparison |
| JavaScript | `javascript.html` — eight demos, each with the code that runs it |

Every technical page states the concept, shows a working demo, shows the code, and
explains what to notice. Nothing is a screenshot.

## Accessibility and quality decisions

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, logical outline.
- Skip link, visible `:focus-visible` ring, keyboard-operable controls.
- Demo state exposed through `aria-expanded`, `aria-pressed`, `aria-invalid` and
  `aria-live`, not colour alone.
- Theme preference stored in `localStorage` and applied before first paint.
- `prefers-reduced-motion` respected; print stylesheet included.
- Responsive from 320px up, with media queries and container queries.
- Bootstrap is loaded only on the page that demonstrates it, and vendored locally.

## Authorship

Authored by **Deep Bikram Thapa Chhetri** (student ID bj19io). The name appears in the hero signature,
every page footer and the report byline; the student ID appears in the report header.
Update the stated word count in `report.html` if you edit the essay substantially.

If your module requires the supplied cover sheet, fill in
`Assignment-Cover-Sheet.docx` and include it in the zip.

All content, examples and code in this folder are original.

## Browser support

Tested in Chromium and Safari. Uses `:focus-visible`, `color-mix()`,
`container-type`, `text-wrap: balance` and CSS nesting-free custom properties — all
supported in current evergreen browsers. `color-mix()` degrades to the declared
fallback colour in older browsers, so nothing disappears.
