// Main Bomberman Game Server - Clean and Modular
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { WebSocketServer } from 'ws';  // Change this line

// Import our modules
import { PORT } from './server/config.js';
import { handlePlayerMoveHTTP, handleGameStateHTTP, handleGameMapHTTP, handleSSE } from './server/apiHandlers.js';
import { serveFile } from './server/fileServer.js';
import { clearSharedGameMap } from './server/gameState.js';

import { Server_Chat } from "./server/chat.js";


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create HTTP server
const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = url.pathname;



    console.log(`Request: ${req.method} ${pathname}`);

    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        res.writeHead(200, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end();
        return;
    }

    // API Routes
    if (pathname === '/api/player-move' && req.method === 'POST') {
        handlePlayerMoveHTTP(req, res);
        return;
    }
    
    if (pathname === '/api/game-state' && req.method === 'GET') {
        handleGameStateHTTP(req, res);
        return;
    }
    
    if (pathname === '/api/events') {
        handleSSE(req, res);
        return;
    }
    
    if (pathname === '/api/game-map' && req.method === 'GET') {
        handleGameMapHTTP(req, res);
        return;
    }

    // Static file routes
    let filePath;
    
    if (pathname === '/' || pathname === '/index') {
        filePath = path.join(__dirname, 'index.html');
    } else if (pathname === '/lobby') {
        filePath = path.join(__dirname, 'lobby.html');
    } else if (pathname === '/game') {
        filePath = path.join(__dirname, 'game.html');

    } else if (pathname.startsWith('/framework')) {
        // Handle framework files with proper .js extension
        let frameworkPath = pathname.replace('/framework/', '');

        // If no extension is provided, assume it's a .js file
        if (!frameworkPath.includes('.')) {
            frameworkPath += '.js';
        }

        filePath = path.join(__dirname, 'framework', frameworkPath);
    } else if (pathname.startsWith('/game/')) {
        // Handle game files
        filePath = path.join(__dirname, pathname);
    } else if (pathname.startsWith('/css/')) {
        // Handle CSS files
        filePath = path.join(__dirname, pathname);
    } else {
        // Try to serve as static file
        filePath = path.join(__dirname, pathname);
    }

    // Serve the file
    console.log(`Serving file: ${filePath}`);
    serveFile(filePath, res);

    
});

// Start server
server.listen(PORT, () => {
    console.log(`🚀 Bomberman Game Server running at http://localhost:${PORT}`);
    console.log(`🏠 Start menu available at http://localhost:${PORT}/`);
    console.log(`🎮 Lobby page available at http://localhost:${PORT}/lobby`);
    console.log(`🎮 Game page available at http://localhost:${PORT}/game`);

    console.log(`🗺️  API: Shared game map at http://localhost:${PORT}/api/game-map`);
    console.log(`\n⚡ REAL-TIME MULTIPLAYER TEST:`);
    console.log(`   1. Visit http://localhost:${PORT}/game`);
    console.log(`   2. Open multiple browser tabs`);
    console.log(`   3. Use WASD keys - see instant updates!`);
    console.log(`   4. All players see the same randomly generated map`);
    console.log(`   5. No page refreshes needed - uses HTTP + Server-Sent Events`);
    console.log(`\n📡 Server uses HTTP POST for moves + SSE for real-time updates`);
});

// WebSocket Server for Lobby System
const ws = new WebSocketServer({ 
    server,  // Use your existing HTTP server
    path: '/ws'
});

// Lobby management
const lobbies = new Map();

// Helper function to get or create lobby
function getOrCreateLobby(lobbyId) {
    if (!lobbies.has(lobbyId)) {
        lobbies.set(lobbyId, {
          id: lobbyId,
          name: `Lobby ${lobbyId}`,
          players: [],
          maxPlayers: 4,
          status: "Waiting for players...",
          gameState: null,
        });
    }
    return lobbies.get(lobbyId);
}

let liveTimer= null;
let countdown = null;
function handleTimer(ws, data) {
  const lobby = lobbies.get(data.lobbyId);
  if (!lobby) return;
  if (lobby.status !== "Waiting for players...") {
    console.log(`🚫 Skipping timer: Lobby status is ${lobby.status}`);
    return;
  }
  const numPlayers = lobby.players.length;
  if (numPlayers === 3) {
    liveTimer = setTimeout(() => {
      startCountdown(ws, lobby, data);
    }, 20000);
  } else if (numPlayers === 4) {
    if (liveTimer) clearTimeout(liveTimer);
    startCountdown(ws, lobby, data);
  }
}

