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

## Files that are not the public site
`_build/` (generators and content sources), `_to_delete/` and this `CLAUDE.md` are blocked with 404 rules in `_redirects`.
