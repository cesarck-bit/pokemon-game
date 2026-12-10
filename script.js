/* ==========================================================================
   Pokémon Battle Arena
   Sections:
   1. Config
   2. State
   3. Utilities
   4. API (fetch only, no DOM)
   5. Render (DOM only)
   6. Search logic
   7. Selection logic
   8. Battle logic
   9. Init
   ========================================================================== */

/* ==========================================================================
   1. CONFIG
   ========================================================================== */

const BASE_URL = "https://pokeapi.co/api/v2";
const POKEMON_LIST_LIMIT = 1000;
const MOVES_PER_FIGHTER = 4;
const DEBOUNCE_DELAY_MS = 500;
const SUGGESTION_LIMIT = 8;
const MIN_DAMAGE = 5;
const MAX_DAMAGE = 30;
const RESULT_DELAY_MS = 800;

/* ==========================================================================
   2. STATE
   ========================================================================== */

const state = {
  pokemonNames: [],
  fighters: { 1: null, 2: null },
  currentHp: { 1: 0, 2: 0 },
  battleOver: false,
  // Incremented on every selection so late responses can be ignored
  requestIds: { 1: 0, 2: 0 },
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

// Returns a random integer between min and max, both included
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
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
   5. RENDER
   ========================================================================== */

// Show a message (loading, not found, error) under a search box
function setStatus(slot, message) {
  document.getElementById(`status-${slot}`).textContent = message;
}

// Draw the suggestion list, one "Select" button per name
function renderSuggestions(slot, names) {
  const list = document.getElementById(`suggestions-${slot}`);
  list.innerHTML = "";

  names.forEach((name) => {
    const item = document.createElement("li");

    const label = document.createElement("span");
    label.textContent = `${name}`;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Select";
    button.addEventListener("click", () => selectPokemon(slot, name));

    item.append(label, button);
    list.appendChild(item);
  });
}

// Draw the chosen Pokémon (sprite, name, HP), or clear the preview if null
function renderPreview(slot, pokemon) {
  const container = document.getElementById(`preview-${slot}`);
  container.innerHTML = "";

  if (!pokemon) {
    return;
  }

  if (pokemon.frontSprite) {
    const image = document.createElement("img");
    image.src = pokemon.frontSprite;
    image.alt = pokemon.name;
    container.appendChild(image);
  }

  const name = document.createElement("p");
  name.textContent = pokemon.name;

  const hp = document.createElement("p");
  hp.textContent = `HP: ${pokemon.hp}`;

  container.append(name, hp);
}

// Enable "Start battle" only when both fighters are chosen
function updateStartButton() {
  const ready = state.fighters[1] !== null && state.fighters[2] !== null;
  document.getElementById("start-battle-btn").disabled = !ready;
}

// Show one screen and hide the others
function showScreen(screenId) {
  ["picker-screen", "battle-screen", "result-screen"].forEach((id) => {
    document.getElementById(id).classList.toggle("hidden", id !== screenId);
  });
}

// Update the HP bar and the HP text of one fighter
function renderHp(slot, current, max) {
  const percent = max === 0 ? 0 : (current / max) * 100;
  document.getElementById(`hp-fill-${slot}`).style.width = `${percent}%`;
  document.getElementById(`hp-text-${slot}`).textContent = `${current} / ${max}`;
}

// Draw one fighter on the battle screen (fighter 1 shows its back, fighter 2 its front)
function renderBattleFighter(slot, pokemon) {
  const sprite = document.getElementById(`sprite-${slot}`);
  const preferred = slot === 1 ? pokemon.backSprite : pokemon.frontSprite;
  sprite.src = preferred || pokemon.frontSprite || pokemon.backSprite;
  sprite.alt = pokemon.name;

  document.getElementById(`name-${slot}`).textContent = pokemon.name;
  renderHp(slot, pokemon.hp, pokemon.hp);

  const movesContainer = document.getElementById(`moves-${slot}`);
  movesContainer.innerHTML = "";

  pokemon.moves.forEach((move) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = move;
    button.addEventListener("click", () => attack(slot));
    movesContainer.appendChild(button);
  });
}

// Disable every move button (used when the battle ends)
function disableMoveButtons() {
  document.querySelectorAll(".moves button").forEach((button) => {
    button.disabled = true;
  });
}

// Show the result screen with the winner's name
function renderResult(winnerName) {
  document.getElementById("result-message").textContent = `${winnerName} wins!`;
  showScreen("result-screen");
}

