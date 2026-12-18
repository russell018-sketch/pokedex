// Your own card pictures: put a file in src/card-pictures/ named after the card's ID,
// e.g. "30th-B.jpg" or "sve-1.png" (capital letters don't matter).
// The ID is shown on every "No picture yet" box. Vite finds the files by itself.
const files = import.meta.glob('./card-pictures/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const byId = new Map(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase(), url])
)

export const customPicture = (cardId) => byId.get(String(cardId).toLowerCase()) ?? null
