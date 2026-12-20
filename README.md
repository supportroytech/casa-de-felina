# FELINA

Website for **CASA DI FELINA**, a luxury brand of peignoirs designed for women to feel confident and beautiful at home.

*Luxury in every little moment.*

## What's inside

- `index.html`: the whole site (store + admin panel) in one file
- `assets/`: logo, raspberry illustrations and robe photos

### Store
- Hero with draggable, tossable raspberries
- Philosophy, story, "Why FELINA", satin & silk sections
- Collection with Robes / Exclusive Items tabs, fabric, length and color options
- Bag and cash-on-delivery checkout with a WhatsApp follow-up button

### Admin (`index.html#admin`, link in the footer)
Orders · Products · WhatsApp · Customers · Analytics · Settings

## Run it
The live site is https://casadifelina.com. Every push to `main` deploys it automatically through Cloudflare Pages. Opening `index.html` directly shows the store with data saved in that browser only.

### Discount codes (Admin → Discount codes)
Percentage or fixed amount off, a total limit ("first 500 orders"), a limit per customer (matched by WhatsApp number or email), optional start and last day, and an on/off switch. Customers enter the code at checkout; the server checks it and counts every use.

## Shared store
The live site runs on Cloudflare Pages. `functions/` holds the API, and products, settings, orders and discount codes are kept in a D1 database bound as `DB`, so every admin sees the same data on any device. Tables are created on first use, no migration step is needed.

To connect it: Cloudflare dashboard → Workers & Pages → the site's project → Settings → Bindings → Add → D1 database, variable name `DB`, database `felina` → Save, then redeploy. Optional: add a secret `ADMIN_PASSWORD` to open the admin with that password as well.

Until the database is connected the site keeps working the old way, with data saved in each browser.

## Notes
- The admin password starts as the original one. Change it in Admin → Settings and it changes for everyone.
- Every admin change is timestamped per field, and the latest change wins on every device.
- Edits saved in a browser before the store was shared merge into the shared store by themselves the first time an admin logs in on that device. Fields changed on only one device are kept; a field changed differently on two devices keeps the first value and is listed on the admin home. Changes made in the shared admin are never overwritten by an old browser copy.
- Brand colors: Raspberry Burgundy `#951E40`, Silken Gold `#E8CFA3`.