function startCountdown(ws, lobby, data) {
  if (lobby.startTimer) return; // prevent double start
  lobby.startTimer = true;
  lobby.counter = 10;
  lobby.status = "Starting...";
  

  // Broadcast updated status
  //broadcastToLobby(lobby);

  broadcastToLobby(lobby.id, {
    type: "countdown_started",
    lobby: lobby,
  });
   countdown = setInterval(() => {
    // If players drop below 3, reset countdown
    if (lobby.players.length <= 2) {
      clearInterval(countdown);
      clearTimeout(liveTimer);
      lobby.startTimer = false;
      lobby.counter = 10;
      lobby.status = "Waiting for players...";
       broadcastToLobby(lobby.id, {
         type: "countdown_started",
         lobby: lobby,
       });
        broadcastToLobby(lobby.id, {
          type: "countdown_tick",
          counter: lobby,
        });
      //broadcastLobby(lobby);
      return;
    }

    if (lobby.status === "in_game") {
      clearInterval(countdown);
      lobby.startTimer = false;
      return;
    }

    lobby.counter -= 1;
    broadcastToLobby(lobby.id, {
        type: "countdown_tick",
        counter: lobby,
    });

    //broadcastLobby(lobby);

    if (lobby.counter <= 0) {
      clearInterval(lobby.countdown);
      lobby.startTimer = false;

      lobby.players.forEach((p) => (p.ready = true));

      handleStartGame(ws, data);
    }
    
  }, 1000);
}

// Helper function to broadcast to lobby
function broadcastToLobby(lobbyId, message, excludeWs = null) {
    console.log('📡 Broadcasting to lobby:', lobbyId, 'message type:', message.type);
    let clientCount = 0;
    let totalClients = 0;
    
    ws.clients.forEach(client => {
        totalClients++;
        console.log('📡 Checking client - lobbyId:', client.lobbyId, 'readyState:', client.readyState);
        
        if (client !== excludeWs && 
            client.readyState === 1 && 
            client.lobbyId === lobbyId) {
            
            console.log('📡 Sending message to client in lobby:', lobbyId);
            try {
                client.send(JSON.stringify(message));
                clientCount++;
                console.log('📡 ✅ Message sent successfully');
            } catch (error) {
                console.error('📡 ❌ Error sending message:', error);
            }
        }
    });
    
    console.log(`📡 Message sent to ${clientCount}/${totalClients} clients in lobby: ${lobbyId}`);
    if (clientCount === 0) {
        console.warn('📡 ⚠️  No clients found in lobby:', lobbyId);
    }
}
//chat object
const chat = new Server_Chat(lobbies);

