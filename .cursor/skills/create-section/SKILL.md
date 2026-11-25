---
name: create-section
description: >
  Step-by-step workflow for creating a new UNO section from scratch.
  Trigger: When asked to create a new section file in sections/.
---

# Skill: Create Section

## Steps

Follow these steps in order. Do not skip any. Do not start writing code until step 1 is complete.

---

### Step 1 — Clarify before writing anything

Ask (or infer from context) and confirm:

- **Section name** — will become the file name (`my_section.liquid`), the schema `"class"` key (`type-my-section`), and the CSS/JS asset names
- **Layout pattern** — does this fit one of the shared structure snippets?
  - Grid of cards → `section_multi_item_structure.liquid`
  - Banner / hero → `section_banner_structure.liquid`
  - Image + text → `section_image_text_structure.liquid`
  - Flexible list → `section_custom_structure.liquid`
  - None of the above → custom layout
- **Has JS?** — does this section need a custom element?
- **Has section-specific CSS?** — or does it only use global variables?

Do not proceed until you have answers to all four.

---

### Step 2 — Create the Liquid file (`sections/{name}.liquid`)

Follow this exact structure order:

```liquid
{% comment %} 1. CSS asset load {% endcomment %}
{{ 'my_section.css' | asset_url | stylesheet_tag }}

{% comment %} 2. CSS variable overrides — scoped to this section {% endcomment %}
<style>
  #shopify-section-{{ section.id }} {
    --section-padding-top: calc(var(--global-sections-padding) * {{ section.settings.section_padding_top | divided_by: 100.0 }});
    --section-padding-bottom: calc(var(--global-sections-padding) * {{ section.settings.section_padding_bottom | divided_by: 100.0 }});
  }
  @media (max-width: {{ settings.breakpoint_tablet }}) {
    #shopify-section-{{ section.id }} {
      --section-padding-top: calc(var(--global-sections-padding) * {{ section.settings.section_padding_top_mobile | divided_by: 100.0 }});
      --section-padding-bottom: calc(var(--global-sections-padding) * {{ section.settings.section_padding_bottom_mobile | divided_by: 100.0 }});
    }
  }
</style>

{% comment %} 3. JS asset load {% endcomment %}
<script src="{{ 'my_section.js' | asset_url }}" defer="defer"></script>

{% comment %} 4. HTML markup {% endcomment %}
<div id="shopify-section-{{ section.id }}" class="type-my-section scheme color-{{ section.settings.color_scheme }}">
  <div class="container">
    {% comment %} Section content here {% endcomment %}
  </div>
</div>

{% comment %} 5. Schema {% endcomment %}
{% schema %}
{
  "name": "My Section",
  "class": "type-my-section",
  "tag": "section",
  "presets": [{ "name": "My Section" }],
  "settings": []
}
{% endschema %}
```

Rules:
- Skip step 1 if no section-specific CSS
- Skip step 3 if no JS
- The `<style>` block (step 2) always stays — it holds the padding variables
- If using a structure snippet, replace the inner content with `{% render 'section_..._structure', section: section %}`
- `class` on the wrapper is always the pair: `scheme color-{{ section.settings.color_scheme }}`

**Image loading — choose the right approach:**
- Above-fold images → no lazy loading. Treat `section.index == 1` as a signal, not a final decision
- Likely LCP / critical hero image → prefer `image_url | image_tag: preload: true, loading: 'eager', fetchpriority: 'high'` when using modern Shopify Liquid
- Section content images (below fold) → `class="lazyload" data-srcset="{% render 'lazy_src', image: image %}" data-sizes="auto"`
- Small icons, decorative images, or SVGs (< ~100px render size) → native `<img src="..." loading="lazy">` — lazysizes adds overhead with no benefit at this scale
- When unsure → **ask before implementing**
- **Image sizing / retina rule:** Fixed-size images/icons request at least 2x the rendered CSS size via `image_url` (e.g., 80px render → `image_url: width: 160`). Responsive images use `image_tag` with `widths`/`sizes` or UNO's `lazy_src` helper
- **Always include** `alt` (escaped), `width`, and `height` on every `<img>`

---

### Step 3 — Add the required schema settings

These go at the end of the `"settings"` array, in this exact order:

