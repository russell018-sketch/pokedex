# Master Set Tracker

A Pokémon Pokédex and Pokémon Trading Card Game collection tracker built with React and Vite. Browse Pokémon and card printings, track cards you own, organize sets, keep a wishlist, and build decks.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Build and preview

```sh
npm run build
npm run preview
```

Vite writes the production site to `dist/`. Deploy that folder to a static host. This is a single-page app, so configure the host to serve `index.html` for application routes on refresh. The included `vercel.json` and `public/_redirects` provide rewrite rules for supported hosts.

## Tests

Run the automated backup parsing and deck validation checks with:

```sh
npm test
```

Browser-level smoke tests cover deck creation, collection copy controls, full-backup import, and set loading:

```sh
npx playwright install chromium
npm run test:e2e
```

## Features

- **Pokémon:** Browse the PokéAPI Pokédex, search by name or number, filter by type, sort, and open Pokémon details.
- **Legendary:** Browse the legendary Pokémon list and open their details.
- **Pokémon card art:** Pokémon detail pages show matching TCG cards by National Pokédex number, grouped into rarity categories. Card images can be opened larger.
- **Trainers & Energy:** Browse Supporter, Item, Tool, Stadium, Energy, and other Trainer cards. Open a card name to see its printings and rarity groups. Pokémon TCG Pocket cards are excluded.
- **Sets:** Browse sets by series, open a set to browse its cards, and filter by rarity.
- **Collection / I Have It:** Track copy counts for individual card printings and view them in the collection binder. Existing saved card IDs migrate to one copy each. Export or restore owned cards, wishlist entries, and decks together in one full backup.
- **Wishlist:** Search for cards and track how many copies you want. Export and import a JSON backup; imports merge by card ID and keep the larger wanted quantity.
- **Deck Builder:** Create and manage decks, add cards, and review deck size and legality checks. Export and import deck backups; imports merge by deck ID. Update `src/standard.js` when the Standard season or regulation marks change.
- **Preferences:** Light and dark themes; list search, filters, and sorting are reflected in the URL.
- **Refresh card data:** Use the footer action to clear cached TCGdex card and set data, then reload the page to fetch it again.

## Data and saved information

Pokémon data comes from [PokéAPI](https://pokeapi.co/). Trading card data comes from [TCGdex](https://tcgdex.dev/); card image fallbacks may use the PokéTCG image service. The app fetches this data from the browser and does not require an API key.

Owned card quantities, wishlist entries, decks, and the selected theme are stored in browser local storage. They are local to that browser profile and are not synced between devices. Wishlist and deck data have individual backups on their pages; the collection page backs up all three together in one JSON file. Full backup imports merge into the saved data. API responses are cached in memory and, where supported, in browser Cache Storage for up to a day; use the footer refresh action to clear TCGdex card and set data.

## Add a custom card image

Place the image in `src/card-pictures/` and name it with the card ID shown in the app, for example `30th-B.jpg`. Supported formats include JPG, PNG, WebP, and AVIF. Custom images take priority over API-provided images and fallbacks. Since these files are bundled by Vite, rebuild and redeploy after adding or changing one.

## Project layout

- `src/App.jsx` — app shell, navigation, routes, and theme
- `src/api.js` — stable re-export surface for the API modules
- `src/api/cache.js` — shared in-memory and browser Cache Storage request cache
- `src/api/pokemon.js` — PokéAPI requests and Pokémon helpers
- `src/api/tcg-cards.js` — TCGdex card queries, rarity groups, and card shaping
- `src/api/tcg-sets.js` — TCGdex set and series queries
- `src/owned.js` — owned-card state and collection backup import/export
- `src/fullBackup.js` — combined owned-card, wishlist, and deck backup actions
- `src/fullBackupData.js` — validation and merge logic for combined backups
- `src/pages/` — page components, including Pokédex, cards, sets, wishlist, collection, and deck builder
- `src/components/` — shared card, binder, viewer, and navigation components
- `src/card-pictures/` — custom card image overrides
- `src/index.css` — application styles and theme variables