ws.on('connection', (ws) => {
    console.log('🎮 New WebSocket connection');

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString());
            console.log('📨 Received:', data);
            
            switch (data.type) {
              case "join_lobby":
                handleJoinLobby(ws, data);
                break;

              case "leave_lobby":
                handleLeaveLobby(ws, data);
                break;

              case "player_ready":
                handlePlayerReady(ws, data);
                break;

              case "start_game":
                handleStartGame(ws, data);
                break;

              case "player_move":
                handlePlayerMove(ws, data);
                break;

              case "place_bomb":
                handlePlaceBomb(ws, data);
                break;

              case "bomb_exploded":
                handleBombExploded(ws, data);
                break;

              case "message":
                let messageData =(
                  {
                    playerID: data.playerID,
                    playerName: data.playerName,
                    message: data.message,
                    time: new Date().getTime(),
                  });


                chat.messages.set(
                `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                messageData
                );

                console.table(
                  [...chat.messages.entries()].map(([playerID, info]) => ({
                    playerID,
                    ...info,
                  }))
                );

                let allMessages = [...chat.messages.values()];


                broadcastToLobby(data.lobbyId, {
                  type: "showMessages",
                  data: allMessages,
                });
                break;

                case "showMessages": 
                let allMessagesz = [...chat.messages.values()];

                    broadcastToLobby(data.lobbyId, {
                      type: "showMessages",
                      data: allMessagesz,
                    });
                break;


              default:
                console.log("Unknown message type:", data.type);
            }
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
            ws.send(JSON.stringify({
                type: 'error',
                message: 'Invalid message format'
            }));
        }
    });
    
    ws.on('close', () => {
        console.log('👋 WebSocket connection closed');
        if (ws.lobbyId && ws.playerId) {
            handleLeaveLobby(ws, {
                lobbyId: ws.lobbyId,
                playerId: ws.playerId
            });
        }
    });
});


// Handler functions
function handleJoinLobby(ws, data) {
    if (!data.playerId) return null;
    const lobby = getOrCreateLobby(data.lobbyId);
    
    if (lobby.players.length >= lobby.maxPlayers) {
        ws.send(JSON.stringify({
            type: 'error',
            message: 'Lobby is full'
        }));
        return;
    }
  if (data.fromlobby) {

    if (lobby.status === "in_game" && data.fromlobby === true) {
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Lobby is already in a game.",
        })
      );
      return;
    }
}
    
    if (lobby.players.find(p => p.id === data.playerId)) {
        ws.send(JSON.stringify({
            type: 'error',
            message: 'Player already in lobby'
        }));
        let allMessagesz = [...chat.messages.values()];

        broadcastToLobby(data.lobbyId, {
            type: "showMessages",
            data: allMessagesz,
        });
        return;
    }

    if (lobby.players.find((p) => p.name === data.playerName)) {
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Player Name already taken",
        })
      );
      return;
    }

    if (lobby.players.find((p) => p.avatar === data.avatar)) {
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Player avatar already taken",
        })
      );
      return;
    }

    if (data.status && data.status ==="in_game") lobby.status = "in_game";

    console.log(lobby);
    
    const player = {
        id: data.playerId,
        name: data.playerName,
        avatar: data.avatar,
        ready: false,
        lives: 3,
        isAlive: true
    };


    
    lobby.players.push(player);
    ws.lobbyId = data.lobbyId;
    ws.playerId = data.playerId;
    
    ws.send(JSON.stringify({
        type: 'joined_lobby',
        lobby: lobby
    }));
    
    broadcastToLobby(data.lobbyId, {
        type: 'lobby_update',
        lobby: lobby
    }, ws);
    console.log(data)
   if ((lobby.status !== "in_game")) handleTimer(ws, data);
    console.log(`Player ${data.playerName} joined lobby ${data.lobbyId}`);
}

function handleLeaveLobby(ws, data) {
    const lobby = lobbies.get(data.lobbyId);
    if (!lobby) return;
    
    // Get the player being removed
    const player = lobby.players.find(p => p.id === data.playerId);
    
    // Remove player from lobby
    lobby.players = lobby.players.filter(p => p.id !== data.playerId);
    
    delete ws.lobbyId;
    delete ws.playerId;
    
    if (lobby.players.length === 0) {
        lobbies.delete(data.lobbyId);
        console.log(`Lobby ${data.lobbyId} removed (empty)`);
    } else {
        // Notify remaining players that someone left
        broadcastToLobby(data.lobbyId, {
            type: 'lobby_update',
            lobby: lobby,
            event: {
                type: 'player_left',
                player: player,
                reason: data.reason || 'left',
                timestamp: Date.now()
            }
        });

        // Check for game end if the game is in progress
        if (!data.re_connect && lobby.status === "in_game") {
          const alivePlayers = lobby.players.filter(
            (p) => p.isAlive !== false && (p.lives || 3) > 0
          );
          console.log(`Alive players after disconnect: ${alivePlayers.length}`);

          if (alivePlayers.length <= 1) {
            const winner = alivePlayers[0] || null;
            console.log(
              `🎮 Game ended due to disconnection! Winner: ${
                winner ? winner.name : "No one"
              }`
            );

            // Reset lobby status
            lobby.status = "Waiting for players...";

            // Broadcast end game to all players
            broadcastToLobby(data.lobbyId, {
              type: "game_ended",
              winner: winner,
              alivePlayers: alivePlayers,
            });
          }
        }
    }
    
    if (lobby.players.length === 3) {
        clearInterval(countdown);
        clearTimeout(liveTimer);
        lobby.startTimer = false;
        lobby.counter = 10;
        lobby.status = "Waiting for players...";
        
        // Restart the 20s delay before countdown
        liveTimer = setTimeout(() => {
            startCountdown(ws, lobby, data);
        }, 20000);

        broadcastToLobby(lobby.id, {
            type: "countdown_reset",
            lobby: lobby
        });
    }
    
    // Log player leaving with reason if available
    if (data.reason === 'page_refresh') {
        console.log(`👋 Player ${data.playerName || data.playerId} disconnected due to page refresh from lobby ${data.lobbyId}`);
    } else {
        console.log(`👋 Player ${data.playerName || data.playerId} left lobby ${data.lobbyId}`);
    }
}

function handlePlayerReady(ws, data) {
    const lobby = lobbies.get(data.lobbyId);
    if (!lobby) return;
    
    const player = lobby.players.find(p => p.id === data.playerId);
    if (!player) return;
    
    player.ready = data.ready;
    
    broadcastToLobby(data.lobbyId, {
        type: 'lobby_update',
        lobby: lobby
    });
    
    console.log(`Player ${player.name} is ${data.ready ? 'ready' : 'not ready'}`);
}

function handleStartGame(ws, data) {
    const lobby = lobbies.get(data.lobbyId);
    if (!lobby) return;
    if (lobby.status == "in_game") return;
      if (lobby.players.length < 2) {
        ws.send(
          JSON.stringify({
            type: "error",
            message: "Need at least 2 players to start",
          })
        );
        return;
      }
    
    if (!lobby.players.every(p => p.ready)) {
        /*
        ws.send(JSON.stringify({
            type: 'error',
            message: 'All players must be ready'
        }));
        */
        return;
    }
    
    // Clear the cached map so a new random map is generated for this game
    clearSharedGameMap(data.lobbyId);
    console.log(`🎮 Starting new game in lobby ${data.lobbyId} - map cache cleared`);
    
    lobby.status = 'in_game';
    
    broadcastToLobby(data.lobbyId, {
        type: 'game_start',
        lobby: lobby
    });
    
    ws.send(JSON.stringify({
        type: 'game_start',
        lobby: lobby
    }));
    
    console.log(`Game started in lobby ${data.lobbyId}`);
}

function handlePlayerMove(ws, data) {
    if (ws.lobbyId) {
        broadcastToLobby(ws.lobbyId, {
            type: 'player_move',
            playerId: data.playerId,
            x: data.x,
            y: data.y,
            direction: data.direction
        }, ws);
    }
}

function handlePlaceBomb(ws, data) {
    if (ws.lobbyId) {
        console.log(`💣 Player ${data.playerId} placed bomb at (${data.x}, ${data.y})`);
        broadcastToLobby(ws.lobbyId, {
            type: 'bomb_placed',
            bomb: {
                id: data.bombId,
                x: data.x,
                y: data.y,
                playerId: data.playerId,
                range: data.range,
                placedAt: Date.now()
            }
        }, ws);
    }
}
let explodeBomb = [];
function handleBombExploded(ws, data) {
  if (ws.lobbyId) {
    console.log(`💥 Bomb ${data.bombId} exploded at (${data.x}, ${data.y})`);

    //WHEN A BOMB EXPLODE ALL THE OTHER BOMBS IN OTHER PLAYERS GAME WILL EXPLODE, THUS PROCESS ONLY ONCE
    if(explodeBomb.includes(data.bombId)) return;
    explodeBomb.push(data.bombId);
    let updatedPlayers = [];
    let alivePlayers = [];
    
    // Check for end game conditions
    const lobby = lobbies.get(ws.lobbyId);
    if (lobby) {
      if (data.affectedPlayers) {
      // Update player lives in lobby state and prepare updated player states
      updatedPlayers = data.affectedPlayers.map((affected) => {
        const lobbyPlayer = lobby.players.find(
          (p) => p.id === affected.playerId
        );
        if (lobbyPlayer) {
          lobbyPlayer.lives = (lobbyPlayer.lives || 3) - 1;
          lobbyPlayer.isAlive = lobbyPlayer.lives > 0;
          console.log(
            `Player ${affected.playerId} now has ${lobbyPlayer.lives} lives (isAlive: ${lobbyPlayer.isAlive})`
          );

          return {
            playerId: lobbyPlayer.id,
            x: affected.x,
            y: affected.y,
            lives: lobbyPlayer.lives,
            isAlive: lobbyPlayer.isAlive,
            name: lobbyPlayer.name,
          };
        }
        return affected;
      });
    }

      // Check if game should end
      alivePlayers = lobby.players.filter(
        (p) => p.isAlive !== false && (p.lives || 3) > 0
      );
      console.log(`Alive players: ${alivePlayers.length}`);

      if (alivePlayers.length <= 1) {
        const winner = alivePlayers[0] || null;
        console.log(
          `🎮 Game ended! Winner: ${winner ? winner.name : "No one"}`
        );

        // Broadcast end game to all players
        broadcastToLobby(ws.lobbyId, {
          type: "game_ended",
          winner: winner,
          alivePlayers: alivePlayers,
        });
      }
    }

    // Send bomb explosion with updated player states
    broadcastToLobby(
      ws.lobbyId,
      {
        type: "bomb_exploded",
        bombId: data.bombId,
        x: data.x,
        y: data.y,
        destroyedBlocks: data.destroyedBlocks || [],
        affectedPlayers: updatedPlayers,
        alivePlayers: alivePlayers.map((p) => ({
          id: p.id,
          lives: p.lives,
          isAlive: p.isAlive,
          name: p.name,
        })),
        spawnedPowerups: data.spawnedPowerups || [],
      }    
    );
  }
}



console.log('🔌 WebSocket server set up on /ws');