# validate-theme.js

## What it is

Custom Node.js linter for UNO Shopify OS 2.0 theme conventions (locales, design tokens, CSS patterns, schema labels, template limits, and more). It complements **Shopify Theme Check**, which CI runs first; validate-theme runs second on every push.

The canonical source lives in the `uno-validate-theme` repo. Client theme repos vendor a copy of `validate-theme.js` (and this doc) at the theme root. There is no npm package — copy both files when upgrading (including to `theme-store-final-mainbranch` and client themes). After upgrading, also refresh `.cursor/skills/uno-code-review/SKILL.md` from `uno-theme-codereview2` when that skill changed.

**cr2** (ticket code review) calls validate-theme in **diff mode** with `--possible-issues`. See [uno-theme-codereview2 README](../uno-theme-codereview2/README.md) for that workflow.

---

## How to run

Run from the **theme root** (directory containing `layout/theme.liquid`, `snippets/`, `sections/`, etc.):

| Scenario | Command |
|----------|---------|
| After local edits (fast) | `node validate-theme.js --files snippets/foo.liquid,assets/bar.css` |
| Full theme (matches CI) | `node validate-theme.js` |
| From another directory | `node validate-theme.js -p ./path/to/theme` |
| Ticket diff (cr2 / PR review) | `node validate-theme.js -p ./theme --diff-file patch.txt --possible-issues --json-output out.json` |
| Run tests (this repo) | `node --test tests/` |

**Scoped files:** paths are relative to the theme root. Use a comma-separated list and/or repeat `--files`. Each path must be a regular file under `snippets/`, `sections/`, `blocks/`, `assets/`, `templates/`, or `config/`.

**Programmatic use:** `run(themePath, { files: [...], diff: parseUnifiedDiff(text), ... })` — exported from `validate-theme.js`.

**Exit codes:** `0` = no errors · `2` = one or more errors · `1` = CLI/config failure.

When printing errors to stderr, consecutive messages are separated by a blank line and `_______________________________________` for readability.

---

## Execution modes and which checks run

Defaults come from `DEFAULT_CFG` in `validate-theme.js`. Themes override via `validate-theme.cfg` at the theme root (`CONFIG`, `FILE_IGNORES`, `SUPPRESSED_NOTICES`).

### Mode A — Local / CI (full theme)

`node validate-theme.js` with **no** `--diff-file`.

- Scans the full theme, or only paths passed to `--files`.
- **17 enabled error checks** run on full file content (where each check applies).
- **4 diff-only checks are inactive** — they do nothing without a diff: `checkHtmlCommentsInLiquid`, `checkCssImportant`, `checkJsTimers`, `checkLiquidReplaceArity`.
- **Possible-issue checks do not run** (need `--diff-file` + `--possible-issues`).
- **`schemaJsonInvalid`** is always evaluated when `{% schema %}` blocks are parsed (not a `CONFIG` toggle).

#### Error checks in Mode A

