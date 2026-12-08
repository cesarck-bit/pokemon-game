/* ==========================================================================
   Pokémon Battle Arena
   Sections:
   1. Config
   2. API (fetch only, no DOM)
   ========================================================================== */

/* ==========================================================================
   1. CONFIG
   ========================================================================== */

const BASE_URL = "https://pokeapi.co/api/v2";
const POKEMON_LIST_LIMIT = 1000;
const MOVES_PER_FIGHTER = 4;

/* ==========================================================================
   2. API
   ========================================================================== */

// Fetch the list of Pokémon names used by the search box
async function fetchPokemonNames() {
  const response = await fetch(`${BASE_URL}/pokemon?limit=${POKEMON_LIST_LIMIT}`);

  if (!response.ok) {
    const error = new Error(`Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.results.map((pokemon) => pokemon.name);
}

// Fetch one Pokémon by name or ID and return only the fields the game needs
async function fetchPokemon(nameOrId) {
  const response = await fetch(`${BASE_URL}/pokemon/${nameOrId}`);

  if (!response.ok) {
    const error = new Error(`Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();

  return {
    name: data.name,
    hp: data.stats.find((stat) => stat.stat.name === "hp").base_stat,
    frontSprite: data.sprites.front_default,
    backSprite: data.sprites.back_default,
    moves: data.moves
      .slice(0, MOVES_PER_FIGHTER)
      .map((move) => move.move.name),
  };
}
