---
name: shopify-payments-setup
description: Payment setup on Shopify - Shopify Payments (eligibility, KYC by the owner), Shop Pay and Installments, PayPal, Apple Pay/Google Pay, Klarna/Afterpay/Affirm, third-party gateways, manual methods, payout schedule, fraud and chargebacks - with a strict line of what only the owner does.
---

# Payments

## Owner-only (you never type these)
Legal entity/identity (SSN/EIN or foreign entity docs), bank account for payouts, card for the Shopify bill, PayPal account credentials and verification, 2FA codes. You prepare the exact click path and wait.

## Shopify Payments
- Availability depends on the business's country and entity: a US LLC (often used by non-US founders) can use Shopify Payments; some countries aren't supported directly. The critic and the owner decide the entity (skill `legal-risk-usa-china-ukraine`). If Shopify Payments isn't available: PayPal + a third-party gateway (e.g. Stripe isn't a Shopify gateway in most cases — check the current list in Settings → Payments → Add payment method).
- Enables Shop Pay (accelerated checkout), Shop Pay Installments (BNPL in the US), Apple Pay, Google Pay, Meta Pay where available.
- Settings: payout schedule, statement descriptor (short brand name), fraud prevention (manual review for high risk), card verification (CVV/AVS), payment capture (automatic on order is common; manual if pre-orders).

## PayPal
Activate PayPal Express Checkout with the owner's PayPal business account; verify the email; test.

## BNPL
Shop Pay Installments (if Shopify Payments), or Klarna/Afterpay/Affirm via their Shopify apps/payment methods — fees are higher; owner's yes.

## Manual methods
Cash on delivery / bank deposit — not for a US DTC store normally.

## After setup
- Test mode order for each method; then turn test mode OFF (owner's yes).
- Record in `knowledge/agents/developer/Store map.md`: methods on, fees, payout schedule (no account numbers).

## Fraud & chargebacks
Review high-risk orders (Shopify fraud analysis) before fulfilment; respond to chargebacks with tracking + order details within the deadline; keep clear policies and descriptor to reduce disputes.