| Check | What it tests |
|-------|---------------|
| **Locales & tokens** | |
| `checkHardcodedText` | Customer-visible prose in `snippets/`, `sections/`, `blocks/` `.liquid` must use `locales/en.default.json`. |
| `checkHardcodedHexColors` | Literal `#hex` in liquid, assets CSS/JS, and template `custom_css` — use CSS variables or Liquid instead. |
| `checkFontFamily` | Hardcoded `font-family` in liquid and assets unless allowlisted or wrapped in `var()` / Liquid. |
| `checkJsonCustomCss` | Hardcoded `font-family` in any `templates/*.json` `custom_css` field (hex handled by `checkHardcodedHexColors`). |
| **CSS conventions** | |
| `checkCssClassNaming` | Class names must be kebab-case; no `_` or `__` in markup (`snippets/`, `sections/`, `blocks/`) or assets CSS. |
| `checkCssEmptyRules` | Empty `{}` rule bodies in assets CSS and liquid `<style>` blocks. |
| `checkCssPxRem` | `px` lengths ≥ 8 in assets CSS and liquid `<style>` — prefer `rem` / `em` (1–7px allowed). |
| `checkCssHoverNotMobile` | Lines with `:hover` must include `.not-mobile` before the first `:hover` (desktop-only hover). |
| `checkStyleStaticCssLines` | More than 30 non-Liquid lines inside a liquid `<style>` block — move static CSS to an asset file. |
| `checkCssImportant` | *(inactive in Mode A)* — `!important` on added lines in assets CSS when a diff is provided. |
| **JS hygiene** | |
| `checkConsoleDebug` | `console.log`, `console.debug`, or `debugger` in liquid and assets JS. |
| `checkJsTimers` | *(inactive in Mode A)* — `setInterval` / `setTimeout` on added lines in assets JS when a diff is provided. |
| **Schema & templates** | |
| `checkSchemaLabelSentenceCase` | Sentence-case `label` strings in section and block `{% schema %}` JSON (with documented exceptions). |
| `checkTemplateSectionBlockCount` | Same block `type` repeated ≥ 10 times (default) within one section instance in `templates/*.json`. |
| `checkSettingsFavicon` | Non-empty favicon in `config/settings_data.json` (`current.settings.favicon` or `current.favicon`). |
| `schemaJsonInvalid` | Invalid JSON inside `{% schema %}` — always on, not configurable. |
| **Accessibility / semantics** | |
| `checkBtnSemantics` | Non-control elements with exact class `btn` must be `<a>`, `<button>`, `<input>`, or include `ignore-slide-tabindex`. |
| `checkHtmlCommentsInLiquid` | *(inactive in Mode A)* — HTML `<!-- -->` on added lines in liquid when a diff is provided. |
| **Disabled by default** | |
| `checkInlineStyles` | Off unless enabled in `validate-theme.cfg` — would restrict inline `style="..."` to display, CSS vars, and Liquid. |

---

### Mode B — Diff mode (`--diff-file`)

Used by **cr2** and optional local PR review. Pass a unified diff: `--diff-file path/to/changes.patch` (or `run(..., { diff })`).

#### Behavior vs Mode A

| Behavior | Mode A (full) | Mode B (diff) |
|----------|---------------|---------------|
| Most error checks | Whole file | **Added lines only** (`+` in diff hunks) |
| `checkTemplateSectionBlockCount` | All templates | **Still all templates** (not diff-filtered) |
| `checkSettingsFavicon` | Always | **Still always** (not diff-filtered) |
| `schemaJsonInvalid` | Always | **Still always** |
| `checkHtmlCommentsInLiquid` | **Off** | **On** — added lines in `snippets/`, `sections/`, `blocks/` |
| `checkCssImportant` | **Off** | **On** — added lines in `assets/*.css` / `*.css.liquid` |
| `checkJsTimers` | **Off** | **On** — added lines in `assets/*.js` / `*.js.liquid` |
| `checkLiquidReplaceArity` | **Off** | **On** — added lines in liquid with incomplete `replace` filters |
| `checkCssEmptyRules`, `checkCssPxRem`, `checkCssHoverNotMobile`, `checkBtnSemantics`, `checkStyleStaticCssLines` | Whole file | **Added lines only** |
| Notices (attribute text audit) | Whole theme | **Added lines only** |

All **17 enabled error checks** from Mode A still apply in Mode B; only the **scope** changes as above. The five diff-only checks **activate** only in Mode B.

---

### Mode B + `--possible-issues` (cr2 only, not CI)

Requires `--diff-file`. These are **not errors** — they do not affect the exit code. cr2 sends them to AI/human triage.

| Check | What it flags |
|-------|---------------|
| `checkPossibleEventListener` | `.addEventListener(` on added lines in liquid or assets JS. |
| `checkPossibleHardcodedSecret` | Patterns resembling hardcoded secrets (`api_key:`, `token=`, etc.) on added lines. |
| `checkPossibleCommentedCode` | Commented-out code blocks (HTML, Liquid, or JS comments that look like code) on added lines. |

CI runs `node validate-theme.js` **without** `--diff-file` or `--possible-issues`.

---

## CLI flags reference

| Flag | Description |
|------|-------------|
| `--path` / `-p <dir>` | Theme root (default: current directory) |
| `--files <paths>` | Comma-separated and/or repeated; paths relative to theme root |
| `--diff-file <path>` | Unified diff — enables diff mode |
| `--possible-issues` | Emit possible-issue findings (requires `--diff-file`) |
| `--json-output <path>` | Write `{ validateApiVersion, errors, possibleIssues }` JSON (used by cr2). Contract: `../uno-theme-codereview2/COMPATIBILITY.md` |
| `--notices-file <path>` | Write attribute-text notices to a file |
| `--suppress-notices` | Add all current notices to `SUPPRESSED_NOTICES` in cfg |
| `--suppress-notice "<key>"` | Add one notice: `file\|tag\|attr\|value` |
| `--skip-config` | Do not create `validate-theme.cfg` if missing (tests use `VALIDATE_THEME_SKIP_CONFIG=1`) |

