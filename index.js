const express = require("express");
const path = require("path");
const { Server } = require("socket.io");
const { createServer } = require("http");

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  path: "/real-time",
  cors: {
    origin: "*",
  },
});

app.use(express.json());
app.use("/players", express.static(path.join(__dirname, "app1")));
app.use("/monitor", express.static(path.join(__dirname, "app2")));
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

let users = [
  {
    id: 1,
    name: "John Doe",
  },
];

let gameState = {
  players: {},
  choices: {},
  results: null
};

app.get("/users", (req, res) => {
  res.send(users);
});

app.post("/users", (req, res) => {
  const { id, name } = req.body;
  users.push({ id, name });
  res.send(users);
});

app.post("/change-screen", (req, res) => {
  io.emit("next-screen");
  res.send({ message: "Cambio de pantalla exitoso" });
});

app.post("/game-choice", (req, res) => {
  const { playerId, choice, socketId } = req.body;

  const targetPlayerId = socketId || playerId;
  
  if (gameState.players[targetPlayerId]) {
    gameState.choices[targetPlayerId] = choice;
    io.emit("game-update", gameState);
 
    checkAllChoices();
    
    res.send({ success: true, message: "Elección registrada" });
  } else {
    res.status(400).send({ 
      success: false, 
      message: "Jugador no encontrado",
      receivedData: req.body
    });
  }
});

io.on("connection", (socket) => {
  console.log("Usuario conectado:", socket.id);

  socket.on("player-join", (playerName) => {
    gameState.players[socket.id] = playerName;
    gameState.choices[socket.id] = null;
    
    io.emit("game-update", gameState);
    console.log(`${playerName} se unió al juego`);
  });

  socket.on("disconnect", () => {
    if (gameState.players[socket.id]) {
      console.log(`${gameState.players[socket.id]} se desconectó`);
      delete gameState.players[socket.id];
      delete gameState.choices[socket.id];
      io.emit("game-update", gameState);
    }
  });
});

function checkAllChoices() {
  const playerIds = Object.keys(gameState.players);
  if (playerIds.length >= 2) {
    const allChose = playerIds.every(id => gameState.choices[id] !== null);
    
    if (allChose) {
      determineWinner();
      setTimeout(resetRound, 10000);
    }
  }
}

function determineWinner() {
  const playerIds = Object.keys(gameState.players);
  const choices = playerIds.map(id => gameState.choices[id]);
  
  if (playerIds.length === 2) {
    const [choice1, choice2] = choices;
    
    if (choice1 === choice2) {
      gameState.results = { winner: null, message: "¡Empate!" };
    } else if (
      (choice1 === 'piedra' && choice2 === 'tijera') ||
      (choice1 === 'papel' && choice2 === 'piedra') ||
      (choice1 === 'tijera' && choice2 === 'papel')
    ) {
      gameState.results = { 
        winner: gameState.players[playerIds[0]], 
        message: `${gameState.players[playerIds[0]]} gana con ${choice1} vs ${choice2}` 
      };
    } else {
      gameState.results = { 
        winner: gameState.players[playerIds[1]], 
        message: `${gameState.players[playerIds[1]]} gana con ${choice2} vs ${choice1}` 
      };
    }
    
    io.emit("game-results", gameState.results);
  }
}

function resetRound() {
  for (let id in gameState.choices) {
    gameState.choices[id] = null;
  }
  gameState.results = null;
  io.emit("game-update", gameState);
  io.emit("new-round", { message: "¡Nueva ronda! Elijan de nuevo." });
}

httpServer.listen(5050, () =>
  console.log(`Servidor ejecutándose en http://localhost:5050`)
);