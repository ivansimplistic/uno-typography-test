---
name: code-review
description: >-
  Runs full UNO theme code review via uno-theme-codereview2: collect diff, validate-theme, optional
  Lighthouse/runtime, AI triage, HTML report. Trigger on "Code Review|TICKET|URL"
  or "code review", "review ticket", "cr2 review".
---

# UNO Code Review (cr2)

> **Canonical skill file (copy from here into theme repos):**  
> `C:\Desarrollo\Themekit\uno-theme-codereview2\.cursor\skills\uno-code-review\SKILL.md`  
> Destination in each theme: `.cursor/skills/uno-code-review/SKILL.md`

## Prerequisites (theme-only workspace)

- This folder is the **theme root** (`layout/theme.liquid` must exist).
- Sibling repo: `../uno-theme-codereview2` (clone `uno-theme-codereview2` next to the theme folder).
- One-time: `npm install` inside `../uno-theme-codereview2`.
- Local config: `code_review/code_review.cfg` (`storePassword`, `viewport`) — gitignored.
- **Theme version:** UNO Pro **v1.4.66+** (validate with cr2 JSON contract). Do not run on ≤ v1.4.65.
- **Validate + this skill are per-project:** use the theme’s existing `validate-theme.js` and this skill copy. Do **not** overwrite them with the latest from `uno-validate-theme` / cr2 mid-project just to run a review (new lint rules spam older themes). Shared cr2 may be updated when the team lead says so. See `../uno-theme-codereview2/COMPATIBILITY.md`.

All shell commands below run with **cwd = theme root** (this workspace folder).

## Prompt format

```
Code Review|TICKET|URL|CHECKS
```

| Segment | Required | Notes |
|---------|----------|-------|
| `Code Review` | Yes | Trigger |
| TICKET | Yes | e.g. `SIP-342` |
| URL | Yes | Use `-` if checks omit `L` |
| CHECKS | No | Default `VLA`. `V` `L` `A` |

Examples:
- `Code Review|SIP-342|https://store.com/pages/foo?preview_theme_id=123`
- `Code Review|SIP-342|-|V`
- `Code Review|SIP-342|https://store.com/products/x|VL`

## Steps (execute in order)

1. Verify cwd is theme root (`layout/theme.liquid` exists).
2. Parse pipe-separated prompt; validate URL if `L` in checks.
3. Read `code_review/code_review.cfg` for `storePassword` and `viewport` only.
4. **Shell (collect):** always pass **`--force`** so `code_review/temp/` is wiped and every run produces fresh diff, validate, Lighthouse, and runtime data (without `--force`, a prior `cursor-triage.json` can skip collect and reuse stale `temp/`).
   `node ../uno-theme-codereview2/review.js --ticket TICKET --url "URL" --checks CHECKS --force`
   (omit `--url` when URL is `-` and checks omit `L`).
   Collect also runs the Hidden rendered content audit: added global CSS hiding or exact rendered `hide` classes become `pi-hidden-###` possible issues for triage, not automatic final findings.
