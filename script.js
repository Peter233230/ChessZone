
let chess = null;
let gameMode = null;
let selectedSquare = null;
let botThinking = false;
let difficulty = "easy";
let autoRotate = true;

const board = document.getElementById("chessboard");
const title = document.getElementById("gameTitle");
const info = document.getElementById("gameInfo");
const multiplayer = document.getElementById("multiplayer");

const pieces = {
    w: {
        k: "♔", q: "♕", r: "♖",
        b: "♗", n: "♘", p: "♙"
    },
    b: {
        k: "♚", q: "♛", r: "♜",
        b: "♝", n: "♞", p: "♟"
    }
};

// SPIEL STARTEN
function startGame(mode) {
    gameMode = mode;
    chess = null;
    selectedSquare = null;
    botThinking = false;

    board.innerHTML = "";

    if (multiplayer) {
        multiplayer.style.display = "none";
    }

    const rotateButton = document.getElementById("rotateButton");

    if (rotateButton) {
        rotateButton.style.display =
            mode === "friend" ? "inline-block" : "none";
    }

    if (mode === "bot") {
        title.textContent = "🤖 Gegen Computer";

        info.innerHTML = `
            <button onclick="chooseDifficulty('easy')">😊 Anfänger</button>
            <button onclick="chooseDifficulty('medium')">🧠 Fortgeschritten</button>
            <button onclick="chooseDifficulty('hard')">🔥 Profi</button>
        `;
    }

    if (mode === "friend") {
        chess = new Chess();

        title.textContent = "👥 Zwei Spieler – Ein Gerät";

        renderBoard();
        updateStatus();
    }

    updateRotateButton();
}

// SCHWIERIGKEIT AUSWÄHLEN
function chooseDifficulty(level) {
    difficulty = level;

    chess = new Chess();
    gameMode = "bot";
    selectedSquare = null;
    botThinking = false;

    title.textContent = "🤖 Gegen Computer – " + level;

    renderBoard();
    updateStatus();
}

// SCHACHBRETT ZEICHNEN
function renderBoard() {
    if (!chess) return;

    board.innerHTML = "";

    const rotated =
        autoRotate &&
        gameMode === "friend" &&
        chess.turn() === "b";

    const position = chess.board();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {

            const actualRow = rotated ? 7 - row : row;
            const actualCol = rotated ? 7 - col : col;

            const squareName =
                "abcdefgh"[actualCol] + (8 - actualRow);

            const piece = position[actualRow][actualCol];

            const square = document.createElement("div");

            square.className =
                "square " +
                ((actualRow + actualCol) % 2 === 0
                    ? "light"
                    : "dark");

            if (selectedSquare === squareName) {
                square.classList.add("selected");
            }

            if (selectedSquare) {
                const moves = chess.moves({
                    square: selectedSquare,
                    verbose: true
                });

                if (moves.some(move => move.to === squareName)) {
                    square.classList.add("possible");
                }
            }

            if (piece) {
                const pieceElement = document.createElement("span");

                pieceElement.className = "chess-piece";

                pieceElement.textContent =
                    pieces[piece.color][piece.type];

                square.appendChild(pieceElement);
            }

            square.addEventListener("click", () => {
                handleSquareClick(squareName);
            });

            board.appendChild(square);
        }
    }

    updateRotateButton();
}

// FELDER ANKLICKEN
function handleSquareClick(square) {
    if (!chess || chess.game_over() || botThinking) return;

    if (gameMode === "bot" && chess.turn() === "b") {
        return;
    }

    if (selectedSquare) {
        const move = chess.move({
            from: selectedSquare,
            to: square,
            promotion: "q"
        });

        if (move) {
            selectedSquare = null;

            renderBoard();
            updateStatus();

            if (gameMode === "bot" && !chess.game_over()) {
                botThinking = true;
                info.textContent = "Der Computer überlegt ...";

                setTimeout(makeBotMove, 500);
            }

            return;
        }
    }

    const piece = chess.get(square);

    if (piece && piece.color === chess.turn()) {
        selectedSquare = square;
    } else {
        selectedSquare = null;
    }

    renderBoard();
}

// COMPUTER ZIEHT
function makeBotMove() {
    if (!chess || chess.game_over()) {
        botThinking = false;
        updateStatus();
        return;
    }

    const moves = chess.moves();

    if (moves.length > 0) {
        const move = moves[
            Math.floor(Math.random() * moves.length)
        ];

        chess.move(move);
    }

    botThinking = false;

    renderBoard();
    updateStatus();
}

// SPIELSTATUS
function updateStatus() {
    if (!chess) return;

    if (chess.in_checkmate()) {
        info.textContent =
            "Schachmatt! " +
            (chess.turn() === "w"
                ? "Schwarz gewinnt!"
                : "Weiß gewinnt!");

        return;
    }

    if (chess.in_draw()) {
        info.textContent = "Unentschieden!";
        return;
    }

    if (chess.in_check()) {
        info.textContent =
            "Schach! " +
            (chess.turn() === "w" ? "Weiß" : "Schwarz") +
            " ist am Zug.";

        return;
    }

    info.textContent =
        (chess.turn() === "w" ? "Weiß" : "Schwarz") +
        " ist am Zug.";
}

// AUTOMATISCHES DREHEN EIN/AUS
function toggleRotation() {
    autoRotate = !autoRotate;

    renderBoard();
    updateRotateButton();
}

// BUTTON TEXT AKTUALISIEREN
function updateRotateButton() {
    const button = document.getElementById("rotateButton");

    if (!button) return;

    button.textContent = autoRotate
        ? "🔄 Brett drehen: An"
        : "🔄 Brett drehen: Aus";
}
