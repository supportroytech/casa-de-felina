# FELINA

Website for **CASA DI FELINA**, a luxury brand of peignoirs designed for women to feel confident and beautiful at home.

*Luxury in every little moment.*

## What's inside

- `index.html`: the whole site (store + admin panel) in one file
- `assets/`: logo, raspberry illustrations and robe photos

### Store
- Hero with draggable, tossable raspberries
- Philosophy, story, "Why FELINA", satin & silk sections
- Eight robes arranged by short/long length and four colors, with optimized media galleries
- Bag and cash-on-delivery checkout with a WhatsApp follow-up button

### Admin (`index.html#admin`, link in the footer)
Orders · Products · WhatsApp · Customers · Analytics · Settings

## Run it
Open `index.html` in a browser or serve the repository root with any static server.

## Cloudflare Pages

Orders, customer details, and piece counts are stored in a D1 database through Pages Functions. The admin door uses `ADMIN_PASSWORD` and closes 30 minutes after sign-in.

Deploy from this folder. Wrangler here uses the `casadifelina` login (`casadifelina@gmail.com`). The D1 database `felina` is already created on that account and its id is in `wrangler.jsonc`.

```
npx wrangler pages secret put ADMIN_PASSWORD
npm run deploy
```

The secret is the admin password. It is not stored in the page. Local preview reads it from `.dev.vars`:

```
npm install
npm run db:migrate:local
npm run dev
```

Then open `http://127.0.0.1:8788/#admin`. The door closes 30 minutes after sign-in.

Pages settings if you connect Git: build command `exit 0`, build output directory `.`. The project root for that connection is this folder. Do not set the build command to `npm run db:migrate`.

## Notes
- The catalog still lives in the page. Names, emails, order numbers, dates, and click counts live in D1 once the site is deployed.
- `.dev.vars` holds the local admin password and is not committed.
- Brand colors: Raspberry Burgundy `#951E40`, Silken Gold `#E8CFA3`.
