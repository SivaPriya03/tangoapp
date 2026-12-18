import type { Cell, Dependency, Piece } from './types'

const PIECE_NAMES: Record<Piece, string> = {
  Moon: 'Moon',
  Sun: 'Sun',
  None: 'Empty',
}

const SIDE_NAMES: Record<Dependency['position'], string> = {
  left: 'to the left',
  right: 'to the right',
  top: 'above',
  bottom: 'below',
}

const describePosition = (row: number, col: number): string =>
  `Row ${row + 1}, column ${col + 1}`

// Spoken after a move: "Row 2, column 3: Sun."
export const describeMove = (row: number, col: number, piece: Piece): string =>
  `${describePosition(row, col)}: ${PIECE_NAMES[piece]}.`

// Accessible name for a board cell, e.g.
// "Row 2, column 3: Sun, fixed, must match the cell to the right".
// The visible `=` / `x` badge and the emoji are hidden from assistive tech, so
// everything they show has to be in this label.
export const describeCell = (
  row: number,
  col: number,
  cell: Cell,
  dependent?: Dependency,
): string => {
  const parts = [`${describePosition(row, col)}: ${PIECE_NAMES[cell.piece]}`]
  if (cell.status === 'locked') parts.push('fixed')
  if (cell.status === 'error') parts.push('breaks a rule')
  if (dependent) {
    const rule = dependent.sign === '=' ? 'match' : 'differ from'
    parts.push(`must ${rule} the cell ${SIDE_NAMES[dependent.position]}`)
  }
  return parts.join(', ')
}