5. If `code_review/temp/cursor-prompt.md` exists and not human-only:
   - Read and execute triage task.
   - **Write** `code_review/temp/cursor-triage.json` (and `cursor-findings.json` if `A` in checks) using Write tool. Match `ticket` and `runId` from `run-manifest.json`.
   - For semantic findings, report only issues introduced in the ticket diff that still exist in current HEAD/workspace. If the diff shows a problem but the current file content already fixes it, omit it from `cursor-findings.json` and record it only as dismissed/resolved when useful.
   - **Observable defects only:** report real breaks (markup/Liquid, XSS/escaping, wrong behavior, a11y, permanently hidden features). Do **not** report speculative hardening (“assumes `window.X` exists”, missing null-checks, optional chaining) when the theme already defines that contract via load order. Prefer fail-loud over silent guards that hide regressions. This bar does not apply to `checkPossibleTypographyOverride`.
   - **HTML in settings and content:** do not report missing `| escape` when a setting or content field is printed inside an element (`{{ block.settings.text }}`, article excerpt, title, content). The admin may enter HTML. `strip_html` does not make it a finding. Still report missing `| escape` in HTML attributes and missing `| json` in JS/JSON literals. The same rule is in the generated triage prompt.
   - **checkPossibleTypographyOverride:** `likely` is already in the report. Do not dismiss it and do not re-state it. Triage items for this check are `possible` only. Do not dismiss those because the CSS uses `var(--heading-font-family)`, `var(--body-font-family)`, or `var(--scheme-…)`. Those variables are the override. Judge each id on its own. The same rule is in the generated triage prompt.
   - **Disproportionate changes (exception to observable-defects-only):** flag when the diff adds substantial new logic (listeners, state, timers, wrappers, helpers) where a small change to existing code achieves the same behavior — e.g. moving a call into an existing listener, or a `data-*` guard instead of rewiring listeners. Report only if you can name the concrete smaller alternative (which existing line or mechanism to reuse, approx. lines). Low severity, non-blocking. Do not flag style preferences or refactors of similar size.
   - **`diffSnippet` rules (critical):** each finding’s `diffSnippet` must be an **exact contiguous substring** copied from the current workspace file at `file` (same characters and whitespace). Never paraphrase; never use `...`, `…`, or `[truncated]`. Prefer 1–3 short exact lines. Merge runs an exact `includes()` check against the file — truncated/paraphrased snippets cause false “already fixed” dismissals and a second report.
   - **Before merge:** verify every `cursor-findings.json` issue snippet is present in its file. Fix any miss, then continue. Example:

     ```bash
     node -e "const fs=require('fs');const f=JSON.parse(fs.readFileSync('code_review/temp/cursor-findings.json','utf8'));for (const i of f.issues||[]){const cur=fs.readFileSync(i.file,'utf8').replace(/\r\n?/g,'\n');const sn=String(i.diffSnippet||'').replace(/\r\n?/g,'\n').trim();console.log(i.file+':'+i.line, cur.includes(sn)?'OK':'MISSING');}"
     ```
6. **Shell (merge):** repeat same `review.js` command with **`--open`** (no `--force`) — auto-detects JSON, builds final HTML, opens in browser:
   `node ../uno-theme-codereview2/review.js --ticket TICKET --url "URL" --checks CHECKS --open`
   (omit `--url` when URL is `-` and checks omit `L`).
   If merge already ran without `--open`, use instead:
   `node ../uno-theme-codereview2/scripts/open-report.js --ticket TICKET`
   Do **not** use `start`, `Start-Process`, or `open` directly — Cursor on Windows runs PowerShell where `start` fails.
7. Reply with report path, issue counts (including cross-ticket bucket if present), and partial/triage status if any. Do **not** re-merge solely to “fix” truncated snippets if step 5 verification already passed.

## Ticket attribution (automatic)

Collect still uses `firstTicket^..lastTicket` (net tree window). After validate-theme, cr2 **blames** file:line findings against `--ticket KEY` (generic; never hard-coded project keys):

- **ticket-scoped** (`code_review`): introducing commit subject matches `KEY,`
- **cross-ticket** (lower-priority section): other commits; badge shows `Introduced by <KEY|unknown> · <author> · <date>`
- **cssImportant carry**: suppressed when the introducing commit only rewrote a line that already had `!important`

## Current HEAD/workspace sanity check

The ticket diff remains the source for deciding what changed and what should be reviewed. During final merge, cr2 also checks file-backed findings against the current HEAD/workspace to avoid false positives from later commits (for example `shopify[bot]` Theme Customizer commits or another ticket).

If a finding has a verifiable `file` + `diffSnippet` and that exact snippet no longer appears in the current file, cr2 excludes it from the actionable HTML report and records it in `code_review/temp/current-state-dismissals.json` with `dismissed_current_state: "diff snippet no longer present in HEAD/workspace"`.

This filter is conservative: unverifiable findings are kept (including snippets that contain `...` / `…` / `[truncated]`), and Lighthouse/runtime findings are not dismissed automatically.

## Human triage fallback

If AI unavailable: tell user to edit `code_review/temp/cursor-triage.template.json` → save as `cursor-triage.json` → re-run step 6.

## Do not

- Audit files outside the diff.
- Search for orphan snippet references.
- Re-report Theme Check or validate-theme errors already in `output_validate.json`.
