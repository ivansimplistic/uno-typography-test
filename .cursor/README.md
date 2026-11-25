# UNO Theme Cursor Rules

Rules, skills, and agents for Shopify theme projects built on **UNO**, the proprietary OS 2.0 theme by Simplistic.

These rules are pre-filled with UNO's architecture: `$s` global, custom elements, lazysizes, color scheme system, CSS custom properties, section structure patterns, shared snippets, and add-on system. Unlike the generic theme rules, these do NOT need a codebase exploration phase — the architecture is already documented.

---

## First-Time Setup Prompt

**Run this prompt once** when applying these rules to a new client store built on UNO. It verifies the client-specific customizations layered on top of the base theme.

> This is a client store built on the UNO theme by Simplistic. The project already has
> `AGENTS.md` and `.cursor/rules/` with UNO-specific standards pre-configured.
>
> Before I start working, inspect this store's customizations so we have the full picture:
>
> 1. **Custom sections** — list any sections in `sections/` that are NOT part of the base UNO
>    theme (client additions, app integrations, custom landing page sections)
>
> 2. **Custom snippets** — list any snippets in `snippets/` added specifically for this client
>
> 3. **App integrations** — check `theme.liquid` and `snippets/` for any third-party app
>    scripts, embeds, or injections (reviews, loyalty, subscriptions, etc.)
>
> 4. **Add-on configuration** — which UNO add-ons are enabled in this store?
>    Check `config/settings_data.json` for:
>    - `promo_enable_addon`
>    - `upsells_enable_addon`
>    - `personalization_enable_addon`
>    - `bundlebuilder_enable_addon`
>    - `subscriptions_enabled`
>
> 5. **Metafield usage** — check for any custom metafield references in Liquid files
>    (`product.metafields.custom.*`, `shop.metafields.*`, etc.)
>
> 6. **Color scheme configuration** — how many color schemes are defined? Is scheme-1 set up
>    as the default content palette? (This affects third-party app rendering.)
>
> 7. **Custom fonts** — check `settings.fonts_link` for any custom font integrations beyond
>    the default UNO font system
>
> 8. **Any client-specific overrides** — check for modifications to base theme files that
>    deviate from standard UNO patterns (custom JS in `global.js.liquid`, CSS overrides in
>    `base.css.liquid`, etc.)
>
> Report your findings. Do NOT modify any rules files — this is inspection only.
> After reporting, I'll tell you if anything needs to be noted in the rules.

---

## What's Included

### AGENTS.md

Included in every chat. Short briefing only: role, stack, key files, backward compatibility, and pitfalls. File-specific conventions are in the rules below.

### Rules (`.cursor/rules/`)

| File | Covers |
|------|--------|
| `section-authoring.mdc` | Section structure, image loading, schema, CSS, asset loading |
| `snippet-component.mdc` | Snippet types, structure snippets, card components, LiquidDoc |
| `js-component.mdc` | Custom elements, `$s` methods, `.js.liquid` pattern |
| `code-comments.mdc` | Comments describe current behavior only (no migration notes) |
| `css-theming.mdc` | Color schemes, responsive prefixes, CSS variables, image loading |
| `schema-settings.mdc` | Setting types, backward compat, `visible_if` |
| `locales.mdc` | Translation keys, i18n conventions |
| `accessibility.mdc` | Focus traps, icons, accordions, ARIA, forms |
| `add-on-integration.mdc` | Promo, upsell, bundle, subscription add-ons |
| `pdp-variant-system.mdc` | Variant selection, gallery filtering, product merge |
| `metafields-metaobjects.mdc` | Metafield patterns, dynamic sources |
| `ci-validation.mdc` | `validate-theme.js` rules, Theme Check config |
| `client-deployment.mdc` | Deployment workflow |

Cursor only loads `.mdc` files from this folder. A rule attaches when a file in context matches its `globs` (comma-separated). `alwaysApply` is false on all of them, so they do not enter every chat. `AGENTS.md` does.

### Skills (`.cursor/skills/`)

| Skill | Trigger |
|-------|---------|
| `create-section` | Creating a new section file in `sections/` |
| `create-snippet` | Creating a new snippet file in `snippets/` |
| `uno-code-review` | Full UNO theme code review via cr2 |
| `debug-frontend` | Diagnosing or fixing a front-end bug (cascade, layout, Liquid render, component JS). Not for code review or new features. |

Task workflows stay in skills. The description is always visible; the steps load only when the request matches. File conventions stay in rules and attach by glob, so a debug protocol does not enter feature work or code review just because a CSS or Liquid file is open.

---

## Setup

1. Copy the contents of this folder into the root of your UNO client store project
2. Open the project in Cursor — the rules will be active immediately
3. Run the **First-Time Setup Prompt** above to inspect client-specific customizations

---

## UNO vs Generic Theme Rules

| Aspect | UNO rules | Generic rules |
|--------|-----------|---------------|
| Architecture | Pre-documented (`$s`, custom elements, lazysizes) | Must be discovered per theme |
| Image loading | lazysizes for content images, native for small icons | "Check the theme's approach" |
| Color schemes | `scheme color-{id}` pair, documented | Must be discovered |
| JS pattern | Custom elements + `$s` global | Must be discovered |
| Snippets | Named structure snippets documented | Must be discovered |
| First prompt | Inspect client customizations only | Full codebase exploration + rule customization |

If the project is NOT on UNO, use `generic-theme-cursor-rules` instead.
