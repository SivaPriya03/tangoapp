import { BOARD_SIZE, type DependencyMap } from './constants'
import type { AppState, Cell, Dependency, Piece } from './types'
import { checkMove } from './utils'

// A puzzle starts with at least this many revealed pieces. More are revealed
// one at a time until only one solution is left.
const MIN_CLUE_COUNT = 8
const CONSTRAINT_COUNT = 6

type Random = () => number
type Position = { row: number; col: number }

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

const allPositions = (): Position[] =>
  Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => ({
    row: Math.floor(i / BOARD_SIZE),
    col: i % BOARD_SIZE,
  }))

const withPiece = (
  cells: Cell[][],
  { row, col }: Position,
  piece: Piece,
): Cell[][] =>
  cells.map((rowItems, i) =>
    i === row
      ? rowItems.map((cell, j) => (j === col ? { ...cell, piece } : cell))
      : rowItems,
  )

const emptyBoard = (): Cell[][] =>
  Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, (): Cell => ({
      piece: 'None',
      status: 'default',
    })),
  )

const positionAt = (index: number): Position => ({
  row: Math.floor(index / BOARD_SIZE),
  col: index % BOARD_SIZE,
})

// Backtracking fill in reading order. A branch is kept only while checkMove
// (the same rules the game uses) reports no ERROR, so the finished board is a
// valid solution by construction.
const fillBoard = (
  cells: Cell[][],
  index: number,
  random: Random,
): Cell[][] | null => {
  if (index === BOARD_SIZE * BOARD_SIZE) return cells

  for (const piece of shuffle(PIECES, random)) {
    const next = withPiece(cells, positionAt(index), piece)
    if (checkMove(next, {}).type === 'ERROR') continue
    const solved = fillBoard(next, index + 1, random)
    if (solved) return solved
  }
  return null
}

// Counts completions of `cells` that satisfy every rule and sign, stopping
// once `limit` is reached (we only need to know "none", "one" or "many").
const countSolutions = (
  cells: Cell[][],
  dependencyMap: DependencyMap,
  limit: number,
  index = 0,
): number => {
  if (index === BOARD_SIZE * BOARD_SIZE) return 1
  const position = positionAt(index)
  if (cells[position.row]?.[position.col]?.piece !== 'None') {
    return countSolutions(cells, dependencyMap, limit, index + 1)
  }

  let found = 0
  for (const piece of PIECES) {
    const next = withPiece(cells, position, piece)
    if (checkMove(next, dependencyMap).type === 'ERROR') continue
    found += countSolutions(next, dependencyMap, limit - found, index + 1)
    if (found >= limit) break
  }
  return found
}

// Picks random `=` / `x` signs whose values come from the solution. Signs are
// stored once per wall: on the left cell (right wall) or the lower cell (top
// wall), so a cell holds at most one sign.
const pickConstraints = (solution: Cell[][], random: Random): DependencyMap => {
  const dependencyMap: DependencyMap = {}
  for (const { row, col } of shuffle(allPositions(), random)) {
    if (Object.keys(dependencyMap).length === CONSTRAINT_COUNT) break

    const sides: Array<Dependency['position']> = []
    if (col < BOARD_SIZE - 1) sides.push('right')
    if (row > 0) sides.push('top')
    const position = sides[Math.floor(random() * sides.length)]
    if (!position) continue

    const other =
      position === 'right' ? { row, col: col + 1 } : { row: row - 1, col }
    const same =
      solution[row]?.[col]?.piece === solution[other.row]?.[other.col]?.piece
    dependencyMap[cellKey(row, col)] = { position, sign: same ? '=' : 'x' }
  }
  return dependencyMap
}

// Keeps the solution's piece (locked) at each clue position and empties every
// other cell.
const revealClues = (solution: Cell[][], clues: Position[]): Cell[][] => {
  const keys = new Set(clues.map(({ row, col }) => cellKey(row, col)))
  return solution.map((rowItems, row) =>
    rowItems.map((cell, col): Cell =>
      keys.has(cellKey(row, col))
        ? { ...cell, status: 'locked' }
        : { ...cell, piece: 'None' },
    ),
  )
}

// Reveals clues until the answer is unique, then drops every clue that turns
// out not to be needed (never going below MIN_CLUE_COUNT), so puzzles are
// neither under-determined nor padded with giveaways.
const chooseClues = (
  solution: Cell[][],
  dependencyMap: DependencyMap,
  order: Position[],
): Position[] => {
  const isUnique = (clues: Position[]) =>
    countSolutions(revealClues(solution, clues), dependencyMap, 2) === 1

  // Revealing every cell always ends the loop, because a full valid board has
  // exactly one completion.
  let size = MIN_CLUE_COUNT
  while (!isUnique(order.slice(0, size))) size++

  let clues = order.slice(0, size)
  for (const clue of order.slice(0, size)) {
    if (clues.length <= MIN_CLUE_COUNT) break
    const without = clues.filter((other) => other !== clue)
    if (isUnique(without)) clues = without
  }
  return clues
}

// Returns a fresh puzzle with exactly one solution: a random valid board with
// random `=` / `x` signs and just enough revealed pieces to make the answer
// unique. Pass a seeded `random` for a repeatable puzzle (useful in tests).
export const createPuzzle = (random: Random = Math.random): Puzzle => {
  const solution = fillBoard(emptyBoard(), 0, random)
  if (!solution) throw new Error('Could not generate a puzzle')

  const dependencyMap = pickConstraints(solution, random)
  const clues = chooseClues(
    solution,
    dependencyMap,
    shuffle(allPositions(), random),
  )

  return {
    initialState: {
      cells: revealClues(solution, clues),
      gameOver: false,
      timeInSeconds: 0,
    },
    dependencyMap,
  }
}
