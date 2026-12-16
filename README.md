# TangoApp

A small Tango-style puzzle game built with React, TypeScript and Vite. Created for interview prep.

Fill the 6×6 grid with Moons (🌙) and Suns (☀️). Some cells are pre-filled and locked, and some walls between cells carry a sign:

- `=` means the two cells must hold the same piece.
- `x` means the two cells must hold different pieces.

## Tech stack

- [React](https://react.dev) 19 with `useReducer` for game state
- [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vite.dev) for dev server and build
- CSS Modules and [classnames](https://github.com/JedWatson/classnames) for styling
- [oxlint](https://oxc.rs) for linting

## Prerequisites

- [Node.js](https://nodejs.org) 20 or newer
- npm (comes with Node.js)

## Setup

```bash
git clone https://github.com/SivaPriya03/tangoapp.git
cd tangoapp
npm install
npm run dev
```

Then open the URL Vite prints, usually http://localhost:5173.

## Scripts

| Command           | What it does                                    |
| ----------------- | ----------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload            |
| `npm run build`   | Type-check with `tsc -b`, then build to `dist/` |
| `npm run preview` | Serve the production build locally              |
| `npm run lint`    | Run oxlint                                      |

## Project structure

```
src/
  App.tsx          Reducer, Grid, Timer and the TangoApp component
  constants.ts     BOARD_SIZE, initial board and dependencyMap
  types.ts         Piece, Status, Cell, Dependency, AppState
  utils.ts         Helpers
  App.module.css   Styles (CSS Modules)
  main.tsx         App entry point
```

## How the data is modelled

- `cells` is a `Cell[][]` grid. Each cell has a `piece` (`'Moon' | 'Sun' | 'None'`) and a `status`.
- `dependencyMap` is keyed by `` `${row}${col}` ``. Each wall sign is stored once, on the cell to its left (`right` wall) or the cell below it (`top` wall).
- Game state changes go through the reducer in `App.tsx` and must stay immutable.

## Troubleshooting

- **Port already in use:** Vite picks the next free port, or run `npm run dev -- --port 3000`.
- **Type errors on build:** `npm run build` runs `tsc -b` first, so fix type errors before the bundle step.
- **Blank page:** open the browser console. Errors at import time, such as in `constants.ts`, stop React from mounting.
