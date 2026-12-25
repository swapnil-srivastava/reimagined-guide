# Shop go-live guide

How to move the shop from test payments to real payments, and how VAT is handled.
Last checked: 25 December 2026. This is a working checklist, not legal advice.

This repository is public. Never write keys, customer data or security findings here.

## What changes at each stage

| Stage | Setting | Shop and checkout | Example price |
|---|---|---|---|
| Test shop | Stripe test key | "Test shop" notice, no real money | €24 |
| Live, small business | Stripe `pk_live_` key | Notice disappears by itself, "Final price, no VAT charged (§ 19 UStG)" appears | €24, no VAT |
| Live, with VAT | `NEXT_PUBLIC_SHOP_VAT=included` | Note says 19% VAT is included | €24, of which €3.83 is VAT |

- Prices are always final. Nothing is added at checkout, and Stripe and PayPal charge one total.
- The VAT setting changes the wording, not the prices. At €24 with VAT included, €20.17 is left.
- The code for both settings is `apps/web/lib/shopMode.ts`.

## 1. Before taking real money

- [ ] Register the trade (Gewerbeanmeldung) with the city's trade office
- [ ] Send the tax questionnaire through ELSTER within a month of starting and choose the small-business rule (§ 19 UStG)
- [ ] Wait for the tax number (Steuernummer). A VAT number is not needed to start
- [ ] Register with LUCID and a packaging scheme before posting parcels
- [ ] Publish the legal pages: Impressum, terms, withdrawal information, withdrawal button, privacy policy
- [ ] Replace the example products with real ones, with manufacturer details for physical goods
- [ ] Choose the selling countries, the carrier and the delivery prices

IHK membership normally follows from the trade registration.

## 2. Switch payments to live

- [ ] Create the four service prices in live Stripe and replace the test price IDs in `lib/server/pricing.ts`, `pages/links.tsx` and `pages/pricing/index.tsx`, in the same release as the key change
- [ ] Recreate promo codes in live Stripe
- [ ] Add both live webhooks
- [ ] Set the live values in Vercel for **Production only**, then redeploy. Preview keeps the test keys

| Provider | Webhook | Events | Vercel settings |
|---|---|---|---|
| Stripe | `/api/webhook` | `checkout.session.completed`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed` | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| PayPal | `/api/paypal-webhook` | `PAYMENT.CAPTURE.REFUNDED`, `CUSTOMER.DISPUTE.CREATED`, `CUSTOMER.DISPUTE.RESOLVED` | `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MODE=live` |

Set `LEGAL_NAME`, `LEGAL_ADDRESS`, `LEGAL_EMAIL` and `LEGAL_PHONE` in Vercel too, for the legal
pages (`LEGAL_TAX_ID` is optional), then redeploy. A page with details missing says it is a draft.

Leave `NEXT_PUBLIC_SHOP_VAT` unset while the small-business rule applies.

## 3. Test with real payments

- [ ] Make one small card purchase and one PayPal purchase
- [ ] Check both orders, the stock and the emails, and open a download
- [ ] Refund both and check that the orders show it

## 4. When VAT starts

- **Year the business starts:** from the sale that takes revenue over €25,000.
- **Later years:** after a year over €25,000, from 1 January of the next year. Over €100,000 in the current year, from that sale.

Confirm the date with the tax office or a tax adviser, decide whether to raise prices, then set
`NEXT_PUBLIC_SHOP_VAT=included` in Vercel and redeploy.

## Sources

- [Trade registration, § 14 GewO](https://www.gesetze-im-internet.de/gewo/__14.html)
- [Small-business rule, IHK München](https://www.ihk-muenchen.de/ratgeber/steuern/umsatzsteuer/kleinunternehmerregelung/) (federal law, the same in every city)
- [Withdrawal button, IHK Karlsruhe](https://www.ihk.de/karlsruhe/fachthemen/recht/internetrecht/fallback1433495812828/widerrufsbutton-wird-verpflichtend-7020816)
- [Product safety details in online shops, IHK Bodensee-Oberschwaben](https://www.ihk.de/bodensee-oberschwaben/innovation/innovation-und-technologie/produktentwicklung/neue-verordnung-ueber-die-produktsicherheit-5834860)
