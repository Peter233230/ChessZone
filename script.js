
// =====================================
// CHESSZONE - DAS SCHACHSPIEL
// =====================================

let chess = null;
let difficulty = "easy";
let selectedSquare = null;
let gameMode = null;
let botThinking = false;

const board = document.getElementById("chessboard");
const title = document.getElementById("gameTitle");
const info = document.getElementById("gameInfo");

const pieces = {
    w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
    b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }
};

const values = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000
};

// =====================================
// SPIELMODUS AUSWÄHLEN
// =====================================

function startGame(mode) {
    gameMode = mode;

    if (mode === "bot") {
        title.textContent = "🤖 Wähle deinen Gegner";

        info.innerHTML = `
            <button onclick="chooseDifficulty('easy')">
                😊 Anfänger
            </button>

            <button onclick="chooseDifficulty('medium')">
                🧠 Fortgeschritten
            </button>

            <button onclick="chooseDifficulty('hard')">
                🔥 Profi
            </button>
        `;

        board.innerHTML = "";
    }

    if (mode === "friend") {
        title.textContent = "👥 Gegen Freunde";
        info.textContent =
            "Der Online-Multiplayer wird als Nächstes eingebaut.";

        board.innerHTML = "";
    }
}

// =====================================
// SCHWIERIGKEIT AUSWÄHLEN
// =====================================

function chooseDifficulty(level) {
    difficulty = level;
    chess = new Chess();
    selectedSquare = null;
    botThinking = false;

    const names = {
        easy: "Anfänger",
        medium: "Fortgeschritten",
        hard: "Profi"
    };

    title.textContent =
        "🤖 Du spielst gegen: " + names[level];

    renderBoard();
    updateStatus();
}

// =====================================
// SCHACHBRETT ZEICHNEN
// =====================================

function renderBoard() {
    if (!chess) return;

    board.innerHTML = "";

    const position = chess.board();
    const legalMoves = selectedSquare
        ? chess.moves({
            square: selectedSquare,
            verbose: true
        })
        : [];

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {

            const squareName =
                "abcdefgh"[col] + (8 - row);

            const piece = position[row][col];

            const square = document.createElement("div");

            square.className =
                (row + col) % 2 === 0
                    ? "square light"
                    : "square dark";

            if (selectedSquare === squareName) {
                square.classList.add("selected");
            }

            const possibleMove =
                legalMoves.some(move =>
                    move.to === squareName
                );

            if (possibleMove) {
                square.classList.add("possible");
            }

            if (piece) {
                const symbol =
                    pieces[piece.color][piece.type];

                const pieceElement =
                    document.createElement("span");

                pieceElement.className =
                    "chess-piece " + piece.color;

                pieceElement.textContent = symbol;

                square.appendChild(pieceElement);
            }

            square.addEventListener("click", () => {
                handleSquareClick(squareName);
            });

            board.appendChild(square);
        }
    }
}

// =====================================
// FIGURE AUSWÄHLEN UND ZIEHEN
// =====================================

function handleSquareClick(square) {
    if (!chess || chess.game_over() || botThinking) {
        return;
    }

    if (chess.turn() !== "w") {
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

            if (!chess.game_over()) {
                botThinking = true;
                info.textContent = "Der Computer überlegt ...";

                setTimeout(() => {
                    makeBotMove();
                }, 400);
            }

            return;
        }
    }

    const piece = chess.get(square);

    if (piece && piece.color === "w") {
        selectedSquare = square;
    } else {
        selectedSquare = null;
    }

    renderBoard();
}

// =====================================
// COMPUTERZÜGE
// =====================================

function makeBotMove() {
    if (!chess || chess.game_over()) {
        botThinking = false;
        updateStatus();
        return;
    }

    let move;

    if (difficulty === "easy") {
        const moves = chess.moves({ verbose: true });

        move = moves[
            Math.floor(Math.random() * moves.length)
        ];

    } else {
        const depth = difficulty === "medium" ? 2 : 3;

        move = findBestMove(depth);
    }

    if (move) {
        chess.move(move);
    }

    botThinking = false;

    renderBoard();
    updateStatus();
}

// =====================================
// SCHACH-BOT: ZUGSUCHE
// =====================================

function findBestMove(depth) {
    const moves = chess.moves({ verbose: true });

    let bestMove = null;
    let bestScore = -Infinity;

    for (const move of moves) {
        chess.move(move);

        const score = -search(depth - 1, -Infinity, Infinity);

        chess.undo();

        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }

    return bestMove;
}

function search(depth, alpha, beta) {
    if (chess.in_checkmate()) {
        return -100000 - depth;
    }

    if (
        chess.in_draw() ||
        chess.in_stalemate() ||
        chess.in_threefold_repetition()
    ) {
        return 0;
    }

    if (depth <= 0) {
        return evaluatePosition();
    }

    const moves = chess.moves({ verbose: true });

    let bestScore = -Infinity;

    for (const move of moves) {
        chess.move(move);

        const score = -search(
            depth - 1,
            -beta,
            -alpha
        );

        chess.undo();

        bestScore = Math.max(bestScore, score);
        alpha = Math.max(alpha, score);

        if (alpha >= beta) {
            break;
        }
    }

    return bestScore;
}

// =====================================
// STELLUNG BEWERTEN
// =====================================

function evaluatePosition() {
    const position = chess.board();

    let score = 0;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {

            const piece = position[row][col];

            if (!piece) continue;

            let value = values[piece.type];

            // Figuren im Zentrum leicht bevorzugen
            const center =
                3.5 - (
                    Math.abs(3.5 - row) +
                    Math.abs(3.5 - col)
                ) / 2;

            if (piece.type !== "k") {
                value += center * 5;
            }

            score += piece.color === "w"
                ? value
                : -value;
        }
    }

    return chess.turn() === "w" ? score : -score;
}

// =====================================
// SPIELSTATUS
// =====================================

function updateStatus() {
    if (!chess) return;

    if (chess.in_checkmate()) {
        info.textContent =
            chess.turn() === "w"
                ? "Schachmatt! Der Computer gewinnt."
                : "Schachmatt! Du gewinnst! 🎉";

        return;
    }

    if (chess.in_draw()) {
        info.textContent = "Unentschieden!";
        return;
    }

    if (chess.in_check()) {
        info.textContent = "Schach! " +
            (chess.turn() === "w"
                ? "Du bist am Zug."
                : "Der Computer ist am Zug.");

        return;
    }

    info.textContent =
        chess.turn() === "w"
            ? "Du bist am Zug! ♙"
            : "Der Computer ist am Zug.";
}
