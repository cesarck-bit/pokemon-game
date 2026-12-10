# Pokémon Battle Arena

A two-Pokémon battle game built with HTML, CSS, and vanilla JavaScript, powered by the free [PokéAPI](https://pokeapi.co/) (no API key, no backend).

**Live demo:** https://cesarck-bit.github.io/pokemon-game/

**Video demo:** https://youtu.be/A_YLdxRoMDc 

## How to play

1. Search for a Pokémon in each of the two boxes. Suggestions appear when you pause typing.
2. Click **Select** on a suggestion to load that Pokémon.
3. When both fighters are chosen, click **Start battle**.
4. Click any move button to hit the opponent for random damage. There are no turns: attack whenever you want.
5. When a Pokémon reaches 0 HP, the winner is announced. Click **Play again** to pick two new fighters.

## Features

- Live search with debounce (500 ms), so a request is not made on every keystroke
- Pokémon names loaded once and filtered locally
- Loading, "not found", and network error messages
- Late responses are ignored, so an old request cannot overwrite a newer selection
- Front and back sprites, HP bars, and four moves per fighter
- Random damage between 5 and 30, never higher than the opponent's max HP minus 1
- Result screen with a reset to the picker

## Tech stack

- HTML, CSS, JavaScript (no frameworks)
- [PokéAPI](https://pokeapi.co/)
- GitHub Pages

## Run locally

1. Clone the repository:
   ```bash
   git clone https://github.com/cesarck-bit/pokemon-game.git
   ```
2. Open the folder in VS Code.
3. Right-click `index.html` and choose **Open with Live Server**.

## Project structure

```
pokemon-game/
├── index.html   # Three screens: picker, battle, result
├── styles.css   # Styles
├── script.js    # Config, state, utilities, API, render, search, selection, battle, init
└── README.md
```

## Credits

Pokémon data and sprites come from [PokéAPI](https://pokeapi.co/). Pokémon is a trademark of Nintendo, Game Freak, and Creatures Inc. This is a student project with no commercial use.