import { getCellValue } from './cell'
import { BOARD_SIZE, type DependencyMap } from './constants'
import type { Cell, Dependency, Piece } from './types'

const PIECE_ORDER: Piece[] = ['None', 'Sun', 'Moon']
export const getNextCell = (piece: Piece) => {
  const i = PIECE_ORDER.indexOf(piece)
  return i === PIECE_ORDER.length - 1 ? PIECE_ORDER[0] : PIECE_ORDER[i + 1]
}

type Indices = Array<{
  row: number
  col: number
}>

type MoveResult =
  | {
      type: 'ERROR'
      metadata: {
        cellIndices: Indices
      }
    }
  | {
      type: 'GAME_OVER'
    }
  | {
      type: 'CONTINUE' // Move is correct as per rules but doesn't necessary mean the coin is placed in correct position
    }

type Direction = 'row' | 'col'

// Walks every row (or every column) in windows of 3 and returns the first
// window holding the same non-empty piece three times, otherwise null.
// `line` is the fixed index (which row/col); `pos` slides along it.
const findAdjacentTriple = (
  cells: Cell[][],
  direction: Direction,
): Indices | null => {
  for (let line = 0; line < BOARD_SIZE; line++) {
    for (let pos = 0; pos < BOARD_SIZE - 2; pos++) {
      const window: Indices = [0, 1, 2].map((step) => ({
        row: direction === 'row' ? line : pos + step,
        col: direction === 'row' ? pos + step : line,
      }))
      const [a, b, c] = window.map(
        ({ row, col }) => getCellValue(cells, row, col).piece,
      )
      if (a !== 'None' && a === b && b === c) {
        return window
      }
    }
  }
  return null
}

// Visits every cell of each row (or column) once and returns the cells of the
// first line that holds more than half the board of one piece, otherwise null.
const findOverloadedPiece = (
  cells: Cell[][],
  direction: Direction,
): Indices | null => {
  const limit = BOARD_SIZE / 2
  for (let line = 0; line < BOARD_SIZE; line++) {
    const moons: Indices = []
    const suns: Indices = []
    for (let pos = 0; pos < BOARD_SIZE; pos++) {
      const row = direction === 'row' ? line : pos
      const col = direction === 'row' ? pos : line
      const { piece } = getCellValue(cells, row, col)
      if (piece === 'Moon') moons.push({ row, col })
      if (piece === 'Sun') suns.push({ row, col })
    }
    if (moons.length > limit) return moons
    if (suns.length > limit) return suns
  }
  return null
}

export const checkMove: (
  cells: Cell[][],
  dependencyMap: DependencyMap,
) => MoveResult = (cells, dependencyMap) => {
  const triple =
    findAdjacentTriple(cells, 'row') ??
    findAdjacentTriple(cells, 'col') ??
    findOverloadedPiece(cells, 'row') ??
    findOverloadedPiece(cells, 'col')
  if (triple) {
    return {
      type: 'ERROR',
      metadata: {
        cellIndices: triple,
      },
    }
  }

  const dependencyKeys = Object.keys(dependencyMap)

  for (let i = 0; i < dependencyKeys.length; i++) {
    const dependencyKey = dependencyKeys[i]
    const [row, col] = dependencyKey.split('').map(Number)

    const dependency = dependencyMap[dependencyKey]
    if (!dependency) throw new Error('Invalid dependency map')
    // Check Top and right alone
    const checkCellsSign = (
      cell1: Cell,
      cell2: Cell,
      position: Dependency['sign'],
    ) =>
      cell1.piece === 'None' ||
      cell2.piece === 'None' ||
      (position === '='
        ? cell1.piece === cell2.piece
        : cell1.piece !== cell2.piece)

    const comparisonCell = {
      row: dependency.position === 'top' ? row - 1 : row,
      col: dependency.position === 'right' ? col + 1 : col,
    }
    const isRuleFollowed = checkCellsSign(
      getCellValue(cells, row, col),
      getCellValue(cells, comparisonCell.row, comparisonCell.col),
      dependency.sign,
    )
    if (!isRuleFollowed) {
      return {
        type: 'ERROR',
        metadata: {
          cellIndices: [
            {
              row,
              col,
            },
            comparisonCell,
          ],
        },
      }
    }
  }

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (getCellValue(cells, row, col).piece === 'None') {
        return {
          type: 'CONTINUE',
        }
      }
    }
  }
  return {
    type: 'GAME_OVER',
  }
}

// Winning logic
//     On change
//         1. No adjacent same pieces thrice on rows
//         2. No adjacent same pieces thrice on cols
//         3. Check for sign match (dependencies)
//         4. Given a sign, No of signs in the row/col should not exceed more than 3
//         5. If No None exists, then declare win and freeze the game
//         6. If Yes exists continue
