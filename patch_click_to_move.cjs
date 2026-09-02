const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Replace board init
html = html.replace(/boardObj = Chessboard\('chessboard', \{[\s\S]*?\}\);/,
`boardObj = Chessboard('chessboard', {
      pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png',
      position: 'start',
      draggable: false
    });
    
    // Setup click-to-move
    let selectedSquare = null;
    $('#chessboard').on('click', '.square-55d63', function() {
      const square = $(this).attr('data-square');
      
      // If no square is selected yet
      if (!selectedSquare) {
        // Only select if there is a piece
        const piece = boardObj.position()[square];
        if (piece) {
          selectedSquare = square;
          // Add highlight
          $(this).css('box-shadow', 'inset 0 0 0 4px rgba(242, 85, 90, 0.8)');
        }
      } else {
        // A square was already selected.
        // Remove all highlights
        $('#chessboard .square-55d63').css('box-shadow', '');
        
        const source = selectedSquare;
        const target = square;
        selectedSquare = null;
        
        if (source === target) return; // clicked same square
        
        // Attempt move using handleBoardDrop logic equivalent
        handleBoardMove(source, target);
      }
    });`);

html = html.replace(/function handleBoardDrop\(source, target\) \{[\s\S]*?^\}/m,
`function handleBoardMove(source, target) {
  let ply = currentEditingPly;
  let moveIdx = Math.floor(ply / 2);
  let color = (ply % 2 === 0) ? 'w' : 'b';
  
  let tc = new Chess();
  for(let i=0; i<moveIdx; i++) {
    if(currentMoves[i].w) tc.move(currentMoves[i].w.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K'));
    if(currentMoves[i].b) tc.move(currentMoves[i].b.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K'));
  }
  if(color === 'b' && currentMoves[moveIdx] && currentMoves[moveIdx].w) {
    tc.move(currentMoves[moveIdx].w.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K'));
  }
  
  // To handle promotion, just append 'q' (always promote to Queen for simplicity in this demo)
  let moveObj = { from: source, to: target };
  let piece = tc.get(source);
  if (piece && piece.type === 'p' && (target.charAt(1) === '8' || target.charAt(1) === '1')) {
    moveObj.promotion = 'q';
  }
  
  let result = tc.move(moveObj);
  if (result) {
    let trM = result.san.replace('N','A').replace('B','F').replace('R','K').replace('Q','V').replace('K','Ş');
    if (!currentMoves[moveIdx]) {
      currentMoves[moveIdx] = { n: moveIdx+1, w: '', b: '' };
    }
    currentMoves[moveIdx][color] = trM;
    saveState();
    renderTable();
    boardPly = ply + 1;
    updateBoard(boardPly);
  } else {
    // maybe it was clicking on another piece of the same color
    const p = boardObj.position()[target];
    if (p && tc.turn() === p.charAt(0)) {
       // re-select
       setTimeout(() => {
         $('#chessboard .square-' + target).click();
       }, 50);
    }
  }
}
function handleBoardDrop() {} // Kept to prevent reference errors if any`);

fs.writeFileSync('index.html', html);
