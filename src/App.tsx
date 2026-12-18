import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import styles from './App.module.css'
import type { Piece, Status, AppState, Cell, Dependency } from './types'
import type { DependencyMap } from './constants'
import classNames from 'classnames'
import { getCellValue } from './cell'
import { describeCell, describeMove } from './describeCell'
import { createPuzzle } from './puzzles'
import { checkMove, getNextCell } from './utils'
import { useDebounceCallback } from './hooks/useDebounceCallback'

// Built once per page load, so every reload serves a different puzzle while
// RESET_GAME still restarts the same one.
const { initialState: initialAppState, dependencyMap } = createPuzzle()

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
      return {
        ...state,
        // Locked cells are the puzzle's clues and must never change.
        cells: modifyCell(cells, row, col, (cell) =>
          cell.status === 'locked' ? cell : { ...cell, piece },
        ),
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
        // Keep `locked` so an error pass can't turn a clue into an editable cell.
        newCells = modifyCell(newCells, row, col, (cell) =>
          cell.status === 'locked' ? cell : { ...cell, status },
        )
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

// Decorative: the cell's accessible name (describeCell) already says the piece.
const Moon = () => (
  <span className={styles.moon} aria-hidden="true">
    🌙{' '}
  </span>
)
const Sun = () => (
  <span className={styles.sun} aria-hidden="true">
    ☀️{' '}
  </span>
)

function PieceIcon({ piece }: { piece: Piece }) {
  if (piece === 'Moon') return <Moon />
  if (piece === 'Sun') return <Sun />
  return <span className={styles.default} />
}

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
    <div
      className={classNames(styles.gridParent, { [styles.won]: gameOver })}
      role="group"
      aria-label="Tango board"
    >
      {cells.map((rowItems, row) => {
        return (
          <div className={styles.row} key={row}>
            {rowItems.map((cell, col) => {
              const dependent: Dependency | undefined =
                adjacentCellMeta[`${row}${col}`]
              const isLocked = cell.status === 'locked'
              return (
                <button
                  type="button"
                  className={classNames(styles.cell, {
                    [styles.lockedCell]: isLocked,
                    [styles.errorCell]: cell.status === 'error',
                  })}
                  key={col}
                  aria-label={describeCell(row, col, cell, dependent)}
                  aria-disabled={isLocked || gameOver}
                  onClick={() => {
                    onClickCell(row, col)
                  }}
                >
                  <span className={styles.symbol}>
                    <PieceIcon piece={cell.piece} />
                    {dependent && (
                      // The rule is spoken as part of the cell's label.
                      <span
                        className={classNames(styles.constraint, {
                          [styles.constraintRight]:
                            dependent.position === 'right',
                          [styles.constraintTop]: dependent.position === 'top',
                        })}
                        aria-hidden="true"
                      >
                        {dependent.sign}
                      </span>
                    )}
                  </span>
                </button>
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
    <div className={styles.timer} role="timer" aria-label="Elapsed time">
      <div className={styles.timerText}>
        <span>{`${displayTime(minutes)} : ${displayTime(seconds)}`}</span>
      </div>
    </div>
  )
}

const CONFETTI_COLORS = ['#f4b342', '#4a7bd8', '#d4988d', '#6cbf84', '#b07cd8']
const CONFETTI_COUNT = 30

function WinBanner({ timeInSeconds }: { timeInSeconds: number }) {
  const minutes = Math.floor(timeInSeconds / 60)
  const seconds = timeInSeconds % 60
  return (
    <div className={styles.winOverlay} role="status" aria-live="polite">
      {Array.from({ length: CONFETTI_COUNT }, (_, i) => (
        <span
          key={i}
          className={styles.confetti}
          aria-hidden="true"
          style={
            {
              '--x': `${(i * 37) % 100}%`,
              '--delay': `${(i % 8) * 0.15}s`,
              '--duration': `${2.4 + (i % 5) * 0.3}s`,
              '--color': CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            } as CSSProperties
          }
        />
      ))}
      <div className={styles.winBanner}>
        <div className={styles.winTitle}>🎉 You win!</div>
        <div className={styles.winTime}>
          Solved in {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
        </div>
      </div>
    </div>
  )
}

function TangoApp() {
  const [state, dispatch] = useReducer(reducer, initialAppState)
  const [announcement, setAnnouncement] = useState('')
  const timerRef = useRef<null | ReturnType<typeof setInterval>>(null)

  const { cells, gameOver } = state
  const hasError = cells.some((rowItems) =>
    rowItems.some((cell) => cell.status === 'error'),
  )
  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    console.log({
      gameOver,
    })
    if (gameOver) clearTimer()
    else {
      timerRef.current = setInterval(() => {
        dispatch({
          type: 'TICK',
        })
      }, 1000)
    }
    return clearTimer
  }, [gameOver])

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
    <main className={styles.app}>
      <h1 className={styles.srOnly}>Tango</h1>
      {/* Screen readers don't re-announce a focused button's changed label,
          so each move and any rule break is spoken from this live region. */}
      <p role="status" className={styles.srOnly}>
        {announcement}
        {hasError ? ' Some pieces break the rules.' : ''}
      </p>
      <div className={styles.timerParent}>
        <Timer timeInSeconds={state.timeInSeconds} />
      </div>
      <div className={styles.container}>
        <Grid
          cells={cells}
          gameOver={gameOver}
          adjacentCellMeta={dependencyMap}
          onClickCell={(row, col) => {
            const cell = getCellValue(cells, row, col)
            if (gameOver || cell.status === 'locked') return
            const piece = getNextCell(cell.piece)
            dispatch({
              type: 'CHANGE_CELL',
              payload: { row, col, piece },
            })
            setAnnouncement(describeMove(row, col, piece))
            debouncedCheckWin()
          }}
        />
        {gameOver && <WinBanner timeInSeconds={state.timeInSeconds} />}
      </div>
    </main>
  )
}

export default TangoApp
