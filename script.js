const cells = [...document.querySelectorAll(".cell")];
const statusText = document.getElementById("status");
const humanScoreEl = document.getElementById("humanScore");
const aiScoreEl = document.getElementById("aiScore");
const roundEl = document.getElementById("round");
const tipEl = document.getElementById("tip");
const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let board = Array(9).fill("");
let humanScore = 0, aiScore = 0, round = 1, gameOver = false, soundOn = false;
let audioContext;

function winner(b) {
  for (const line of wins) {
    const [a,c,d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return {player:b[a], line};
  }
  return b.every(Boolean) ? {player:"draw", line:[]} : null;
}
function render() {
  cells.forEach((cell,i) => {
    cell.textContent = board[i];
    cell.classList.toggle("ai-mark", board[i] === "O");
    cell.disabled = Boolean(board[i]) || gameOver;
    cell.classList.remove("win");
  });
}
function playTone(freq=440) {
  if (!soundOn) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
    oscillator.frequency.value = freq; oscillator.type = "sine";
    gain.gain.setValueAtTime(.07,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.13);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(); oscillator.stop(audioContext.currentTime+.13);
  } catch(e) {}
}
function finish(result) {
  gameOver = true;
  if (result.player === "X") {
    humanScore++; statusText.textContent = "You win! Brilliant move."; tipEl.textContent = "NICE WORK: You found a way past the AI this round.";
    playTone(660);
  } else if (result.player === "O") {
    aiScore++; statusText.textContent = "The AI wins this round."; tipEl.textContent = "LEARN FROM IT: Watch how the AI takes a winning line or blocks a threat.";
    playTone(260);
  } else {
    statusText.textContent = "It's a draw. Well played!"; tipEl.textContent = "A DRAW! Try to create two winning threats at once.";
    playTone(500);
  }
  result.line.forEach(i => cells[i].classList.add("win"));
  humanScoreEl.textContent = humanScore; aiScoreEl.textContent = aiScore;
  cells.forEach(cell => cell.disabled = true);
}
function emptySquares(b) { return b.map((v,i)=>v===""?i:-1).filter(i=>i>=0); }

// Minimax searches all possible outcomes, so the AI plays optimally.
function minimax(b, isMaximizing, depth=0) {
  const result = winner(b);
  if (result) return result.player === "O" ? 10-depth : result.player === "X" ? depth-10 : 0;
  if (isMaximizing) {
    let best = -Infinity;
    for (const i of emptySquares(b)) { b[i]="O"; best=Math.max(best,minimax(b,false,depth+1)); b[i]=""; }
    return best;
  } else {
    let best = Infinity;
    for (const i of emptySquares(b)) { b[i]="X"; best=Math.min(best,minimax(b,true,depth+1)); b[i]=""; }
    return best;
  }
}
function aiMove() {
  if (gameOver) return;
  let bestScore = -Infinity, bestMoves = [];
  for (const i of emptySquares(board)) {
    board[i] = "O";
    const score = minimax(board,false);
    board[i] = "";
    if (score > bestScore) { bestScore=score; bestMoves=[i]; }
    else if (score === bestScore) bestMoves.push(i);
  }
  const move = bestMoves[Math.floor(Math.random()*bestMoves.length)];
  if (move === undefined) return;
  board[move] = "O"; render(); playTone(350);
  const result = winner(board);
  if (result) finish(result);
  else statusText.textContent = "Your turn — choose a square";
}
function humanMove(index) {
  if (gameOver || board[index]) return;
  board[index] = "X"; render(); playTone(520);
  const result = winner(board);
  if (result) { finish(result); return; }
  statusText.textContent = "AI is thinking...";
  cells.forEach(cell=>cell.disabled=true);
  window.setTimeout(aiMove,450);
}
cells.forEach(cell => cell.addEventListener("click",()=>humanMove(Number(cell.dataset.index))));
function resetRound() {
  board=Array(9).fill(""); gameOver=false; render();
  statusText.textContent="Your turn — choose a square";
  roundEl.textContent=String(round).padStart(2,"0");
}
document.getElementById("resetRound").addEventListener("click",resetRound);
document.getElementById("newGame").addEventListener("click",()=>{
  humanScore=0;aiScore=0;round=1;humanScoreEl.textContent="0";aiScoreEl.textContent="0";resetRound();
  tipEl.textContent="TIP: The AI looks for winning moves and blocks yours. Try to create a fork!";
});
document.getElementById("soundToggle").addEventListener("click",event=>{
  soundOn=!soundOn;event.currentTarget.textContent=`♫ Sound: ${soundOn?"On":"Off"}`;playTone(550);
});
const originalReset = resetRound;
document.getElementById("resetRound").addEventListener("click",()=>{round++;roundEl.textContent=String(round).padStart(2,"0");});
render();