**Inline guards** (disable/enable checks in a file region):

- HTML: `<!-- validation-disable:checkName -->` … `<!-- validation-enable:checkName -->`
- CSS/JS: `/* validation-disable:checkName */` … `/* validation-enable:checkName */`
- Liquid: `{% comment %}validation-disable:checkName{% endcomment %}` … enable variant
- Use `...-disable:all` / `...-enable:all` to skip every check in a region.

---

## Per-check reference

Detailed rules, scopes, and error formats. Defaults are in the tables above.

### checkHardcodedText

Scans `.liquid` files in `snippets/`, `sections/`, and `blocks/` for customer-facing text nodes that should live in `locales/en.default.json`.

- What it flags: visible text between HTML tags, e.g. `>Some text<`, and the same kind of copy when it spans lines (e.g. an opening tag at the end of a line, then text-only lines, then a line that starts the closing tag). Spans that contain Liquid delimiters (`{%`, `{{`, `%}`, `}}`) or obvious JS/CSS/JSON snippets are ignored (they are not treated as locale strings). It also flags **standalone prose lines** (no `<`, `>`, or Liquid delimiters on the line) with at least two word-like tokens, e.g. copy between `{% if %}` / `{% unless %}` and the closing tag — excluding lines that look like developer comments (`Renders …`, `REF:`, etc.), assignments, or script/CSS.
- What it ignores automatically:
  - URLs and paths (`/`, `//`, `./`, `../`, `http://`, `https://`)
  - CSS selectors and technical tokens (e.g., `.class`, `#id`, `data-*`)
  - File names with common extensions (`.js`, `.css`, `.png`, etc.)
  - Text inside `{% schema %} ... {% endschema %}` blocks
  - Text within `{% comment %} ... {% endcomment %}` or `{% doc %} ... {% enddoc %}` (Shopify snippet documentation)
  - Lines that contain Liquid tags/expressions as the text
  - Attribute values like `alt`, `title`, `placeholder`, `aria-label` (use meaningful text there but not flagged here)
  - Technical/implementation fragments such as assignments (`location =`), DOM APIs (`querySelector`), routing keywords, etc.
  - Spans between `>` and `<` that are actually Liquid (`{%`, `{{`, `%}`, `}}`), JS/CSS/JSON snippets, schema.org keys, CSS selector lines, or `key: true|false` style config — not treated as locale strings

Error format:
- `[checkHardcodedText] Error: Text [Some text] must be moved to locales/en.default.json in {file}:{line}`

Notes:
- Multi-line Liquid tags/expressions are skipped while open.
- Multi-line HTML text capture does not start inside `<script>`, `<style>`, or `<noscript>` opening tags (avoids flagging JS/CSS bodies as translatable copy).
- You can suppress per region using the inline guards described above.


### checkHardcodedHexColors

Scans for hardcoded hex colors (`#xxx`, `#xxxxxx`, etc.) that should use CSS variables or Liquid instead.

**Applies to:**
- `.liquid` files in `snippets/`, `sections/`, and `blocks/` (including inline styles and style blocks)
- `.css` and `*.css.liquid` in `assets/`
- `.js` and `*.js.liquid` in `assets/`
- `custom_css` string fields inside `templates/*.json`

**What it allows:**
- CSS variables (e.g., `var(--color-primary)`)
- Liquid expressions (e.g., `{{ settings.color }}`)

**What it flags:**
- Any hex color literal not wrapped in `var()` or Liquid.

**What it ignores:**
- Hex colors inside `{% schema %} ... {% endschema %}` blocks (these are default values for theme settings, not display colors).

Error format:
- `[checkHardcodedHexColors] Error: Hardcoded hex color in {file}:{line}: {value}`
- `[checkHardcodedHexColors] Error: Hardcoded hex color in custom_css in {file}:{line}`


### checkFontFamily

Scans `.liquid` (in `snippets/`, `sections/`, `blocks/`) and `.css`/`*.css.liquid` (in `assets/`) for hardcoded `font-family` declarations.

