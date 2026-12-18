# TangoApp

Created for interview prep. A small Tango-style puzzle game (Moon/Sun grid with `=` / `x` constraints) built with Vite, React and TypeScript, to practise the kind of problems asked in frontend interviews.

## Commands

- `npm run dev`: start the dev server
- `npm run build`: type-check (`tsc -b`) and build
- `npm run lint`: run oxlint
- `npm run preview`: preview the production build

## Structure

- `src/App.tsx`: reducer, `Grid`, `Timer` and the `TangoApp` component
- `src/constants.ts`: `BOARD_SIZE` and the `DependencyMap` type
- `src/puzzles.ts`: `createPuzzle()` returns a random puzzle with exactly one solution (`initialState` and `dependencyMap`); `App.tsx` calls it once per page load
- `src/describeCell.ts`: screen-reader labels for cells and moves
- `src/types.ts`: `Piece`, `Status`, `Cell`, `Dependency`, `AppState`
- `src/utils.ts`: helpers
- `src/App.module.css`: CSS Modules styles

## Conventions

- Styling uses CSS Modules (`*.module.css`) and the `classnames` library for conditional classes.
- Board is 6x6. A cell key in `dependencyMap` is `` `${row}${col}` ``.
- Constraint signs are stored once per wall, on the cell to the left (`right` wall) or the lower cell (`top` wall). Only `right` and `top` positions are used.
- Pre-filled pieces have `status: 'locked'`; empty cells are `'default'`.
- Reducer state updates must be immutable. `initialAppState` is shared module state, so never mutate it.

## Working with me (interview prep)

- When asked what's wrong with code, point out the mistake and explain why. Do not hand over the full solution unless asked ("fix it").
- Prefer explaining the concept behind a bug, such as typing, aliasing or CSS positioning, since the goal is to learn.
- Keep answers short and concrete.
