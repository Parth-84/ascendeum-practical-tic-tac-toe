const cells = Array.from(document.querySelectorAll(".cell"));
const statusText = document.getElementById("status");
const chooseXButton = document.getElementById("choose-x");
const chooseOButton = document.getElementById("choose-o");
const difficultyEasyButton = document.getElementById("difficulty-easy");
const difficultyMediumButton = document.getElementById("difficulty-medium");
const difficultyHardButton = document.getElementById("difficulty-hard");
const restartRoundButton = document.getElementById("restart-round");
const resetScoreButton = document.getElementById("reset-score");

const playerScoreElement = document.getElementById("player-score");
const computerScoreElement = document.getElementById("computer-score");
const drawScoreElement = document.getElementById("draw-score");

const WIN_PATTERNS = [
	[0, 1, 2],
	[3, 4, 5],
	[6, 7, 8],
	[0, 3, 6],
	[1, 4, 7],
	[2, 5, 8],
	[0, 4, 8],
	[2, 4, 6],
];

let board = Array(9).fill("");
let playerSymbol = null;
let computerSymbol = null;
let currentTurn = null;
let gameOver = false;
let computerDifficulty = "hard";
let computerMoveTimeoutId = null;

const score = {
	playerWins: 0,
	computerWins: 0,
	draws: 0,
};

function updateScoreUI() {
	playerScoreElement.textContent = String(score.playerWins);
	computerScoreElement.textContent = String(score.computerWins);
	drawScoreElement.textContent = String(score.draws);
}

function renderBoard() {
	cells.forEach((cell, index) => {
		const value = board[index];
		cell.textContent = value;
		cell.classList.remove("x", "o");

		if (value === "X") {
			cell.classList.add("x");
		} else if (value === "O") {
			cell.classList.add("o");
		}
	});
}

function setActiveChoiceButton() {
	chooseXButton.classList.toggle("active", playerSymbol === "X");
	chooseOButton.classList.toggle("active", playerSymbol === "O");
}

function setActiveDifficultyButton() {
	difficultyEasyButton.classList.toggle("active", computerDifficulty === "easy");
	difficultyMediumButton.classList.toggle("active", computerDifficulty === "medium");
	difficultyHardButton.classList.toggle("active", computerDifficulty === "hard");
}

function clearWinningHighlight() {
	cells.forEach((cell) => cell.classList.remove("winning-cell"));
}

function getWinningPattern(currentBoard) {
	for (const pattern of WIN_PATTERNS) {
		const [a, b, c] = pattern;
		if (
			currentBoard[a] &&
			currentBoard[a] === currentBoard[b] &&
			currentBoard[a] === currentBoard[c]
		) {
			return { symbol: currentBoard[a], pattern };
		}
	}
	return null;
}

function isBoardFull(currentBoard) {
	return currentBoard.every((cell) => cell !== "");
}

function updateTurnStatus() {
	if (!playerSymbol || !computerSymbol) {
		statusText.textContent = "Choose your symbol to start.";
		return;
	}

	if (gameOver) {
		return;
	}

	const difficultyLabel =
		computerDifficulty.charAt(0).toUpperCase() + computerDifficulty.slice(1);

	statusText.textContent =
		currentTurn === playerSymbol
			? `Your turn. (Difficulty: ${difficultyLabel})`
			: `Computer is thinking... (Difficulty: ${difficultyLabel})`;
}

function endGame(message, winningPattern = null) {
	gameOver = true;
	statusText.textContent = message;

	if (winningPattern) {
		winningPattern.forEach((index) => {
			cells[index].classList.add("winning-cell");
		});
	}
}

function evaluateRound() {
	const result = getWinningPattern(board);

	if (result) {
		if (result.symbol === playerSymbol) {
			score.playerWins += 1;
			updateScoreUI();
			endGame("You win!", result.pattern);
		} else {
			score.computerWins += 1;
			updateScoreUI();
			endGame("Computer wins!", result.pattern);
		}
		return true;
	}

	if (isBoardFull(board)) {
		score.draws += 1;
		updateScoreUI();
		endGame("Draw game.");
		return true;
	}

	return false;
}

function minimax(simulatedBoard, maximizingTurn) {
	const winner = getWinningPattern(simulatedBoard);

	if (winner) {
		if (winner.symbol === computerSymbol) {
			return 10;
		}
		if (winner.symbol === playerSymbol) {
			return -10;
		}
	}

	if (isBoardFull(simulatedBoard)) {
		return 0;
	}

	if (maximizingTurn) {
		let bestValue = -Infinity;
		for (let i = 0; i < simulatedBoard.length; i += 1) {
			if (simulatedBoard[i] === "") {
				simulatedBoard[i] = computerSymbol;
				const value = minimax(simulatedBoard, false);
				simulatedBoard[i] = "";
				bestValue = Math.max(bestValue, value);
			}
		}
		return bestValue;
	}

	let bestValue = Infinity;
	for (let i = 0; i < simulatedBoard.length; i += 1) {
		if (simulatedBoard[i] === "") {
			simulatedBoard[i] = playerSymbol;
			const value = minimax(simulatedBoard, true);
			simulatedBoard[i] = "";
			bestValue = Math.min(bestValue, value);
		}
	}
	return bestValue;
}