- Allowed values:
  - CSS variables (contain `var(`)
  - Liquid expressions (`{{ ... }}` or `{% ... %}`)
  - Keywords: `inherit`, `initial`, `unset`, `revert`, `revert-layer`
  - Generic families: `serif`, `sans-serif`, `monospace`, `cursive`, `fantasy`, `system-ui`, `ui-serif`, `ui-sans-serif`, `ui-monospace`, `ui-rounded`, `emoji`, `math`, `fangsong`
  - Approved custom fonts: `Linearicons-Free`, `Round_Monogram_Right`, `Round_Monogram_Left`, `Round_Monogram_Center`

- What it flags:
  - Any `font-family: ...;` where at least one comma-separated token is not in the allowlists above and is not Liquid/CSS variable.

Error format:
- `[checkFontFamily] Error: Hardcoded font family in {file}:{line}: {value}`


### checkConsoleDebug

Scans `.liquid` (in `snippets/`, `sections/`, `blocks/`) and `.js`/`*.js.liquid` (in `assets/`) for debugging statements.

- What it flags: occurrences of `console.log`, `console.debug`, or `debugger`.

Error format:
- `[checkConsoleDebug] Error: Debugging statement in {file}:{line}: {full line}`


### checkCssClassNaming

Validates CSS class names in both markup and styles for the project convention: **kebab-case** with allowed breakpoint prefixes (`large--`, `medium-down--`, etc.). It flags:

- **Single underscore** between non-underscore characters (e.g. `foo_bar`), and
- **Double underscore** `__` (BEM-style element separators, e.g. `ask-expert__inner`).

Two hyphens `--` in breakpoint-style names (e.g. `large--product-title`) are **not** treated as `__` and are allowed.

- In `.liquid` (snippets/sections/blocks):
  - Parses `class="..."` attributes.
  - Splits out static segments, ignoring Liquid blocks (`{{ ... }}`, `{% ... %}`) and variables.
  - Flags any static class token that violates the rule above.

- In `.css`/`*.css.liquid` (assets/):
  - Scans static CSS selectors in each line and flags class selectors that violate the same rule.

Error format:
- `[checkCssClassNaming] Error: CSS class name '{className}' does not follow kebab-case (no __ or _) in {file}:{line}`


### checkJsonCustomCss

Scans JSON template files (`templates/*.json`) for hardcoded `font-family` values inside any `custom_css` string field.

- What it flags:
  - Hardcoded `font-family` values not allowed by the `checkFontFamily` rules

- What it allows:
  - CSS variables (e.g., `var(--color-primary)`)
  - Liquid expressions (e.g., `{{ settings.color_primary }}`)

Note: Hex colors in `custom_css` are flagged by `checkHardcodedHexColors` instead.

Error format:
- `[checkJsonCustomCss] Error: Hardcoded font family in custom_css in {file}:{line}: {value}`

Notes:
- The line number is approximated by locating the next `"custom_css"` key occurrence in the raw JSON text.


### checkHtmlCommentsInLiquid (diff-only)

In `snippets/`, `sections/`, `blocks/` Liquid: flags `<!-- ... -->` on **added** lines when a diff is provided (excludes `<!-- validation-disable:` / `<!-- validation-enable:`). Prefer `{% comment %}`. **Inactive without `--diff-file`.**


### checkCssImportant (diff-only)

In `assets/*.css` and `*.css.liquid`: flags `!important` on **added** lines (after stripping Liquid on the line). **Inactive without `--diff-file`.**


### checkJsTimers (diff-only)

In `assets/*.js` and `*.js.liquid`: flags `setInterval(` / `setTimeout(` on **added** lines. **Inactive without `--diff-file`.**


### checkLiquidReplaceArity (diff-only)

In `snippets/`, `sections/`, `blocks/` Liquid: flags `| replace` / `| replace_first` / `| replace_last` with fewer than two arguments on **added** lines (e.g. `| replace: '[/hi]'` missing the replacement). The `CODE:` snippet is centered on the incomplete filter (not a head-only truncate), so long lines still show the offending `| replace: …`. **Inactive without `--diff-file`.**


### checkTemplateSectionBlockCount

Reads each OS 2.0 template JSON under `templates/*.json`.

