/* ==========================================================================
   Pokémon Battle Arena
   Sections:
   1. Config
   2. State
   3. Utilities
   4. API (fetch only, no DOM)
   5. Search logic
   6. Init
   ========================================================================== */

/* ==========================================================================
   1. CONFIG
   ========================================================================== */

const BASE_URL = "https://pokeapi.co/api/v2";
const POKEMON_LIST_LIMIT = 1000;
const MOVES_PER_FIGHTER = 4;
const DEBOUNCE_DELAY_MS = 500;
const SUGGESTION_LIMIT = 8;

/* ==========================================================================
   2. STATE
   ========================================================================== */

const state = {
  pokemonNames: [],
};

/* ==========================================================================
   3. UTILITIES
   ========================================================================== */

// Returns a version of callback that only runs after delay ms without new calls
function debounce(callback, delay) {
  let timeoutId;

  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => callback(...args), delay);
  };
}

/* ==========================================================================
   4. API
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

/* ==========================================================================
   5. SEARCH LOGIC
   ========================================================================== */

// Return up to SUGGESTION_LIMIT names matching the query (names that start with it first)
function getSuggestions(query) {
  const text = query.trim().toLowerCase();

  if (text === "") {
    return [];
  }

  const startsWith = state.pokemonNames.filter((name) => name.startsWith(text));
  const contains = state.pokemonNames.filter(
    (name) => !name.startsWith(text) && name.includes(text)
  );

  return [...startsWith, ...contains].slice(0, SUGGESTION_LIMIT);
}

// Connect each search box to a debounced handler
function setupSearchInputs() {
  [1, 2].forEach((slot) => {
    const input = document.getElementById(`search-${slot}`);

    const handleSearch = debounce((value) => {
      const suggestions = getSuggestions(value);
      console.log(`Fighter ${slot}:`, suggestions); // TEMP: replaced in Step 4
    }, DEBOUNCE_DELAY_MS);

    input.addEventListener("input", (event) => handleSearch(event.target.value));
  });
}

/* ==========================================================================
   6. INIT
   ========================================================================== */

async function init() {
  setupSearchInputs();

  try {
    state.pokemonNames = await fetchPokemonNames();
  } catch (error) {
    console.error("Could not load the Pokémon list:", error.message);
  }
}

init();