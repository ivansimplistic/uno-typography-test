---
name: create-snippet
description: >
  Step-by-step workflow for creating a new UNO snippet component from scratch.
  Trigger: When asked to create a new snippet file in snippets/.
---

# Skill: Create Snippet

## Steps

Follow these steps in order. Do not skip any. Do not start writing code until step 1 is complete.

---

### Step 1 — Identify the snippet type

Determine which type of snippet this is before writing anything:

| Type | Purpose | Examples |
|------|---------|---------|
| **Component** | Self-contained UI unit rendered from sections | `product_card.liquid`, `util_accordion.liquid` |
| **Structure** | Shared section scaffold | `section_multi_item_structure.liquid` |
| **Data** | Embeds structured data for JS | `product_json_data.liquid` |
| **Layout** | Global layout utilities | `breadcrumbs.liquid` |

If the new snippet fits an existing type:
- **Component** → proceed with this skill
- **Structure/Data/Layout** → confirm with the developer before creating; these are framework-level files

Also check: does a snippet already exist for this purpose? Search `snippets/` before creating a new one.

---

### Step 2 — Name the file

File naming convention: `{component_type}_{name}.liquid` or `{feature_name}.liquid`

Examples: `product_card.liquid`, `util_accordion.liquid`, `social_links.liquid`

Rules:
- Underscores in **file names** are correct (unlike CSS class names)
- Lowercase only
- Descriptive — the name should make the purpose obvious without opening the file

---

### Step 3 — Write the LiquidDoc block (required)

Every snippet that accepts parameters must start with a `{% doc %}` block:

```liquid
{% doc %}
  Brief description of what this snippet renders.

  @param {object} product - The product object
  @param {object} section - The parent section object
  @param {boolean} [show_quick_view] - Show quick view button (default: false)
  @param {string} [image_height] - Card image height ('small', 'medium', 'large')
{% enddoc %}
```

Rules:
- Required parameters: `@param {type} name - description`
- Optional parameters: `@param {type} [name] - description (default: value)`
- Supported types: `{string}`, `{number}`, `{boolean}`, `{object}`
- Do NOT use `[name=value]` syntax — write the default in the description text
- Skip `{% doc %}` only for snippets with no parameters

This enables Theme Check validation on every `{% render %}` call for this snippet.

---

### Step 4 — Write the snippet HTML

```liquid
{% doc %}
  ...
{% enddoc %}

<div class="my-component">
  {% comment %} Component content {% endcomment %}
</div>
```

Rules:
- **Scope is isolated** — `render` creates a new scope. Never assume parent variables are available; they must be passed explicitly via `{% render 'name', param: value %}`
- **Liquid variable names:** `camelCase` (enforced by Theme Check)
- **CSS class names:** `kebab-case` only — no underscores
- **Comments:** `{% comment %}` only — never `<!-- HTML comments -->`
- **Indentation:** 2 spaces

**If the snippet renders images:**

Choose the right approach based on image type:

**Section content images** — accept `eager` and `preload` parameters for above-fold / LCP contexts:
```liquid
{% if preload %}
  {{ image
    | image_url: width: 1600
    | image_tag:
      preload: true,
      loading: 'eager',
      fetchpriority: 'high',
      alt: image.alt
  }}
{% elsif eager %}
  <img src="{{ image | image_url: width: 800 }}" loading="eager" fetchpriority="high"
    alt="{{ image.alt | escape }}" width="{{ image.width }}" height="{{ image.height }}">
{% else %}
  <img class="lazyload" data-srcset="{% render 'lazy_src', image: image %}" data-sizes="auto"
    alt="{{ image.alt | escape }}" width="{{ image.width }}" height="{{ image.height }}">
{% endif %}
```

Use `preload: true` sparingly — usually only for the primary LCP image, not every above-fold image.

**Small icons, decorative images, or SVGs** (render size < ~100px) — use native lazy loading, not lazysizes:
```liquid
<img src="{{ image | image_url: width: 96 }}" loading="lazy"
  alt="{{ image.alt | escape }}" width="48" height="48">
```

**Image sizing / retina rule:** Fixed-size images/icons request at least 2x the rendered CSS size via `image_url` (e.g., 48px render → `image_url: width: 96`). Responsive images use `image_tag` with `widths`/`sizes` or UNO's `lazy_src` helper.

When unsure which approach fits, **ask before implementing**.

**If the snippet is used inside a block:**

Every block container must include `{{ block.shopify_attributes }}`:
```liquid
<div class="block-item" {{ block.shopify_attributes }}>
  ...
</div>
```

---

### Step 5 — Handle user-visible strings

Every user-visible string must use `{{ 'key' | t }}` — never hardcode text.

```liquid
{% comment %} ❌ Wrong {% endcomment %}
<span>View All</span>

{% comment %} ✅ Correct {% endcomment %}
<span>{{ 'global.view_all' | t }}</span>
```

Add all new keys to `locales/en.default.json`:
```json
{
  "my_snippet": {
    "view_all": "View All",
    "empty_state": "No items found"
  }
}
```

Key convention: `{snippet_name}.{key}`, or reuse `global.{key}` for strings shared across the theme.

---

### Step 6 — Accessibility checklist for interactive snippets

If the snippet contains interactive elements:

- **Icons:** always `{% render 'icons', icon: 'name' %}` — never raw `<svg>`
- **Actionable icons without visible label:** wrap in `<button aria-label="{{ 'key' | t }}">`
- **Accordions:** use `{% render 'util_accordion', ... %}` — never custom expand/collapse
- **Modals triggered from snippet:** call `$s.trapFocus(container)` on open, `$s.removeTrapFocus()` on close
- **Buttons vs links:** `<button>` for actions, `<a>` for navigation — never `href="#"`
- **Form fields:** every `<input>`, `<select>`, `<textarea>` needs `<label for="">` or `aria-label`
- **Images:** `alt="{{ image.alt | escape }}"` for meaningful images, `alt=""` for decorative

---

### Step 7 — Create a JS file if needed (`assets/{name}.js`)

Only if the snippet needs interactive behavior beyond what `util-accordion` or existing custom elements provide.

```js
class MyComponent extends HTMLElement {
  connectedCallback() {
    // initialization
  }

  disconnectedCallback() {
    // cleanup
  }
}
customElements.define('my-component', MyComponent);
```

Load it from the **section** that renders this snippet — not from the snippet itself:
```liquid
{% comment %} In the parent section file, at the top: {% endcomment %}
<script src="{{ 'my_component.js' | asset_url }}" defer="defer"></script>
```

Snippets do not load their own assets — they are rendered inside sections that own the asset loading.

---

### Step 8 — Self-check before finishing

- [ ] LiquidDoc block present (if snippet accepts parameters)
- [ ] File name uses underscores, CSS classes use kebab-case
- [ ] All parameters passed explicitly via `render` — no implicit scope assumptions
- [ ] All user-visible strings use `{{ 'key' | t }}` and are in `locales/en.default.json`
- [ ] Liquid variable names are `camelCase`
- [ ] Icons use `{% render 'icons', icon: '...' %}` — no raw SVG
- [ ] Accordions use `util-accordion` — no custom expand/collapse
- [ ] Block containers have `{{ block.shopify_attributes }}`
- [ ] Images follow eager/lazy pattern (accept a parameter to control it)
- [ ] Snippet does NOT load its own CSS/JS — that's the parent section's responsibility
- [ ] `{% comment %}` used for comments, not `<!-- HTML comments -->`
- [ ] No hardcoded user-visible text, hex colors, or font families
