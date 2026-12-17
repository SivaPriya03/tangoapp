import type { Cell } from './types'

function assertDefined<T>(
  value: T | undefined,
  msg: string,
): asserts value is T {
  if (value === undefined) throw new Error(msg)
}

export const getCellValue = (
  cells: Cell[][],
  row: number,
  col: number,
): Cell => {
  const cell = cells[row]?.[col] // Cell | undefined
  assertDefined(cell, 'Invalid Grid state: row ' + row + 'col: ' + col)
  return cell // narrowed to Cell
}