function getBestMove() {
	let bestValue = -Infinity;
	let bestMove = -1;

	for (let i = 0; i < board.length; i += 1) {
		if (board[i] === "") {
			board[i] = computerSymbol;
			const moveValue = minimax(board, false);
			board[i] = "";

			if (moveValue > bestValue) {
				bestValue = moveValue;
				bestMove = i;
			}
		}
	}

	return bestMove;
}

function getRandomMove() {
	const availableMoves = board
		.map((value, index) => (value === "" ? index : -1))
		.filter((index) => index !== -1);

	if (availableMoves.length === 0) {
		return -1;
	}

	const randomIndex = Math.floor(Math.random() * availableMoves.length);
	return availableMoves[randomIndex];
}

function getImmediateWinningMove(symbol) {
	for (let i = 0; i < board.length; i += 1) {
		if (board[i] === "") {
			board[i] = symbol;
			const winner = getWinningPattern(board);
			board[i] = "";
			if (winner && winner.symbol === symbol) {
				return i;
			}
		}
	}

	return -1;
}

function getMediumMove() {
	const winningMove = getImmediateWinningMove(computerSymbol);
	if (winningMove !== -1) {
		return winningMove;
	}

	const blockingMove = getImmediateWinningMove(playerSymbol);
	if (blockingMove !== -1) {
		return blockingMove;
	}

	// Medium usually picks optimally but occasionally makes a non-optimal move.
	const chooseSmartMove = Math.random() < 0.7;
	if (chooseSmartMove) {
		return getBestMove();
	}

	return getRandomMove();
}

function chooseComputerMoveByDifficulty() {
	if (computerDifficulty === "easy") {
		return getRandomMove();
	}

	if (computerDifficulty === "medium") {
		return getMediumMove();
	}

	return getBestMove();
}

function scheduleComputerMove(delayMs) {
	if (computerMoveTimeoutId !== null) {
		clearTimeout(computerMoveTimeoutId);
	}

	computerMoveTimeoutId = window.setTimeout(() => {
		computerMoveTimeoutId = null;
		computerMove();
	}, delayMs);
}

function computerMove() {
	if (gameOver || currentTurn !== computerSymbol) {
		return;
	}

	const chosenMove = chooseComputerMoveByDifficulty();
	if (chosenMove === -1) {
		return;
	}

	board[chosenMove] = computerSymbol;
	renderBoard();

	const finished = evaluateRound();
	if (!finished) {
		currentTurn = playerSymbol;
		updateTurnStatus();
	}
}

function startRound() {
	if (computerMoveTimeoutId !== null) {
		clearTimeout(computerMoveTimeoutId);
		computerMoveTimeoutId = null;
	}

	board = Array(9).fill("");
	gameOver = false;
	clearWinningHighlight();
	renderBoard();

	if (!playerSymbol || !computerSymbol) {
		currentTurn = null;
		updateTurnStatus();
		return;
	}

	currentTurn = playerSymbol === "X" ? playerSymbol : computerSymbol;
	updateTurnStatus();

	if (currentTurn === computerSymbol) {
		// Delay creates a natural turn flow and makes AI move visible.
		scheduleComputerMove(350);
	}
}

function selectSymbol(symbol) {
	playerSymbol = symbol;
	computerSymbol = symbol === "X" ? "O" : "X";
	setActiveChoiceButton();
	startRound();
}

function handleCellClick(event) {
	const cellIndex = Number(event.currentTarget.dataset.index);

	if (!playerSymbol || gameOver || currentTurn !== playerSymbol) {
		return;
	}

	if (board[cellIndex] !== "") {
		return;
	}

	board[cellIndex] = playerSymbol;
	renderBoard();

	const finished = evaluateRound();
	if (!finished) {
		currentTurn = computerSymbol;
		updateTurnStatus();
		scheduleComputerMove(300);
	}
}

function selectDifficulty(level) {
	computerDifficulty = level;
	setActiveDifficultyButton();
	updateTurnStatus();
}

function resetScore() {
	score.playerWins = 0;
	score.computerWins = 0;
	score.draws = 0;
	updateScoreUI();
}

chooseXButton.addEventListener("click", () => selectSymbol("X"));
chooseOButton.addEventListener("click", () => selectSymbol("O"));
difficultyEasyButton.addEventListener("click", () => selectDifficulty("easy"));
difficultyMediumButton.addEventListener("click", () => selectDifficulty("medium"));
difficultyHardButton.addEventListener("click", () => selectDifficulty("hard"));
restartRoundButton.addEventListener("click", startRound);
resetScoreButton.addEventListener("click", resetScore);
cells.forEach((cell) => cell.addEventListener("click", handleCellClick));

setActiveDifficultyButton();
updateScoreUI();
renderBoard();
updateTurnStatus();

