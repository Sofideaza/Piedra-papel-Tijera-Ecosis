const socket = io("/", { path: "/real-time" });

const screen1 = document.getElementById("screen1");
const screen2 = document.getElementById("screen2");
const goBackButton = document.getElementById("go-screen-back");


if (screen1 && screen2) {
    screen1.style.display = "block";
    screen2.style.display = "none";
}

if (goBackButton) {
    goBackButton.addEventListener("click", () => {
        if (screen1 && screen2) {
            screen1.style.display = "block";
            screen2.style.display = "none";
        }
    });
}

const playersContainer = document.getElementById("players-container");
const resultsContainer = document.getElementById("results-container");

if (screen1 && screen2) {
    socket.on("next-screen", (data) => {
        screen1.style.display = "none";
        screen2.style.display = "block";
    });
}

if (playersContainer) {
    socket.on("game-update", (gameState) => {
        playersContainer.innerHTML = '';
        
        const playerIds = Object.keys(gameState.players);
        
        if (playerIds.length === 0) {
            playersContainer.innerHTML = '<p>Esperando jugadores...</p>';
            return;
        }
        
        playerIds.forEach(id => {
            const player = gameState.players[id];
            const choice = gameState.choices[id];
            
            const choiceEmoji = choice === 'piedra' ? '✊' : 
                               choice === 'papel' ? '✋' : 
                               choice === 'tijera' ? '✌️' : '❓';
            
            playersContainer.innerHTML += `
                <div class="player-card">
                    <h4>${player}</h4>
                    <div class="choice">${choiceEmoji}</div>
                    <p>${choice ? `Eligió: ${choice}` : 'No ha elegido'}</p>
                </div>
            `;
        });
    });
}

if (resultsContainer) {
    socket.on("game-results", (results) => {
        resultsContainer.innerHTML = `
            <div style="background: #e0f7fa; padding: 20px; margin: 20px 0; border-radius: 10px;">
                <h3>${results.winner ? `🏆 Ganador: ${results.winner}` : '🤝 Empate'}</h3>
                <p>${results.message}</p>
                <p>Nueva ronda en 5 segundos...</p>
            </div>
        `;
    });

    socket.on("new-round", () => {
        resultsContainer.innerHTML = `
            <div style="background: #c8e6c9; padding: 10px; margin: 10px 0;">
                <p>¡Nueva ronda comenzando!</p>
            </div>
        `;
    });
}

console.log("Monitor App cargado correctamente");
if (!playersContainer) console.warn("Elemento 'players-container' no encontrado");
if (!resultsContainer) console.warn("Elemento 'results-container' no encontrado");