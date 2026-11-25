# AGENTS.md — UNO Theme (Client Implementation)

This file is included in every chat. It is the short briefing. Detailed conventions live in `.cursor/rules/*.mdc` and attach only when a file in context matches that rule's `globs`.

Workflows with steps (create a section, create a snippet, run a code review, debug a front-end bug) live in `.cursor/skills/`.

---

## Project Context

This is a **client store** implementation of **UNO**, a proprietary Shopify OS 2.0 theme by Simplistic.

The base theme is maintained separately. This repo is a client-specific deployment. It may have custom sections, overrides, app integrations, and metafield setups on top of the UNO foundation.

**Your role here is client implementer, not base theme maintainer.** Skip base-theme concerns (backward compatibility across all stores, CHANGELOG maintenance, multi-store testing) for work in this repo.

**Stack:** Liquid, vanilla JavaScript (custom elements + `$s` global), CSS custom properties, no bundler, no framework.

```
/assets/     CSS, JS, and .liquid variants of both — loaded per section
/blocks/     Theme Block files
/config/     settings_schema.json, settings_data.json
/layout/     theme.liquid, password.liquid
/locales/    en.default.json — user-visible strings
/sections/   Section files
/snippets/   Shared snippet components
/templates/  Templates (JSON + .liquid)
```

Global assets loaded from `theme.liquid`: `base.css`, `global.js`, `keen_slider.js`, `lazysizes.min.js`. Everything else loads from its section.

---

## Key Files

| File | Role |
|------|------|
| `assets/global.js.liquid` | `$s`, `quantity-input`, `user-money`, `free-shipping-progress`, `cart-property-field` |
| `assets/base.css.liquid` | CSS custom properties from color schemes and global settings |
| `layout/theme.liquid` | Global assets, add-on scripts, `<body>` classes |
| `snippets/layout_common_scripts.liquid` | `window.routes`, `window.lngg`, `$s.media` |
| `snippets/product_json_data.liquid` | Product variant JSON for PDP JS |
| `config/settings_schema.json` | Theme settings, including add-on toggles |
| `locales/en.default.json` | Translatable strings |
| `validate-theme.js` / `validate-theme.cfg` | Custom linter and its `FILE_IGNORES` |
| `.theme-check.yml` | Shopify Theme Check config |

---

## Backward Compatibility in This Store

Live customizer data is already saved. Before changing something that exists, find every caller.

- **Snippet:** search `{% render 'snippet-name'`.
- **Setting ID:** check `config/settings_data.json` and template JSON. Renaming or removing an ID drops the merchant's saved value.
- **CSS class:** search `.liquid` and `.css`. A missed callsite breaks silently.
- **`$s` method or custom-element attribute:** find every caller. A signature change breaks every use.

Add new settings, classes, and optional snippet parameters beside the existing ones. When a breaking change is unavoidable, update every callsite in the same change.

---

## Changing Existing Code

Fix the existing logic before writing new logic. Before editing, read the full flow (triggers, listeners, call order) and state the root cause in 2-3 sentences. Prefer moving, reordering, or adjusting existing lines, or reusing an existing listener or callback. Do not add new listeners, state, timers, or abstractions when the current flow already has a place to fix it. If a bug fix exceeds ~15 lines, stop and justify why a smaller change won't work.

Example: `focus()` failed because the container didn't exist yet. The fix was moving it one line into the existing `transitionend` listener, not 80 new lines.

---

## Pitfalls

1. **`$s.globalEval(html)`** after AJAX-injected HTML. Without it, scripts and custom elements in that HTML do not initialize.
2. **Padding settings are percentages of `--global-sections-padding`.** `section_padding_top: 50` is 50% of the global padding, not 50px.
3. **`body.is-mobile` is touch detection, not a CSS media query.** Hover styles use `.not-mobile .element:hover`.
4. **`[data-dynamic-content="once:name"]`** locks content after the first fill. Checkout buttons and other one-time elements need the `once:` prefix.
5. **`fetchSectionsByIds` batches by 5.** That is the Section Rendering API limit.
6. **Fonts load through `settings.fonts_link`**, a raw `<link>` or `@import`. The theme does not use Shopify's `font_picker`.
7. **Section schema `"class"`** becomes the outer element class. Set it to `type-{section-name}`.
8. **`.accordion:last-child` has `border: none`.** Inside `.grid-item` the accordion is always last. Use `:not(.grid-item) > .accordion:last-child` when the border should remain.
9. **Do not hide PLP products in template Liquid.** It breaks pagination, product count, and filters. Exclude them in the collection, or use the `seo.hidden = 1` metafield for search.
10. **`base.css` loads synchronously in `<head>`.** Deferring it shifts the layout when tokens arrive.
11. **Color scheme 1 is the default content palette.** App HTML without a scheme class inherits it.

---

## Shopify Documentation

For Shopify platform behavior, current APIs, Liquid objects and filters, Checkout Extensibility, or implementation constraints, use the Shopify.dev MCP before answering or writing code. Training data goes stale.