- For each **section instance** in `sections` (each key is one instance on that template), counts how many blocks of each `type` appear under that instance only.
- Counts include **nested** `blocks` on block objects (still the same section instance).
- If any `type` reaches **`maxPerType` or more** (default **10**), emits an error. Counts are **not** summed across different section instances: ten blocks of type `slide` in section `a` and ten in section `b` is allowed.
- **Not diff-filtered** — always scans all templates.

**Configuration** (`validate-theme.cfg` in the theme root, merged into `CONFIG`):

```json
{
  "CONFIG": {
    "checkTemplateSectionBlockCount": {
      "enabled": true,
      "maxPerType": 8
    }
  }
}
```

- `maxPerType`: minimum count of the same block `type` within one section instance that triggers an error (default **10**).

Error format:

- `[checkTemplateSectionBlockCount] Error: Section instance "…" (section-type): block type "…" appears N times (threshold M). Review whether this should be implemented with Shopify metaobjects instead of many repeated blocks of the same type. in {file}:{line}`

The reported line is approximated as the first line in the raw JSON where that section instance id appears (after `"sections"`).


### checkSchemaLabelSentenceCase

Validates string values for the `"label"` key inside `{% schema %} … {% endschema %}` JSON in **`sections/*.liquid`** and **`blocks/*.liquid`** only.

- **Validation rule (simple):** only the first word may be capitalized; remaining words should be lowercase.
- **Single letters:** a one-letter token may stay uppercase anywhere (`A-Z`, `Z-A`).
- **Colon:** the word immediately after `:` may be capitalized as the start of a new clause (`Price: Low to high`). Words after that stay lowercase, so `Price: Low To High` fails. A lowercase word right after the colon is also allowed (`Price: low to high`).
- **Exceptions:** words in the internal exception list (e.g. `PLP`, `PDP`, `V2`, `Mobile`, `Tablet`, `Desktop`, `CTA`, etc.) are allowed with non-lowercase casing. Text inside **single or double quotes** (e.g. `'View All'`, `"Add"`) and inside **balanced parentheses** (e.g. `3 (items)`, `Date (count down from)`) is ignored by this check.
- **Configurable exceptions:** add extra words under `CONFIG.checkSchemaLabelSentenceCase.exceptionWords` in `validate-theme.cfg`; they are merged with the built-in defaults.
- **Skipped:** labels whose value starts with **`t:`** (Shopify translation keys).

Invalid JSON inside the schema block is reported under the **`schemaJsonInvalid`** error type (counted separately).


### checkStyleStaticCssLines

Inside **`<style>`** tags in Liquid under `snippets/`, `sections/`, and `blocks/`, counts **physical lines** of the file that contain **no** Liquid (`{{`, `{{-`, `{%`, `{%-`). If that count **exceeds** `maxLines` (default **30** in `validate-theme.js`; override in `validate-theme.cfg`) before the closing `</style>`, the block should move static CSS to an asset stylesheet.

Note: a long opening tag (e.g. `<nav …>`) with nothing after its closing `>` can start the multiline hardcoded-text capture with an empty interior; the next line (`<style>`) must not leave the `<style>` depth tracker stuck open. The same applies when the captured "interior" is only Liquid (e.g. `{% if … %}`) before a `<style>` line: the line is reprocessed after trimming the interior, so the extra `<style>` open from the first pass is undone.

Lines that belong to a **multiline** Liquid tag or output (opened with `{%` or `{{` on a previous line without its closing `%}` / `}}` on that line) are **not** counted toward this limit, because filter chains and tag bodies often span lines without `{{` / `{%` on every line. The scanner also ignores `>` **inside** Liquid when locating the end of the opening `<style …>` tag, so comparisons such as `{% if x > 1 %}` or `{{ y > 0 }}` in attributes do not truncate the tag early.


### checkCssEmptyRules

Flags **empty CSS rule bodies** such as `body {}` or `body {   }` after stripping Liquid and one-line `/* … */` comments, in:

- `assets/*.css` and `assets/*.css.liquid`
- contents of **`<style>`** in the same Liquid paths as `checkStyleStaticCssLines`


### checkCssPxRem

In the same places as `checkCssEmptyRules`, flags **`px`** lengths where the numeric value is **≥ 8** (use `rem` / `em` instead). **`1px`** through **`7px`** are allowed (hairlines and small offsets).


### checkCssHoverNotMobile

**Line-based:** on each line (after stripping Liquid), if the line contains **`:hover`**, the text **before the first `:hover`** must contain **`.not-mobile`**. Intended for desktop-only hover; multiline selectors or comma-separated selectors on one line can false-positive or false-negative.


