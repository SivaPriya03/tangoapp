import type { AppState, Cell, Dependency, Piece } from "./types";

export const BOARD_SIZE = 6;
export type DependencyMap = {
    [key: string]: Dependency
}

// Key is `${row}${col}`. Only Top and Right are stored: a sign drawn on the
// wall between two cells belongs to the cell on the left (right wall) or
// the lower cell (top wall).
export const dependencyMap: DependencyMap = {
    "13": { position: 'right', sign: '=' },
    "14": { position: 'right', sign: 'x' },
    "24": { position: 'right', sign: '=' },
    "30": { position: 'right', sign: '=' },
    "40": { position: 'right', sign: '=' },
    "41": { position: 'right', sign: 'x' },
}

const M: Piece = 'Moon';
const S: Piece = 'Sun';
const N: Piece = 'None';

const pieces: Piece[][] = [
    [N, N, M, M, S, S],
    [N, N, N, N, N, N],
    [N, N, N, N, N, N],
    [N, N, N, N, N, N],
    [N, N, N, N, N, N],
    [S, M, M, S, N, N],
]

const initCells: Cell[][] = pieces.map(row =>
    row.map((piece): Cell => ({
        piece,
        // Pre-filled pieces are fixed; empty cells are playable.
        status: piece === 'None' ? 'default' : 'locked',
    }))
)

export const initialAppState: AppState = {
    cells: initCells,
    gameOver: false,
    timeInSeconds: 0,
}
