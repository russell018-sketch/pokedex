import { getJSON } from './cache.js'

const BASE = 'https://pokeapi.co/api/v2'

// The id is the last number in the URL, e.g. .../pokemon/25/ -> 25
export function idFromUrl(url) {
  return Number(url.split('/').filter(Boolean).pop())
}

export function spriteUrl(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
}

// Full list (name + id only), fast: one request
export async function getAllPokemon() {
  const data = await getJSON(`${BASE}/pokemon?limit=2000`)
  return data.results
    .map((p) => ({ name: p.name, id: idFromUrl(p.url) }))
    .filter((p) => p.id < 10000) // skip alternate forms like mega/gmax
}

// Types for the filter dropdown, and which Pokémon have each type
export async function getTypes() {
  const data = await getJSON(`${BASE}/type`)
  return data.results.map((t) => t.name).filter((n) => !['unknown', 'shadow', 'stellar'].includes(n))
}

export async function getPokemonOfType(type) {
  const data = await getJSON(`${BASE}/type/${type}`)
  return new Set(data.pokemon.map((p) => p.pokemon.name))
}

export async function getPokemon(name) {
  return getJSON(`${BASE}/pokemon/${name}`)
}

export async function getSpecies(name) {
  return getJSON(`${BASE}/pokemon-species/${name}`)
}
