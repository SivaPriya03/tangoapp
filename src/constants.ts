import type { Dependency } from './types'

export const BOARD_SIZE = 6
export type DependencyMap = {
  [key: string]: Dependency
}

// Puzzle data (pieces and `=` / `x` signs) now comes from createPuzzle() in
// ./puzzles. A dependencyMap key is `${row}${col}`. Only top and right are
// stored: a sign drawn on the wall between two cells belongs to the cell on
// the left (right wall) or the lower cell (top wall).
