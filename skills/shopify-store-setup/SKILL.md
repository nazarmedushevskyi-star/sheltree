---
name: shopify-store-setup
description: Build a new Shopify store from zero, end to end - plan choice with the owner, general settings, domain, theme, navigation, essential pages and policies, notifications, checkout, payments/shipping/taxes handoff, sales channels, pre-launch checklist and password removal.
---

# New store from zero

## 1. Before you start (owner decides)
Store name & domain, plan (Basic is enough to start; trial terms), business address, currency (USD), contact email, brand basics (colours/fonts from `Photos/Brand/` if they exist; no logo is needed to launch — a clean text wordmark in the theme is fine until the owner orders a logo).

## 2. Settings (Settings →)
- **Store details**: name, contact email, sender email (verify the domain email later), address, time zone (owner's choice), unit system (imperial for US), default weight unit, order ID format.
- **Plan**: owner only.
- **Users and permissions**: owner adds staff; we use only the collaborator/staff account he gives.
- **Domains**: owner buys/connects (Shopify domain or external DNS: A record + CNAME `www` → `shops.myshopify.com`); we verify SSL is active.
- **Checkout**: customer contact (email or phone), require name, company optional, address line 2 optional, shipping phone optional; marketing consent checkbox (email + SMS) unchecked by default; tipping off; order status page additional scripts only via Customer events.
- **Notifications**: customize order confirmation, shipping confirmation, abandoned checkout (enable, 10 h delay as a start), with brand colours; test send to the owner's email.
- **Customer accounts**: new customer accounts (one-time code) on.
- **Policies**: refund (30 days is common for US DTC; owner decides), privacy, terms of service, shipping, contact information — start from Shopify's generator, fill real data, the critic reviews.
- **Brand**: colours, slogan, short description, social links (Settings → Brand).
- **Languages**: English (US).
- **Gift cards / Metafields / Files** as needed.

## 3. Theme
Install the theme (free Dawn/Horizon-family theme by default; premium only with the owner's yes) → configure in the editor (skill `shopify-themes-liquid`): colours, typography, buttons, header (announcement bar, menu, search, cart drawer), footer (menus, newsletter, payment icons, policies), product template, collection template, cart drawer.

## 4. Structure
Collections (smart by tag), menus (main: Shop / Best sellers / About / FAQ / Contact; footer: policies, contact, track order), pages: About, FAQ, Contact (form), Shipping & Returns (reflect the policy), Track order (app or Shopify order status).

## 5. Money and delivery (with the owner)
Payments `shopify-payments-setup`, shipping & taxes `shopify-shipping-taxes-markets`. Owner enters identity/bank himself.

## 6. Sales channels
Online Store, Shop app, Facebook & Instagram (pixel/catalog — with meta_ads, `shopify-tracking-pixels`), Google & YouTube (optional), TikTok (optional), Buy with Prime (`shopify-amazon-integration`).

## 7. Pre-launch checklist
- [ ] Test orders: Bogus Gateway / test mode or a real order refunded (owner's yes) — check emails, taxes, shipping.
- [ ] All links work (`node scripts/link-check.js https://<store>`), 404 page, search, mobile 390 px, Lighthouse mobile ≥ 60 on home and product.
- [ ] Policies linked in the footer and checkout; contact info correct.
- [ ] Pixel/CAPI events verified.
- [ ] Remove the store password (Online Store → Preferences) — owner's yes.