```json
{
  "type": "header",
  "content": "t:sections.global.padding_header"
},
{
  "type": "color_scheme",
  "id": "color_scheme",
  "label": "t:sections.global.color_scheme",
  "default": "scheme-1"
},
{
  "type": "range",
  "id": "section_padding_top",
  "label": "t:sections.global.padding_top",
  "min": 0, "max": 200, "step": 10, "unit": "%", "default": 100
},
{
  "type": "range",
  "id": "section_padding_bottom",
  "label": "t:sections.global.padding_bottom",
  "min": 0, "max": 200, "step": 10, "unit": "%", "default": 100
},
{
  "type": "range",
  "id": "section_padding_top_mobile",
  "label": "t:sections.global.padding_top_mobile",
  "min": 0, "max": 200, "step": 10, "unit": "%", "default": 100
},
{
  "type": "range",
  "id": "section_padding_bottom_mobile",
  "label": "t:sections.global.padding_bottom_mobile",
  "min": 0, "max": 200, "step": 10, "unit": "%", "default": 100
}
```

For all other settings:
- IDs: `snake_case`, descriptive (`card_image_height` not `height`)
- Labels: always translation keys (`t:sections.{name}.{key}` or reuse `t:sections.global.*`)
- Use `visible_if` to hide dependent settings — syntax: `"visible_if": "{{ section.settings.{id} != blank }}"`

---

### Step 4 — Add locale keys (`locales/en.default.json`)

For every setting label and every user-visible string in the Liquid:

```json
{
  "sections": {
    "my_section": {
      "heading_label": "Heading",
      "button_label_label": "Button label"
    }
  },
  "my_section": {
    "default_heading": "Featured Products"
  }
}
```

Rules:
- Setting labels → `sections.{section_name}.{setting_id}_label`
- User-visible content strings → `{section_name}.{key}`
- Reuse existing `sections.global.*` keys when the label is generic (color scheme, padding, etc.)
- Never write raw label strings in the schema

---

### Step 5 — Create CSS file (`assets/my_section.css`) — if needed

Only create if this section has styles that aren't achievable with global utility classes and CSS variables.

```css
.type-my-section {
  padding-top: var(--section-padding-top);
  padding-bottom: var(--section-padding-bottom);
}
```

Rules:
- Use CSS variables — never hardcode hex colors or font families
- `kebab-case` class names — no underscores
- Hover effects: always `.not-mobile .element:hover`, never bare `:hover`
- Scope section-specific styles under `.type-my-section` or `#shopify-section-{{ section.id }}`

---

### Step 6 — Create JS file (`assets/my_section.js`) — if needed

Only create if this section has interactive behavior.

```js
class MySection extends HTMLElement {
  connectedCallback() {
    // initialization
  }

  disconnectedCallback() {
    // cleanup
  }
}
customElements.define('my-section', MySection);
```

Rules:
- Always a Custom Element — never loose event listeners on `document` or `window`
- No `console.log`, `console.debug`, `debugger`
- User-visible strings → `lngg.{key}`, never hardcoded
- Responsive checks → `$s.media.isLarge` / `$s.media.isMediumDown`, not `window.matchMedia`
- DOM-reactive logic → `MutationObserver`, not `setTimeout`/`setInterval`
- Use `.js.liquid` extension only if you need `settings.*`, `routes.*`, or `lngg.*` at render time

---

### Step 7 — Self-check before finishing

- [ ] Section file follows the mandatory structure order (assets → HTML → schema)
- [ ] Wrapper has `scheme color-{{ section.settings.color_scheme }}`
- [ ] Schema has the 5 required settings (color_scheme + 4 padding ranges)
- [ ] Schema `"class"` key is `type-{section-name}`
- [ ] All setting labels use translation keys
- [ ] All locale keys are added to `locales/en.default.json`
- [ ] Images use context-based eager/lazy logic (`section.index` is only a signal)
- [ ] No hardcoded colors, font families, or user-visible strings
- [ ] No `console.log` or `debugger`
- [ ] Hover effects use `.not-mobile` guard
- [ ] `{% comment %}` tags used for comments, not `<!-- HTML comments -->`
- [ ] Liquid variable names are `camelCase`
