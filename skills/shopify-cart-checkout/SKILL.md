---
name: shopify-cart-checkout
description: Cart and checkout at senior level - cart page vs cart drawer, upsells and cross-sells, free-shipping progress bar, discounts (codes, automatic, BXGY, volume), checkout settings and branding, checkout extensibility limits, post-purchase offers, abandoned checkout recovery, testing orders.
---

# Cart & checkout

## Cart
- **Cart drawer** (theme setting "Cart type: drawer") for speed; cart page still works for direct links.
- **Free-shipping progress bar**: custom snippet in the drawer using `cart.total_price` vs a threshold setting (money in cents: `{{ cart.total_price | money }}`); text from settings; threshold must match the real shipping rate rule.
- **Upsells/cross-sells**: Shopify Search & Discovery app (free) → Product recommendations (complementary products) shown in cart/product; or a vetted app. Keep 1-2 offers max.
- **Cart notes / gift wrap** only if fulfilled for real.
- Cart AJAX API for custom features: `/cart/add.js`, `/cart/change.js`, `/cart.js`; update drawer sections via the Section Rendering API (`sections` param).

## Discounts (Discounts →)
Codes, automatic discounts, Buy X Get Y, amount off order with minimum, volume/tier (via Shopify Functions apps or native "amount off products" with quantity rules), free shipping discount. Combination settings (product/order/shipping) checked. Real offers only; the owner sets the numbers.

## Checkout
- Settings → Checkout: contact method, fields, marketing consent, order processing (auto-fulfil off for physical), abandoned checkout emails.
- Branding (checkout editor): colours, fonts, logo slot can stay empty (no logo required), header image off.
- Checkout extensibility: customisations via checkout UI extensions/apps; Plus-only features (checkout.liquid is retired) — don't promise what the plan can't do.
- Express checkouts: Shop Pay, Apple Pay, Google Pay, PayPal (from `shopify-payments-setup`).
- Trust: policies linked, clear shipping costs early (no surprise at checkout).

## Post-purchase & recovery
Post-purchase upsell page via an app (one-click, only with owner's yes on the app), thank-you page/order status blocks (e.g. survey "How did you hear about us?" — useful for attribution), abandoned checkout email + optional SMS (consent required).

## Testing
Settings → Payments → test mode (or Bogus Gateway on development stores): place test orders for each shipping zone and discount; check taxes, emails, order in admin, pixel Purchase event. Never place real charges without the owner's yes.
