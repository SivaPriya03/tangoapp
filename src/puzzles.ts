import { BOARD_SIZE, type DependencyMap } from './constants'
import type { AppState, Cell, Dependency, Piece } from './types'
import { checkMove } from './utils'

const CLUE_COUNT = 8
const CONSTRAINT_COUNT = 6

type Random = () => number

export type Puzzle = {
  initialState: AppState
  dependencyMap: DependencyMap
}

const PIECES: Piece[] = ['Moon', 'Sun']

const cellKey = (row: number, col: number) => `${row}${col}`

const shuffle = <T>(items: readonly T[], random: Random): T[] => {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const emptyBoard = (): Cell[][] =>
  Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, (): Cell => ({
      piece: 'None',
      status: 'default',
    })),
  )

// Backtracking fill, one cell at a time in reading order. A branch is kept
// only while checkMove (the same rules the game uses) reports no ERROR, so the
// finished board is a valid solution by construction.
const fillBoard = (
  cells: Cell[][],
  index: number,
  random: Random,
): Cell[][] | null => {
  if (index === BOARD_SIZE * BOARD_SIZE) return cells
  const row = Math.floor(index / BOARD_SIZE)
  const col = index % BOARD_SIZE

  for (const piece of shuffle(PIECES, random)) {
    const next = cells.map((rowItems, i) =>
      i === row
        ? rowItems.map((cell, j) => (j === col ? { ...cell, piece } : cell))
        : rowItems,
    )
    if (checkMove(next, {}).type === 'ERROR') continue
    const solved = fillBoard(next, index + 1, random)
    if (solved) return solved
  }
  return null
}

const allPositions = () =>
  Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => ({
    row: Math.floor(i / BOARD_SIZE),
    col: i % BOARD_SIZE,
  }))

// Returns a fresh puzzle: a random valid board with some pieces revealed as
// locked clues and some `=` / `x` signs derived from that board. Pass a seeded
// `random` for a repeatable puzzle (useful in tests).
export const createPuzzle = (random: Random = Math.random): Puzzle => {
  const solution = fillBoard(emptyBoard(), 0, random)
  if (!solution) throw new Error('Could not generate a puzzle')

  const clues = new Set(
    shuffle(allPositions(), random)
      .slice(0, CLUE_COUNT)
      .map(({ row, col }) => cellKey(row, col)),
  )

  const cells = solution.map((rowItems, row) =>
    rowItems.map((cell, col): Cell =>
      clues.has(cellKey(row, col))
        ? { ...cell, status: 'locked' }
        : { ...cell, piece: 'None' },
    ),
  )

  // Signs are stored once per wall: on the left cell (right wall) or the lower
  // cell (top wall), so a cell holds at most one sign.
  const dependencyMap: DependencyMap = {}
  for (const { row, col } of shuffle(allPositions(), random)) {
    if (Object.keys(dependencyMap).length === CONSTRAINT_COUNT) break

    const positions: Array<Dependency['position']> = []
    if (col < BOARD_SIZE - 1) positions.push('right')
    if (row > 0) positions.push('top')
    const position = positions[Math.floor(random() * positions.length)]
    if (!position) continue

    const other =
      position === 'right' ? { row, col: col + 1 } : { row: row - 1, col }
    // A sign between two revealed pieces gives the player nothing to deduce.
    if (clues.has(cellKey(row, col)) && clues.has(cellKey(other.row, other.col))) {
      continue
    }

    const same =
      solution[row]?.[col]?.piece === solution[other.row]?.[other.col]?.piece
    dependencyMap[cellKey(row, col)] = { position, sign: same ? '=' : 'x' }
  }

  return {
    initialState: { cells, gameOver: false, timeInSeconds: 0 },
    dependencyMap,
  }
}
