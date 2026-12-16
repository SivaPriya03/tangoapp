import type { DependencyMap } from './constants'
import type { Cell, Piece } from './types'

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
      type: 'SUCCESS' // Move is correct as per rules but doesn't necessary mean the coin is placed in correct position
    }
export const checkMove: (
  cells: Cell[][],
  dependencyMap: DependencyMap,
) => MoveResult = (cells, dependencyMap) => {
  const errorIndices: Indices = []
  cells.forEach((rowItems, row) => {
    if (rowItems.length === 0) throw new Error('Unhandled exception')
    for (let col = 0; col < rowItems.length - 2; row++) {
      // Assuming 6*6 always

      if (
        cells[row][col] === cells[row][col + 1] &&
        cells[row][col] === cells[row][col + 2]
      ) {
        return {
          type: 'ERROR',
          metadata: {
            errorIndices: [
              {
                row,
                col,
              },
              {
                row,
                col: col + 1,
              },
              {
                row,
                col: col + 2,
              },
            ],
          },
        }
      }
    }
  })
  // Can combine 2 loops but didn't do for reducing ambiguity
  cells.forEach((colItems, col) => {
    if (colItems.length === 0) throw new Error('Unhandled exception')
    for (let row = 0; row < colItems.length - 2; row++) {
      // Assuming 6*6 always

      if (
        cells[row][col] === cells[row][col + 1] &&
        cells[row][col] === cells[row][col + 2]
      ) {
        return {
          type: 'ERROR',
          metadata: {
            errorIndices: [
              {
                row,
                col,
              },
              {
                row,
                col: col + 1,
              },
              {
                row,
                col: col + 2,
              },
            ],
          },
        }
      }
    }
  })

  Object.keys(dependencyMap).forEach((dependencyKey) => {
    const [row, col] = dependencyKey.split(',').map(Number)
  })
}

// Winning logic
//     On change
//         1. No adjacent same pieces thrice on rows
//         2. No adjacent same pieces thrice on cols
//         3. Check for sign match (dependencies)
//         4. Given a sign, No of signs in the row/col should not exceed more than 3
//         5. If No None exists, then declare win and freeze the game
//         6. If Yes exists continue
