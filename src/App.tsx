import { useCallback, useEffect, useReducer, useRef } from 'react'
import styles from './App.module.css'
import type { Piece, Status, AppState, Cell, Dependency } from './types'
import { dependencyMap, initialAppState, type DependencyMap } from './constants'
import classNames from 'classnames'
import { getCellValue } from './cell'
import { checkMove, getNextCell } from './utils'
import { useDebounce } from './hooks/useDebounce'
import { useDebounceCallback } from './hooks/useDebounceCallback'

type Action =
  | {
      type: 'CHANGE_CELL'
      payload: {
        row: number
        col: number
        piece: Piece
      }
    }
  | {
      type: 'RESET_GAME'
    }
  | {
      type: 'TICK'
    }
  | {
      type: 'UPDATE_CELLS_STATUS'
      payload: {
        indices: Array<{
          row: number
          col: number
        }>
        status: Status
      }
    }
  | {
      type: 'RESET_CELLS_ERROR'
    }
  | {
      type: 'GAME_OVER'
    }

function modifyCell(
  cells: Cell[][],
  row: number,
  col: number,
  setCell: (cell: Cell) => Cell,
): Cell[][] {
  const targetRow = cells[row]
  if (!targetRow) return cells
  return [
    ...cells.slice(0, row),
    targetRow.map((cell, j) => (col === j ? setCell(cell) : cell)),
    ...cells.slice(row + 1),
  ]
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'CHANGE_CELL': {
      const { row, col, piece } = action.payload
      const { cells } = state
      getCellValue(cells, row, col)
      return {
        ...state,
        cells: modifyCell(cells, row, col, (cell) => ({
          ...cell,
          piece,
        })),
      }
    }
    case 'RESET_GAME': {
      return {
        ...initialAppState,
        timeInSeconds: state.timeInSeconds,
      }
    }
    case 'GAME_OVER': {
      return {
        ...state,
        gameOver: true,
      }
    }
    case 'TICK':
      return {
        ...state,
        timeInSeconds: state.timeInSeconds + 1,
      }
    case 'UPDATE_CELLS_STATUS': {
      const { status, indices } = action.payload
      let newCells = state.cells
      indices.forEach(({ row, col }) => {
        newCells = modifyCell(newCells, row, col, (cell) => ({
          ...cell,
          status,
        }))
      })
      return {
        ...state,
        cells: newCells,
      }
    }

    case 'RESET_CELLS_ERROR': {
      return {
        ...state,
        cells: state.cells.map((rowItems) =>
          rowItems.map((cell) => ({
            ...cell,
            status: cell.status === 'error' ? 'default' : cell.status,
          })),
        ),
      }
    }
    default: {
      return state
    }
  }
}

const Moon = () => <div className={styles.moon}>🌙 </div>
const Sun = () => <div className={styles.sun}>☀️ </div>

function Grid({
  cells,
  gameOver,
  adjacentCellMeta,
  onClickCell,
}: {
  cells: Cell[][]
  gameOver: boolean
  adjacentCellMeta: DependencyMap
  onClickCell: (row: number, col: number) => void
}) {
  return (
    <div className={styles.gridParent}>
      {cells.map((rowItems, row) => {
        return (
          <div className={styles.row} key={row}>
            {rowItems.map((cell, col) => {
              const dependent: Dependency = adjacentCellMeta[`${row}${col}`]
              return (
                <div
                  className={classNames(styles.cell, {
                    [styles.lockedCell]: cell.status === 'locked',
                    [styles.errorCell]: cell.status === 'error',
                  })}
                  key={col}
                  onClick={() => {
                    onClickCell(row, col)
                  }}
                >
                  <div className={styles.symbol}>
                    {(() => {
                      switch (cell.piece) {
                        case 'Moon':
                          return <Moon />
                        case 'Sun':
                          return <Sun />
                      }
                      return <div className={styles.default} />
                    })()}
                    {dependent && (
                      <div
                        className={classNames(styles.constraint, {
                          [styles.constraintRight]:
                            dependent.position === 'right',
                          [styles.constraintTop]: dependent.position === 'top',
                        })}
                      >
                        <div>
                          <span>{dependent.sign === '=' ? '=' : 'x'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function Timer({ timeInSeconds }: { timeInSeconds: number }) {
  const minutes = Math.floor(timeInSeconds / 60)
  const seconds = timeInSeconds % 60

  const displayTime = (time: number) => (time < 10 ? `0${time}` : `${time}`)
  return (
    <div className={styles.timer}>
      <div className={styles.timerText}>
        <span>{`${displayTime(minutes)} : ${displayTime(seconds)}`}</span>
      </div>
    </div>
  )
}

function TangoApp() {
  const [state, dispatch] = useReducer(reducer, initialAppState)
  const timerRef = useRef<null | ReturnType<typeof setInterval>>(null)

  useEffect(() => {
    timerRef.current = setInterval(() => {
      // dispatch({
      //   type: 'TICK'
      // })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const { cells, gameOver } = state

  const checkNewCoin = useCallback(() => {
    const result = checkMove(cells, dependencyMap)
    dispatch({
      type: 'RESET_CELLS_ERROR',
    })

    if (result.type === 'ERROR') {
      dispatch({
        type: 'UPDATE_CELLS_STATUS',
        payload: {
          indices: result.metadata.cellIndices,
          status: 'error',
        },
      })
    }
    if (result.type === 'GAME_OVER') {
      dispatch({
        type: 'GAME_OVER',
      })
    }
  }, [cells])

  const debouncedCheckWin = useDebounceCallback(checkNewCoin, 1000)

  useEffect(() => {}, [cells])
  return (
    <div className={styles.app}>
      <div className={styles.timerParent}>
        <Timer timeInSeconds={state.timeInSeconds} />
      </div>
      <div className={styles.container}>
        <Grid
          cells={cells}
          gameOver={gameOver}
          adjacentCellMeta={dependencyMap}
          onClickCell={(row, col) => {
            if (gameOver) return
            const cell = getCellValue(cells, row, col)
            dispatch({
              type: 'CHANGE_CELL',
              payload: {
                row,
                col,
                piece: getNextCell(cell.piece),
              },
            })
            debouncedCheckWin()
          }}
        />
      </div>
    </div>
  )
}

export default TangoApp
