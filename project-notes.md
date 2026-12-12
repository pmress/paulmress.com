# Project notes

## 2026-12-12 — Design-system drift fixes (post-repositioning audit)

- Templates: `templates/partials/nav.html` now About / Story / Contact (was
  the pre-Dec 12 Lab / Thinking / About); `footer.html` gained the missing
  `.footer-links--legal` row. Rendering `lab-experiment.example.json` now
  matches a live Lab page's nav and footer exactly.
- Tokens (Principle 01): new `--color-accent-hover`, `--color-accent-on-dark`,
  `--color-dark-line`, `--color-dark-ink-soft`, `--color-success-on-dark`,
  `--color-error-on-dark`, and reading widths `--measure-sm` (560px) /
  `--measure` (720px) / `--measure-lg` (780px). `.built-panel`, `.kicker-dark`,
  `.btn-primary:hover`, `.form-status` now use them; raw font sizes that
  equalled tokens swapped for the tokens. Built panel padding is now
  `clamp(--space-7, 5vw, --space-10)` (was 28px/56px), slightly roomier.
- Lab pages: per-page `<style>` block and raw-px inline styles replaced by
  shared classes (`.lab-main`, `.lab-finding`, `.statement--finding`,
  `.lab-implication(-text)`, `.lab-takeaway(-text)`, `.lab-postscript`,
  `.about-cta.next-question`). Implication width unified at 560px (Lab 7 and
  9-11 were 620px). Section labels Method / The experiment / Finding /
  Implication / Postscript are now `h2.kicker` — fixes the h1→h3 skip the
  accessibility checker flagged on all 11 pages. Next Question buttons all
  read "Read Experiment N →".
- Filter chips on /lab/ and /thinking/ are `<button aria-pressed>` inside a
  `role="group"` (were click-only spans, unreachable by keyboard).
- Copy: "Connect" → "Contact" on privacy/terms/ask-paul; /lab/ H1 is now
  "Can AI build a website? This one started as an experiment." (Paul's
  pick); lede says "finding" not "result"; /story/ intro lost "the same arc
  as the homepage" (Paul); Thinking dates now "Aug. 25, 2026" style;
  /design-system/ title uses "Dr. Paul Ress, DBA".
- /design-system/: Ongoing pill marked reserved, `.lab-hypothesis` and
  `.pull-quote` marked reserved, used-on captions corrected, Contact pattern
  demo rebuilt, new swatches + Reading widths group, and a new
  "Page-specific patterns" group documenting every live class that had no
  entry. Dead `.explore` and `.hero-note` CSS removed.
- `audit-site.py`: JS runtime state classes allowlisted so they stop showing
  as dead CSS. `content-manifest.json`: /lab/10/ registered; Drive-resynced
  pages' timestamps updated.
- Cache-bust: all pages now `styles.css?v=20261212b`, `script.js?v=20261212b`.
- Checks: audit-site.py clean (22 pages); accessibility_check.py 0 failures
  on all 23 pages checked (was 15); local-preview-check OK at 4 widths;
  pixel diff vs main shows only the intended changes.

## 2026-09-19 — Reduced-motion guard fix for `.scroll-cue` + related selectors

- Bug: `.scroll-cue span`'s `scroll-cue` animation had no
  `prefers-reduced-motion: reduce` coverage, so OS-level "reduce motion"
  users still saw it loop. Only the site's manual "Reduce motion" toggle
  (`html.a11y-motion-reduce`) stopped it.
- Root cause (found via Playwright render check, not visible from static
  CSS text): the site's `@media (prefers-reduced-motion: reduce)` block
  sits earlier in `styles.css` than the component rules it's meant to
  override. With matching selector specificity, plain CSS cascade order
  let the later, unguarded rule win even while the media query matched —
  so the guard block was silently non-functional for every selector in
  it (`.hero h1`, `.timeline-pulse`, `.steps-pulse`, `.frontier-node-glow`,
  `.frontier-node-core`, `.thinking-pulse-glow`), not just `.scroll-cue`.
- Fix: added `!important` to every declaration in that guard block
  (existing selectors + newly added `.scroll-cue span`,
  `.thought-nodes-pulse`, `.path-tracker-dot--live`,
  `.path-map-node--current .path-map-node-dot`). Verified via headless
  Chromium (Playwright) with `prefers-reduced-motion: reduce` emulated:
  all 10 selectors now compute `animation-name: none`.
- `scripts/accessibility_check.py` updated to read linked stylesheets
  (not just inline `<style>`) and check reduced-motion coverage
  per-selector instead of "does any guard exist anywhere."
- Cache-busting: bumped `styles.css?v=20260911` → `?v=20260919` on all
  30 pages that load it.
- `accessibility_check.py`: 0 reduced-motion failures across all 33 HTML
  files (was: 1 failure per page loading `styles.css`, before the fix).
  15 pre-existing, unrelated failures remain (`form-labels`,
  `heading-hierarchy` — not touched by this change). 1 warning
  (`templates/lab-experiment.template.html`'s `../../styles.css` href
  only resolves once the template is rendered into `lab/<slug>/`).
- `scripts/audit-site.py`: no drift, footer check OK across all 22 pages.
- Flagged, not edited: `/design-system/` (line ~1559) claims motion
  respects `prefers-reduced-motion` "everywhere," and `.scroll-cue` isn't
  documented there. Given the cascade-order bug above affected multiple
  selectors beyond `.scroll-cue`, that claim was inaccurate site-wide
  until this fix; may be worth a doc update.