/* ==========================================================================
   6. SEARCH LOGIC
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
      // The list failed to load: keep the error message that is already shown
      if (state.pokemonNames.length === 0) {
        return;
      }

      const suggestions = getSuggestions(value);
      renderSuggestions(slot, suggestions);

      if (value.trim() !== "" && suggestions.length === 0) {
        setStatus(slot, "No Pokémon found.");
      } else {
        setStatus(slot, "");
      }
    }, DEBOUNCE_DELAY_MS);

    input.addEventListener("input", (event) => handleSearch(event.target.value));
  });
}

/* ==========================================================================
   7. SELECTION LOGIC
   ========================================================================== */

// Load the chosen Pokémon into its slot
async function selectPokemon(slot, name) {
  const requestId = ++state.requestIds[slot];

  state.fighters[slot] = null;
  renderSuggestions(slot, []);
  renderPreview(slot, null);
  updateStartButton();
  setStatus(slot, `Loading ${name}...`);
  document.getElementById(`search-${slot}`).value = name;

  try {
    const pokemon = await fetchPokemon(name);

    // A newer selection started while this one was loading: ignore this result
    if (requestId !== state.requestIds[slot]) {
      return;
    }

    state.fighters[slot] = pokemon;
    setStatus(slot, "");
    renderPreview(slot, pokemon);
  } catch (error) {
    if (requestId !== state.requestIds[slot]) {
      return;
    }

    setStatus(
      slot,
      error.status === 404
        ? "Pokémon not found."
        : "Something went wrong. Please try again."
    );
  }

  updateStartButton();
}

/* ==========================================================================
   8. BATTLE LOGIC
   ========================================================================== */

// Start the battle with the two chosen fighters
function startBattle() {
    state.battleOver = false;
  [1, 2].forEach((slot) => {
    state.currentHp[slot] = state.fighters[slot].hp;
    renderBattleFighter(slot, state.fighters[slot]);
  });

  showScreen("battle-screen");
}


// Random damage: from MIN_DAMAGE up to the smaller of MAX_DAMAGE and (max HP - 1),
// so no single hit can take a full-HP fighter down. At least 1 so every battle can end.
function getRandomDamage(defenderMaxHp) {
  const maxDamage = Math.max(1, Math.min(MAX_DAMAGE, defenderMaxHp - 1));
  const minDamage = Math.min(MIN_DAMAGE, maxDamage);
  return randomInt(minDamage, maxDamage);
}

// The attacker hits the opponent: lower HP, update the bar, check for the end
function attack(attackerSlot) {
  if (state.battleOver) {
    return;
  }

  const defenderSlot = attackerSlot === 1 ? 2 : 1;
  const defender = state.fighters[defenderSlot];
  const damage = getRandomDamage(defender.hp);

  state.currentHp[defenderSlot] = Math.max(0, state.currentHp[defenderSlot] - damage);
  renderHp(defenderSlot, state.currentHp[defenderSlot], defender.hp);

  if (state.currentHp[defenderSlot] === 0) {
    state.battleOver = true;
    disableMoveButtons();
    const winnerName = state.fighters[attackerSlot].name;
    setTimeout(() => renderResult(winnerName), RESULT_DELAY_MS);
  }
}

// Clear everything and go back to the picker for two new fighters
function resetGame() {
  [1, 2].forEach((slot) => {
    // Invalidate any request still loading so it cannot fill a cleared slot
    state.requestIds[slot]++;
    state.fighters[slot] = null;
    state.currentHp[slot] = 0;

    document.getElementById(`search-${slot}`).value = "";
    renderSuggestions(slot, []);
    renderPreview(slot, null);
    setStatus(slot, "");
  });

  state.battleOver = false;
  updateStartButton();
  showScreen("picker-screen");
}


/* ==========================================================================
   9. INIT
   ========================================================================== */

async function init() {
  setupSearchInputs();
  document.getElementById("start-battle-btn").addEventListener("click", startBattle);
  document.getElementById("play-again-btn").addEventListener("click", resetGame);
  setStatus(1, "Loading Pokémon list...");
  setStatus(2, "Loading Pokémon list...");

  try {
    state.pokemonNames = await fetchPokemonNames();
    setStatus(1, "");
    setStatus(2, "");
  } catch (error) {
    const message = "Could not load the Pokémon list. Please reload the page.";
    setStatus(1, message);
    setStatus(2, message);
    console.error("Could not load the Pokémon list:", error.message);
  }
}

init();