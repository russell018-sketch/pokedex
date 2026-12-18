# Pokédex (React + Vite)

## Run it
1. Open this folder in VS Code.
2. Open the terminal (Ctrl + `) and run:
   npm install
   npm run dev
3. Open the link it shows (usually http://localhost:5173).

## Files
- src/api.js                    all PokéAPI calls (with caching)
- src/pages/Pokedex.jsx         list page: search, type filter, "Load more"
- src/pages/PokemonDetail.jsx   detail page: image, types, description, stats
- src/components/PokemonCard.jsx  one card in the grid
- src/index.css                 styles

## Build for hosting
npm run build   ->  upload the "dist" folder (Netlify, Vercel, Cloudflare Pages)
Note: for the /pokemon/:name links to work after refresh, add a redirect
of all paths to /index.html on your host (Netlify: a "_redirects" file in
"public" with:  /*  /index.html  200).

## TCG chase cards section
The detail page shows which chase cards a Pokémon has, using the free TCGdex API
(https://tcgdex.dev, no key needed), matched by National Pokédex number:
I.R., S.I.R., H.R. (gold), U.R., S.R., Shiny, and other special rares
(ACE SPEC, Amazing, Radiant, Prime, LEGEND, LV.X...).
Edit RARITY_GROUPS in src/api.js to add or remove groups.
Click a card to see it bigger; tick "I have it" to track your master set
(saved in your browser).

## Trainers & Energy
The "Trainers & Energy" link in the header lists Supporter, Item, Tool, Stadium
and Energy cards (one tile per card name). Click a card to see every printing,
grouped by rarity (the same badges as the Pokémon pages, plus Double Rare, Rare, Uncommon, Common and Promo).
Pokémon TCG Pocket (phone game) cards are left out.

## I Have It
Every card you tick "I have it" on shows up on the "I Have It" page (link in the
header, with a count). Search, group by set or rarity, click a picture to zoom,
or click a name to open that Pokémon or card. Saved in this browser only.

## Sets
"Sets" in the header lists every set by series (newest first). Open a set to see
all its cards in number order, filter by rarity (I.R., S.I.R. ... Rare, Uncommon, Common), and
track your master-set progress. Set names on cards are clickable everywhere.

## Your own card pictures
Put a picture in `src/card-pictures/`, named after the card's ID (shown on every
"No picture yet" box), e.g. `30th-B.jpg`. It is used before TCGdex and the backup.
