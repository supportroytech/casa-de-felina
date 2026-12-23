# FELINA

Website for **CASA DI FELINA**, a luxury brand of peignoirs designed for women to feel confident and beautiful at home.

*Luxury in every little moment.*

## What's inside

- `index.html`: the whole site (store + admin panel) in one file
- `assets/`: logo, raspberry illustrations and robe photos

### Store
- Hero with draggable, tossable raspberries
- Philosophy, story, "Why FELINA", satin & silk sections
- Eight robes on Short / Long tabs (burgundy, blush pink, ivory, noir), each with a photo and video gallery
- Two materials (Classic Satin and Premium Charmeuse Satin by default) whose names and lines are set in Admin → Settings
- Made-to-measure fitting, a gift card under "Make it a gift", and a checkout that ends on WhatsApp, with payment completed on the spot with the order after customer service assistance
- Order policy at `policy.html`

### Admin (`index.html#admin`, link in the footer)
Orders · Products · WhatsApp · Customers · Analytics (with opened, in bag and ordered counts per robe) · Discount codes · Settings

## Run it
The live site is https://casadifelina.com. Every push to `main` deploys it automatically through Cloudflare Pages. The admin only works against the shared store; if it can't be reached, the admin waits and retries instead of saving anything on one device.

### Discount codes (Admin → Discount codes)
Percentage or fixed amount off, a total limit ("first 500 orders"), a limit per customer (matched by WhatsApp number or email), optional start and last day, and an on/off switch. Customers enter the code at checkout; the server checks it and counts every use.

## Shared store
The live site runs on Cloudflare Pages. `functions/` holds the API, and products, settings, orders and discount codes are kept in a D1 database bound as `DB`, so every admin sees the same data on any device. Tables are created on first use, no migration step is needed.

To connect it: Cloudflare dashboard → Workers & Pages → the site's project → Settings → Bindings → Add → D1 database, variable name `DB`, database `felina` → Save, then redeploy. Optional: add a secret `ADMIN_PASSWORD` to open the admin with that password as well.

If the database can't be reached, visitors still see the built-in catalog and their order is sent on WhatsApp.

## Notes
- The admin password starts as the original one. Change it in Admin → Settings and it changes for everyone.
- Every admin change is timestamped per field, and the latest change wins on every device.
- Edits saved in a browser before the store was shared merge into the shared store by themselves the first time an admin logs in on that device. Fields changed on only one device are kept; a field changed differently on two devices keeps the first value and is listed on the admin home. Changes made in the shared admin are never overwritten by an old browser copy.
- Brand colors: Raspberry Burgundy `#951E40`, Silken Gold `#E8CFA3`.
