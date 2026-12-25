# campaignautomation.co — rules for Claude

This repo is the source of truth for **campaignautomation.co** (formerly campaignautomation.ai). Portfolio-wide rules and the
registry of every site live in `davebussell/portfolio-hq`: read its CLAUDE.md too.

## How it deploys
- Netlify project `campaign-automation` (`52385967-c6d1-46d2-bc61-fbdbaf5e2faa`), **linked to this repo's `main`**.
  Every push to `main` deploys the repo root as it is (no build command, publish "."). Push only what should be live.
- GA4 `G-QK0ETT28BD` and Microsoft Clarity are added by Netlify snippet injection. Never put them in the files.
- Forms (`guide-access`, `templates`, `builder-application` and others) are Netlify Forms with `data-netlify="true"` in the
  source. Netlify strips that attribute from served pages, so never seed this repo from a crawl of the live site.

## History
- 2026-10-02: the site was folded into clickshift.ca/campaignautomation/ and this repo's `_redirects` sent every path there.
- 2026-12-06: Dave asked for it to be rebuilt as a standalone site on campaignautomation.co. It was deployed by upload
  (deploy `6b15c1da76ba6d075a25649d`): the tree of commit `ffe5185` with every `campaignautomation.ai` changed to
  `campaignautomation.co`, and the pre-October `_redirects` plus the www rule.
- 2026-12-08: that live state was committed here (it had never reached GitHub, so a push would have revived the old
  redirect to clickshift.ca), checked file by file against the live site. Same day, clickshift.ca/campaignautomation/*
  started forwarding here page by page, and campaignautomation.ai (project `campaignautomation-ai`) 301s every path here.
  Seven resource pages that had only ever lived on clickshift.ca/campaignautomation/resources/ (written 2026-10-05 to
  cover the old .ai search queries) were moved here with their articles-index links and sitemap entries, so every
  forwarded clickshift.ca page has a matching page here.
  **Never point this site back at clickshift.ca/campaignautomation/: that would now loop.**

- 2026-12-09: **light mode is the default; the original dark design is the dark mode** (Dave's request of 2026-12-08:
  "default be a light mode ... I like the feel of b2bhighlight.com"). Commit `40a6ff4`, deploy `6b199f9d518e0d0fb12073da`.
  `css/style.css` `:root` holds the light tokens; `:root[data-theme="dark"]` holds the original values token for token, so
  dark renders as before. Every page's `<head>` has a one-line script before the stylesheet that sets `data-theme` from
  localStorage `ca-theme` (default light) before first paint; `js/main.js` adds the switch to the header nav and the top
  of the phone menu. Light-only rules live under `:root:not([data-theme="dark"])` at the end of `style.css`.
  **Keep it that way:** never hard-code a theme colour. Use the tokens (`--canvas`, `--bone`, `--ink`, `--signal`,
  `--on-signal` for text on a signal fill, `--slate`, `--mist`, `--border`, and the `--*-rgb` triplets inside `rgba()`).
  The `_build/` generators carry the same head script.

- 2026-12-09: **links inside a page hero's paragraph take the site's link style in both themes.** Commit `5fc455d`, deploy
  `6b19a6610acf88c1e6c72b61`. The "automated campaign optimization" link on /automations/ (written by
  `_build/build-automations.js` into the `.page-hero` paragraph) had no rule and showed in browser blue. `css/style.css`
  now has `.page-hero p a` / `:hover` beside `.page-hero p`, the same as `.hero-sub a`: `--bone` text, a `--signal-rgb`
  underline, `--signal` on hover. Checked live at 375 and 1280 in light and dark: one h1, no sideways scroll.

- 2026-12-09: **home and audit page copy in plain words** (from ChatGPT's Dec 9 review). Commit `7021694`, deploy
  `6b19aedd188895fefb4e0714`. `index.html` (hand-written, not generated): the case-study figure's caption "CPA · 90 days ·
  TAI-logged" became "Cost per acquisition in 90 days, every change logged" (TAI, the Trigger-Action-Impact framework, is not
  explained on the home page); "Then the system compounds." became "Then the Strategy Portal keeps the recommendations current,
  month over month." (step 03); the photo band's "Guardrails are the lines on the court." became "Read-only by default. Every
  change logged and reversible." (what the Trust cards say). `/solutions/campaign-audit/`: the `audit-request` form requires
  four fields (name, email, website, monthly ad spend; the challenge box is optional), so "Three quick fields" and "Three
  fields at the top of this page" now say four. Field names unchanged. Checked live: the new strings, one h1, one GA4, one
  Clarity; `/CLAUDE.md` 404. Not changed: `/results/` still shows "TAI-logged" in its page meta, and the audit is not called
  paid on its own page, so the "Book your Audit" labels stay.

- 2026-12-15: **home hero says who the site is for** (advisory board: give each automation-family site one audience so the
  four don't compete for the same searches). Commit `8e1806b`, deploy `6b20b9ea388dbe29296ea9dc`. `index.html` hero-sub now opens
  "Built for in-house paid media teams who manage Google Ads and other ad accounts day to day." and the meta description leads
  with the same audience. Title, og/twitter descriptions and URLs unchanged. The sister sites: automatesales.co (B2B sales teams
  and sales ops), automatedemand.co (B2B demand generation leaders), auditdemand.com (not changed; served from another account).
- 2026-12-25: **footer's Automate Sales link points to automatesales.co** (the .ai domain has lapsed; page not found fixes, Dave by voice 2026-12-25, separate checker). Commit `a95b9d6`, deploy `6b2eb6cc8bec79ff78709db4`. Checked live.
- 2026-12-16: **/llms.txt tidied to the 2026-12-15 llms.txt checklist** (morning run work order, standing OK, separate checker
  PASS). Commit `04af634`, deploy `6b2289c788cc6fb14bf9b0ad`. All 20 own-domain links take the trailing slash (they answered 301),
  no em dashes, a description on every link, "All 123 guides" and "eight questions" as the pages say. llms.txt is kept by hand
  at the repo root. Checked live: /llms.txt 200 text/plain, byte-identical to the commit. Still open (its own order): every
  page's canonical and 182 of 190 sitemap URLs use the address without the slash, which 301s to the slash version.
- 2026-12-22: **canonicals, og:url, hreflang and the sitemap use the trailing-slash addresses** (Dave's yes in chat 2026-12-22, separate checker; checked live at 375 and 1280). Commit `5d9d27e`. All 190 sitemap
  URLs answer 200 with no redirect. The six `_build/` generators write the same addresses.

- 2026-12-23: **one ending per form, true promises** (Dave's ask of 2026-12-23; reread as an outsider, no separate checker available). Commits `6742d1c`
  and `198557c`, deploy `6b2c116d0938e514e70275dd`. No email is sent automatically by this site, so no page may promise one. `templates` is now
  a "new packs" list (the seven files download from their own pages); `proposal-request` no longer promises a confirmation email or a
  2-hour reply (the three-proposals guarantee is unchanged); `tool-report` asks for a personal reply; `readiness-intake` has its own button
  label and ending per service (`INTAKE_BY_SERVICE` in the page); "Request portal access" goes to `/tools/readiness-score/?ref=portal`.
  Every one of these forms now shows its ending only after the post was accepted. `_build/build-templates.js` and `build-builders.js` carry the
  same text, but running them still drops the social tags the pages have: edit both by hand until that is fixed.

## Files that are not the public site
`_build/` (generators and content sources), `_to_delete/` and this `CLAUDE.md` are blocked with 404 rules in `_redirects`.