### checkBtnSemantics

In `snippets/`, `sections/`, and `blocks/` Liquid: if a tag is **not** `<a>`, `<button>`, or `<input>` but a **`class`** attribute contains an **exact** class token **`btn`** (whitespace-separated; not `btn-wrap`, `btn-primary`, etc.), the same attribute must include the exact token **`ignore-slide-tabindex`**, or the control should be an **`<a>`**, **`<button type="button">`**, or **`<input>`**. Skips when the class value is entirely Liquid.


### checkSettingsFavicon

Requires **`config/settings_data.json`** to parse as JSON and define a **non-empty string** favicon at **`current.settings.favicon`** or **`current.favicon`** (Shopify may export either shape from the theme editor). **Not diff-filtered.**


### checkInlineStyles (disabled by default)

When enabled in `validate-theme.cfg`, scans inline `style="..."` in `.liquid` and only allows:

- Any `display: ...`
- CSS variable assignments (e.g., `--x: value`)
- Values that are entirely a CSS var (`var(--...)`)
- Pure Liquid values (`{{ ... }}`)
- Liquid plus optional CSS unit (e.g., `{{ size }}px`)
- Sequences composed only of CSS vars and/or Liquid tags

Anything else is reported as `[checkInlineStyles]` with the offending value.


### Possible-issue checks (diff + `--possible-issues` only)

See the Mode B + `--possible-issues` table above. These never affect the exit code.


---

## File-level ignores

Per-theme overrides go in **`validate-theme.cfg`** → `FILE_IGNORES`. Built-in defaults live in `DEFAULT_CFG` inside `validate-theme.js` and merge with the theme cfg.

Glob patterns map to either an array of check names to skip, or `"all"` to ignore every check for matching files.

Example:

```json
{
  "FILE_IGNORES": {
    "templates/page.*.json": ["checkTemplateSectionBlockCount"],
    "sections/test-hardcoded-text.liquid": ["checkHardcodedText"],
    "assets/photoswipe.css": ["checkCssClassNaming"]
  }
}
```

On first CLI run, `validate-theme.cfg` is created in the theme root with defaults (unless `--skip-config` or `VALIDATE_THEME_SKIP_CONFIG=1`).


## Notices (attribute text audit)

Some attribute values (e.g. `alt`, `title`, `placeholder`, `aria-label`, `data-*`) may contain hardcoded text that could need translation. These are **notices** for human or AI review — not errors. Notices do not cause validation to fail.

**Suppress workflow:**

1. Run validation and review notices.
2. `node validate-theme.js --path ./theme --suppress-notices` — add all current notices to `SUPPRESSED_NOTICES`.
3. Or one notice: `node validate-theme.js --suppress-notice "snippets/foo.liquid|div|aria-label|Close"`

Remove an entry from `SUPPRESSED_NOTICES` in `validate-theme.cfg` to restore a notice.

Notice format: `[notice] (add to ignore) Text in {attr} may need translation in {file}:{line}: "{value}"` — Ctrl+click / Cmd+click on `(add to ignore)` adds the notice when the protocol handler is registered.

**Protocol handler (one-time):**

- **Windows:** `powershell -ExecutionPolicy Bypass -File scripts\register-suppress-protocol.ps1` from this repo.
- **macOS:** `./scripts/register-suppress-protocol-mac.sh`, then open `ValidateThemeSuppress.app` once.

Registers `validate-theme-suppress:` so the OS invokes the handler. The validator writes the last theme path to `~/.validate-theme-last-path` on each run.


## Output and exit code

- No issues: `Validation completed! No errors found.` (exit `0`)
- Errors found: total count, summary per check type, exit `2`
- CLI failure: exit `1`


## Running tests

```bash
node --test tests/
node --test tests/validate-theme.test.js
```

Tests set `VALIDATE_THEME_SKIP_CONFIG=1` so no `validate-theme.cfg` is created in fixture directories.

`tests/fixtures/` has per-check `positive/` (should trigger) and `negative/` (should not) directories.


## Tips

- Prefer `{{ 'key' | t }}` and entries in `locales/en.default.json` for customer-visible strings.
- Use CSS variables or Liquid for design tokens instead of hardcoding colors or fonts.
- Use inline guards sparingly and keep them temporary.
