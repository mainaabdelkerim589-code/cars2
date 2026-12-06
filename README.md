# MOTORVERSE

MOTORVERSE is a premium multi-brand automotive showroom and e-commerce demonstration built with React, TypeScript, and Vite.

The V5 target market is Chad, with Arabic as the default language and French and English supported. Public listings are demonstration catalog records until an authorized administrator verifies local inventory. Public prices are not shown.

## Run locally

```cmd
npm install
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## Production build

```cmd
npm run build
npm run preview
```

## Included

- Cinematic responsive homepage
- Vehicle catalog with search and category filters
- Vehicle detail and comparison views
- Smart car finder
- Favorites and vehicle bag persistence
- Checkout and unique reservation confirmation
- Showcase fallback with quality selectors
- RTL layout toggle
- Customer account and admin demonstrations

## Data and external services

The current inventory and reservation workflow are frontend demonstrations using localStorage. A PostgreSQL/Express backend, hosted payments, authentication, and licensed 3D models require the credentials and infrastructure listed in `.env.example` and `PROJECT_STATUS.md`.

Vehicle specifications and prices shown in the demo are illustrative and must not be presented as verified manufacturer data.

## Vehicle imagery

Catalog vehicles currently use generated identity illustrations, visibly labeled as illustrations because their exact model-year/generation photographs have not been verified. No catalog photo or 3D model is presented as authentic. The home hero uses a local Pexels photograph by Jackson Jacob (photo 20584983), described by Pexels as a Toyota Land Cruiser in the UAE; it is illustrative and is not a photograph of Chad. Pexels' license permits free use and does not require attribution: https://www.pexels.com/license/. Source: https://www.pexels.com/photo/toyota-land-cruiser-on-desert-20584983/.

## Smart vehicle request cards

Find My Car, catalog purchase inquiries, and configurator requests generate a localized PNG card in the browser. The card and any optional reference image are held in memory; customer details are not stored for this flow. Download the PNG, then attach it manually in WhatsApp. The local reference is not a tracking number, and MOTORVERSE receives no inquiry until the customer sends the WhatsApp message.

Automated image delivery could be explored in a future version using the WhatsApp Business API and its required business setup and credentials. It is not part of this static frontend.
