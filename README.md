# Cyber-Pokémon Battle Game

A cyberpunk-themed Pokémon battle simulator built with React, featuring a complete Pokédex, team management, and turn-based battles.

## Features

### Pokédex
- Browse all Pokémon with pagination (20 per page)
- Search by name or ID
- Filter by type (Fire, Water, Electric, etc.)
- View detailed stats, types, and abilities
- See evolution chains

### Favorites
- Add/remove Pokémon to favorites
- Persistent storage via JSON Server
- Quick access to favorite Pokémon

### Team Management
- Create custom teams (up to 6 Pokémon)
- Edit existing teams
- Delete teams
- View team compositions with Pokémon sprites and types

### Battle System
- Turn-based combat mechanics
- Type effectiveness calculations (super effective, not very effective, immune)
- Critical hit system based on speed stats
- STAB (Same-Type Attack Bonus)
- AI opponent with strategic move selection
- Three difficulty levels:
  - Easy: AI team 30% weaker than player
  - Medium: AI team equal strength
  - Hard: AI team 30% stronger than player
- Battle animations with Framer Motion
- Real-time HP tracking and visual indicators

### Battle History
- View past battles
- Track win/loss records
- See team compositions from previous battles
- Delete individual battles or clear entire history

## Tech Stack

- **React 19.0.0** - UI framework
- **React Router DOM 7.5.1** - Client-side routing
- **Tailwind CSS 4.1.4** - Styling
- **Framer Motion 12.7.4** - Animations
- **Recharts 2.15.3** - Data visualization
- **Lucide React 0.503.0** - Icons
- **Vite 6.3.1** - Build tool and dev server
- **JSON Server 1.0.0-beta.3** - Local API for persistence

## Installation

```bash
# Install dependencies
npm install
```

## Running the Application

The application requires two servers to run:

```bash
# Terminal 1: Start the development server
npm run dev

# Terminal 2: Start JSON Server (for data persistence)
npm run server
```

- Vite dev server runs on `http://localhost:5173`
- JSON Server runs on `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start Vite development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run server` - Start JSON Server on port 3000

## Project Structure

```
src/
├── components/
│   ├── Battle/          # Battle arena, animations, controls
│   ├── Favorites/       # Favorites list view
│   ├── History/         # Battle history tracking
│   ├── Pokedex/         # Pokémon listing, search, pagination
│   ├── PokemonDetail/   # Detail view, stats, evolution
│   └── Teams/           # Team creation and management
├── contexts/
│   ├── BattleContext.jsx    # Battle state management
│   ├── FavoritesContext.jsx # Favorites state management
│   ├── PokemonContext.jsx   # Pokémon data management
│   └── TeamsContext.jsx     # Team state management
├── services/
│   ├── api.js           # API calls to PokeAPI and JSON Server
│   └── localStorage.js  # Local storage utilities
├── utils/
│   ├── battleLogic.js   # Battle mechanics and calculations
│   ├── helpers.js       # General utility functions
│   └── pokemonHelpers.js # Pokémon-specific utilities
├── App.jsx              # Main app component with routing
├── main.jsx             # App entry point
└── index.css            # Global styles
```

## Data Persistence

The app uses JSON Server to persist:
- **Favorites** - Stored at `/favorites`
- **Teams** - Stored at `/teams`
- **Battles** - Stored at `/battles`

Data is saved in `db.json` in the root directory.

## Battle Mechanics

### Damage Calculation
The battle system uses a simplified Pokémon damage formula:

```
Damage = ((2 * Level / 5 + 2) * Power * (Attack / Defense) / 50 + 2)
         × TypeEffectiveness
         × STAB (1.5x if move type matches Pokémon type)
         × Critical (1.5x on critical hit)
         × Random (0.85-1.0)
```

### Type Effectiveness
- **Super Effective**: 2x damage (4x for dual weakness)
- **Not Very Effective**: 0.5x damage (0.25x for dual resistance)
- **Immune**: 0x damage (no effect)

### Critical Hits
- Base rate: 6.25%
- Speed stat increases critical hit chance slightly
- Critical hits deal 1.5x damage

### AI Strategy
- AI evaluates type effectiveness for all available moves
- Prioritizes super effective moves
- Falls back to random move selection if no advantage found

## API Integration

### PokeAPI
The app fetches Pokémon data from [PokeAPI](https://pokeapi.co/):
- Pokémon list and details
- Species information
- Evolution chains
- Type effectiveness data

### Caching
API responses are cached to reduce redundant requests and improve performance.

## Offline Support

If JSON Server is unavailable, the app falls back to:
- Local storage for favorites and teams
- In-memory state for battle history
- Visual indicator shows connection status

## Browser Support

Modern browsers with ES6+ support required:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Development

Built with:
- ESLint for code linting
- Vite for fast HMR (Hot Module Replacement)
- React DevTools compatible

## License

This project is for educational purposes.
