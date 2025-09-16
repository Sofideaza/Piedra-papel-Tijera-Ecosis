const socket = io("/", { path: "/real-time" });

const screen1 = document.getElementById("screen1");

screen1.style.display = "block";

const playerNameInput = document.getElementById("playerName");
const joinBtn = document.getElementById("join-btn");
const choiceButtons = document.querySelectorAll(".choice-btn");
const statusDiv = document.getElementById("status");
const resultsDiv = document.getElementById("results");

let playerId = null;

document.getElementById("get-btn").addEventListener("click", getUsers);
document.getElementById("change-screen-btn").addEventListener("click", sendEventChangeScreen);

joinBtn.addEventListener("click", joinGame);
choiceButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
        makeChoice(e.target.dataset.choice);
    });
});

function getUsers() {
  fetch("http://localhost:5050/users")
    .then((response) => response.json())
    .then((data) => console.log("get response", data))
    .catch((error) => console.error("Error:", error));
}

async function sendEventChangeScreen() {
  let changeEventResponse = await fetch("http://localhost:5050/change-screen", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });

  changeEventResponse = await changeEventResponse.json();
}

function joinGame() {
    const playerName = playerNameInput.value.trim();
    if (playerName) {
        playerId = socket.id; 
        socket.emit("player-join", playerName);

        document.getElementById("current-player").textContent = playerName;
        document.getElementById("game-container").style.display = "block";
        statusDiv.textContent = 'Elige tu movimiento!';
        playerNameInput.disabled = true;
        joinBtn.disabled = true;
        
        console.log("Jugador unido con ID:", playerId);
    }
}

function makeChoice(choice) {

    const playerData = {
        socketId: socket.id,
        choice: choice
    };
    
    fetch("http://localhost:5050/game-choice", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(playerData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            statusDiv.textContent = `Elegiste: ${choice}. Esperando al oponente...`;

            choiceButtons.forEach(btn => {
                btn.disabled = true;
            });
        } else {
            console.error("Error en la elección:", data);
            statusDiv.textContent = `Error: ${data.message}`;
        }
    })
    .catch(error => {
        console.error("Error:", error);
        statusDiv.textContent = "Error de conexión. Intenta nuevamente.";
    });
}


socket.on("game-update", (gameState) => {
    const playerIds = Object.keys(gameState.players);
    const playerCount = playerIds.length;
    
    statusDiv.textContent = 
        `Jugadores conectados: ${playerCount}. ${playerCount >= 2 ? '¡Juego activo!' : 'Esperando más jugadores...'}`;
});

socket.on("game-results", (results) => {
    resultsDiv.innerHTML = `
        <h3>Resultado:</h3>
        <p>${results.message}</p>
        <p>Nueva ronda en 10 segundos...</p>
    `;
});

socket.on("new-round", () => {
    resultsDiv.innerHTML = '';
    statusDiv.textContent = '¡Nueva ronda! Elige tu movimiento.';

    choiceButtons.forEach(btn => {
        btn.disabled = false;
    });
});