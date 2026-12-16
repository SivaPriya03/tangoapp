import type { DependencyMap } from "./constants";
import type { Cell, Piece } from "./types"

const PIECE_ORDER: Piece[] = ['None', 'Sun', 'Moon']
export const getNextCell = (piece: Piece) => {
    const i =  PIECE_ORDER.findIndex(piece);
    return i === PIECE_ORDER.length - 1 ? PIECE_ORDER[0] : PIECE_ORDER[i+1]
}

type MoveResult = {
    type: 'ERROR',
    metadata: {
        cellIndices: Array<{
            row: number;
            col: number
        }>
    }
} | {
    type: 'GAME_OVER'
} | {
    type: 'SUCCESS' // Move is correct as per rules but doesn't necessary mean the coin is placed in correct position
}
export const checkMove: (cells: Cell[][], dependencyMap: DependencyMap) => 
    MoveResult = () => {
    // Returns Error with indices 
    // Returns 
}

// Winning logic 
//     On change 
//         1. No adjacent same pieces thrice on rows
//         2. No adjacent same pieces thrice on cols
//         3. Check for sign match (dependencies)
//         4. Given a sign, No of signs in the row/col should not exceed more than 3 
//         5. If No None exists, then declare win and freeze the game 
//         6. If Yes exists continue 

