---
name: shopify-themes-liquid
description: Themes and Liquid at a senior level - choosing a theme, theme editor configuration, Online Store 2.0 architecture (JSON templates, sections, blocks, section groups, app blocks, settings_schema), writing custom sections/snippets, metafields in templates, Shopify CLI workflow, theme check, versioning and safe publishing.
---

# Themes & Liquid

## Architecture (OS 2.0)
- `layout/theme.liquid` (head, header/footer section groups), `templates/*.json` (which sections in which order, per page type; alternative templates like `product.landing.json`), `sections/*.liquid` (with `{% schema %}`: settings, blocks, presets), `blocks/*.liquid` (theme blocks in newer themes), `snippets/*.liquid` (render with `{% render 'name', var: x %}`), `assets/` (CSS/JS), `config/settings_schema.json` + `settings_data.json`, `locales/*.json` (strings; use `{{ 'key' | t }}`).
- Section groups: `header-group.json`, `footer-group.json`.
- App blocks/embeds: apps inject via `@app` blocks — prefer these over code edits.
- Look up any object/filter/tag in MCP `shopify-dev` (e.g. `product.selected_or_first_available_variant`, `image_url`, `image_tag`, `metafield` access `product.metafields.custom.key.value`).

## Theme editor first
Most changes (colours, fonts, section order, texts, images, product template blocks) are done in the editor on the duplicate theme. Code only when a section cannot do it.

## Custom section skeleton
```liquid
{%- comment -%} Sheltree custom, 2026-12-19, benefits grid {%- endcomment -%}
<section id="sh-{{ section.id }}" class="sh-benefits color-{{ section.settings.color_scheme }}">
  <div class="page-width">
    {%- if section.settings.heading != blank -%}<h2 class="h2">{{ section.settings.heading | escape }}</h2>{%- endif -%}
    <div class="sh-benefits__grid">
      {%- for block in section.blocks -%}
        <div class="sh-benefits__item" {{ block.shopify_attributes }}>
          {%- if block.settings.image -%}{{ block.settings.image | image_url: width: 600 | image_tag: loading: 'lazy', widths: '200,400,600', alt: block.settings.title }}{%- endif -%}
          <h3>{{ block.settings.title | escape }}</h3><div class="rte">{{ block.settings.text }}</div>
        </div>
      {%- endfor -%}
    </div>
  </div>
</section>
{% stylesheet %} .sh-benefits__grid{display:grid;gap:1.5rem;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))} {% endstylesheet %}
{% schema %}
{"name":"Benefits grid","settings":[{"type":"text","id":"heading","label":"Heading","default":"Why you'll love it"},{"type":"color_scheme","id":"color_scheme","label":"Color scheme","default":"scheme-1"}],
 "blocks":[{"type":"benefit","name":"Benefit","settings":[{"type":"image_picker","id":"image","label":"Image"},{"type":"text","id":"title","label":"Title"},{"type":"richtext","id":"text","label":"Text"}]}],
 "presets":[{"name":"Benefits grid","blocks":[{"type":"benefit"},{"type":"benefit"},{"type":"benefit"}]}]}
{% endschema %}
```
(Check `color_scheme` support in the current theme; fall back to a colour setting.)

## Workflow with CLI (optional)
`npx @shopify/cli theme pull --theme <dup-id> --path workspace/store/theme-<id>` → edit → `npx @shopify/cli theme check` → `theme dev` (local preview with hot reload) → `theme push --theme <dup-id>` (never `--live`, never `--allow-live`). Commit every step in a local git repo for history.

## Without CLI
Edit code in admin (Themes → duplicate → Edit code); before editing a file, copy its content to `workspace/store/<task>/orig/<file>` so it can be restored; Shopify also keeps file versions ("Older versions").

## Quality
`theme check` clean, no Liquid errors in preview, no console errors, translations via locales, settings so the owner can edit, mobile first, performance (no render-blocking scripts; `defer`; responsive images with `image_url` + `widths`).

## Publishing
Owner's yes → Themes → duplicate → Publish. Keep the previous live theme (it becomes the rollback).
