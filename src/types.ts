

export type Piece = 'Moon' | 'Sun' | 'None';

export type Status = 'error' | 'default' | 'highlight' | 'freeze' | 'locked';

export interface Cell {
    piece: Piece;
    status: Status;
}

export interface Dependency {
    position: 'left' | 'right' | 'top' | 'bottom';
    sign: '=' | 'x';
}
export type AppState = {
  cells: Array<Array<Cell>>,
  gameOver: boolean,
  timeInSeconds: number
}

// 6*6
// Row, col 
// {
//     piece: 'Moon' | 'Sun' | 'None'.
//     status: 'error'| 'default' |'highlight' | 'freeze', 
// }

// const dependencies: Dependency[]: [{
//         position: 'left' | 'right' | 'top' | 'bottom',
//         sign: '=' | '+'
//     }]

// const gameOver = false;

// const timeInSeconds = 0 

// Rendering logic 
// row, col 
// parent : display relative
// square 
// with sign 
//      Deal with left and top 



// Action logic 
// changes state on given array
//     action: 
//         PLACE_COIN 
//             element.place  
//         CHANGE_STATUS
//             element.status 
        



// Winning logic 
//     On change 
//         1. No adjacent same pieces thrice on rows
//         2. No adjacent same pieces thrice on cols
//         3. Check for sign match (dependencies)
//         4. Given a sign, No of signs in the row/col should not exceed more than 3 
//         5. If No None exists, then declare win and freeze the game 
//         6. If Yes exists continue 

