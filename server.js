import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = 3001;

// MIME types
const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.mp4': 'video/mp4',
    '.woff': 'application/font-woff',
    '.ttf': 'application/font-ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.otf': 'application/font-otf',
    '.wasm': 'application/wasm'
};

// Lobby system
const lobbies = new Map();
const players = new Map();

// Create default lobby
const defaultLobby = {
    id: 'lobby1',
    name: 'Main Lobby',
    maxPlayers: 4,
    players: [],
    status: 'waiting' // waiting, playing, full
};
lobbies.set('lobby1', defaultLobby);

const server = http.createServer((req, res) => {
    // Parse URL
    const url = new URL(req.url, `http://${req.headers.host}`);
    let pathname = url.pathname;

    console.log(`Request: ${req.method} ${pathname}`);

    // Handle WebSocket upgrade
    if (pathname === '/ws' && req.headers.upgrade && req.headers.upgrade.toLowerCase() === 'websocket') {
        // Let WebSocket server handle this
        return;
    }

    // Handle different routes
    let filePath;
    if (pathname === '/') {
        // Serve the start menu page
        filePath = path.join(__dirname, 'index.html');
    } else if (pathname === '/lobby') {
        // Serve the lobby page
        filePath = path.join(__dirname, 'lobby.html');
    } else if (pathname === '/game') {
        // Serve the game page
        filePath = path.join(__dirname, 'game.html');
    } else if (pathname.startsWith('/framework')) {
        // Handle framework files with proper .js extension
        let frameworkPath = pathname.replace('/framework/', '');

        // If no extension is provided, assume it's a .js file
        if (!frameworkPath.includes('.')) {
            frameworkPath += '.js';
        }

        filePath = path.join(__dirname, 'framework', frameworkPath);
    } else if (pathname.startsWith('/game')) {
        // Handle game files with proper .js extension
        let gamePath = pathname.replace('/game/', '');

        // If no extension is provided, assume it's a .js file
        if (!gamePath.includes('.')) {
            gamePath += '.js';
        }

        filePath = path.join(__dirname, 'game', gamePath);
    } else if (pathname.startsWith('/game/players')) {
        // Handle player image files
        let playerPath = pathname.replace('/game/players/', '');
        filePath = path.join(__dirname, 'game', 'players', playerPath);
    } else {
        // For other files, try to serve from root directory
        filePath = path.join(__dirname, pathname);
    }

    console.log(`Serving file: ${filePath}`);
    serveFile(filePath, res);
});

// Create WebSocket server
const wss = new WebSocketServer({ 
    server,
    path: '/ws'
});

wss.on('connection', (ws) => {
    console.log('New WebSocket connection');
    
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handleWebSocketMessage(ws, data);
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
        }
    });
    
    ws.on('close', () => {
        // Remove player from lobby when they disconnect
        const playerId = Array.from(players.entries()).find(([id, player]) => player.ws === ws)?.[0];
        if (playerId) {
            removePlayerFromLobby(playerId);
        }
    });
});

function handleWebSocketMessage(ws, data) {
    switch (data.type) {
        case 'join_lobby':
            handleJoinLobby(ws, data);
            break;
        case 'leave_lobby':
            handleLeaveLobby(ws, data);
            break;
        case 'start_game':
            handleStartGame(ws, data);
            break;
        case 'player_ready':
            handlePlayerReady(ws, data);
            break;
        case 'player_move':
            handlePlayerMove(ws, data);
            break;
        case 'place_bomb':
            handlePlaceBomb(ws, data);
            break;
                 case 'game_update':
             handleGameUpdate(ws, data);
             break;
         case 'request_game_state':
             handleRequestGameState(ws, data);
             break;
         default:
             console.log('Unknown message type:', data.type);
    }
}

function handleJoinLobby(ws, data) {
    const { playerId, playerName, avatar, lobbyId } = data;
    const lobby = lobbies.get(lobbyId || 'lobby1');
    
    if (!lobby) {
        ws.send(JSON.stringify({ type: 'error', message: 'Lobby not found' }));
        return;
    }
    
    if (lobby.players.length >= lobby.maxPlayers) {
        ws.send(JSON.stringify({ type: 'error', message: 'Lobby is full' }));
        return;
    }
    
    // Add player to lobby
    const player = {
        id: playerId,
        name: playerName,
        avatar: avatar,
        ws: ws,
        ready: false
    };
    
    lobby.players.push(player);
    players.set(playerId, player);
    
    // Update lobby status
    if (lobby.players.length >= lobby.maxPlayers) {
        lobby.status = 'full';
    }
    
    // Notify all players in the lobby
    broadcastToLobby(lobbyId || 'lobby1', {
        type: 'lobby_update',
        lobby: {
            id: lobby.id,
            name: lobby.name,
            maxPlayers: lobby.maxPlayers,
            players: lobby.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, ready: p.ready })),
            status: lobby.status
        }
    });
    
    // Send confirmation to joining player
    ws.send(JSON.stringify({
        type: 'joined_lobby',
        lobby: {
            id: lobby.id,
            name: lobby.name,
            maxPlayers: lobby.maxPlayers,
            players: lobby.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, ready: p.ready })),
            status: lobby.status
        }
    }));
}

function handleLeaveLobby(ws, data) {
    const { playerId, lobbyId } = data;
    removePlayerFromLobby(playerId, lobbyId);
}

function handlePlayerReady(ws, data) {
    const { playerId, lobbyId, ready } = data;
    const lobby = lobbies.get(lobbyId || 'lobby1');
    const player = lobby?.players.find(p => p.id === playerId);
    
    if (player) {
        player.ready = ready;
        
        // Check if all players are ready
        const allReady = lobby.players.length >= 2 && lobby.players.every(p => p.ready);
        
        if (allReady) {
            lobby.status = 'ready';
        }
        
        // Notify all players in the lobby
        broadcastToLobby(lobbyId || 'lobby1', {
            type: 'lobby_update',
            lobby: {
                id: lobby.id,
                name: lobby.name,
                maxPlayers: lobby.maxPlayers,
                players: lobby.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, ready: p.ready })),
                status: lobby.status
            }
        });
    }
}

function handleStartGame(ws, data) {
    const { lobbyId } = data;
    const lobby = lobbies.get(lobbyId);
    
    if (lobby && lobby.players.length >= 2) {
        lobby.status = 'playing';
        
        // Create a shared game state for this lobby
        lobby.gameState = {
            players: lobby.players.map(p => ({
                id: p.id,
                name: p.name,
                avatar: p.avatar,
                x: 0, // Will be set by client
                y: 0, // Will be set by client
                isAlive: true
            })),
            bombs: [],
            map: null, // Will store the map tiles
            lastUpdate: Date.now()
        };
        
        // Generate a shared map for all players
        lobby.gameState.map = generateSharedMap();
        
        // Notify all players to start the game
        broadcastToLobby(lobbyId, {
            type: 'game_start',
            lobby: {
                id: lobby.id,
                name: lobby.name,
                maxPlayers: lobby.maxPlayers,
                players: lobby.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, ready: p.ready })),
                status: lobby.status
            },
            gameState: lobby.gameState
        });
    }
}

function removePlayerFromLobby(playerId, lobbyId = 'lobby1') {
    const lobby = lobbies.get(lobbyId);
    if (lobby) {
        lobby.players = lobby.players.filter(p => p.id !== playerId);
        
        // Update lobby status
        if (lobby.players.length < lobby.maxPlayers) {
            lobby.status = 'waiting';
        }
        
        // Notify remaining players
        broadcastToLobby(lobbyId, {
            type: 'lobby_update',
            lobby: {
                id: lobby.id,
                name: lobby.name,
                maxPlayers: lobby.maxPlayers,
                players: lobby.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, ready: p.ready })),
                status: lobby.status
            }
        });
    }
    
    players.delete(playerId);
}

function handlePlayerMove(ws, data) {
    const { playerId, lobbyId, x, y } = data;
    const lobby = lobbies.get(lobbyId);
    
    if (lobby && lobby.gameState) {
        const player = lobby.gameState.players.find(p => p.id === playerId);
        if (player) {
            player.x = x;
            player.y = y;
            player.lastUpdate = Date.now();
            
            // Broadcast the move to all other players in the lobby
            broadcastToLobby(lobbyId, {
                type: 'player_moved',
                playerId: playerId,
                x: x,
                y: y
            });
        }
    }
}

function handlePlaceBomb(ws, data) {
    const { playerId, lobbyId, x, y } = data;
    const lobby = lobbies.get(lobbyId);
    
    if (lobby && lobby.gameState) {
        const bomb = {
            id: `bomb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            x: x,
            y: y,
            playerId: playerId,
            placedAt: Date.now()
        };
        
        lobby.gameState.bombs.push(bomb);
        
        // Broadcast the bomb placement to all players
        broadcastToLobby(lobbyId, {
            type: 'bomb_placed',
            bomb: bomb
        });
    }
}

function handleGameUpdate(ws, data) {
    const { lobbyId, gameState } = data;
    const lobby = lobbies.get(lobbyId);
    
    if (lobby && lobby.gameState) {
        // Update the server's game state
        lobby.gameState = { ...lobby.gameState, ...gameState };
        lobby.gameState.lastUpdate = Date.now();
        
        // Broadcast the updated game state to all players
        broadcastToLobby(lobbyId, {
            type: 'game_state_update',
            gameState: lobby.gameState
        });
    }
}

function handleRequestGameState(ws, data) {
    const { lobbyId } = data;
    const lobby = lobbies.get(lobbyId);
    
    if (lobby && lobby.gameState) {
        // Send the current game state to the requesting player
        ws.send(JSON.stringify({
            type: 'game_state_update',
            gameState: lobby.gameState
        }));
    }
}

function generateSharedMap() {
    // Create a 15x13 map (same as the game)
    const width = 15;
    const height = 13;
    const map = [];
    
    // Use a fixed seed for deterministic map generation
    const seed = 42; // Fixed seed for consistent map across all players
    
    for (let y = 0; y < height; y++) {
        const row = [];
        for (let x = 0; x < width; x++) {
            if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
                // Border walls
                row.push(1); // WALL
            } else if (x % 2 === 0 && y % 2 === 0) {
                // Indestructible walls at even coordinates
                row.push(1); // WALL
            } else if (x === 1 && y === 1) {
                // Player 1 starting position (top-left)
                row.push(0); // EMPTY
            } else if (x === 13 && y === 11) {
                // Player 2 starting position (bottom-right)
                row.push(0); // EMPTY
            } else if (x === 13 && y === 1) {
                // Player 3 starting position (top-right)
                row.push(0); // EMPTY
            } else if (x === 1 && y === 11) {
                // Player 4 starting position (bottom-left)
                row.push(0); // EMPTY
            } else if ((x + y * width + seed) % 7 < 2) {
                // Deterministic destructible blocks (using seed)
                row.push(2); // BLOCK
            } else {
                // Empty space
                row.push(0); // EMPTY
            }
        }
        map.push(row);
    }
    
    return map;
}

function broadcastToLobby(lobbyId, message) {
    const lobby = lobbies.get(lobbyId);
    if (lobby) {
        lobby.players.forEach(player => {
            if (player.ws.readyState === 1) { // WebSocket.OPEN
                player.ws.send(JSON.stringify(message));
            }
        });
    }
}

function serveFile(filePath, res) {
    // Check if file exists
    fs.access(filePath, fs.constants.F_OK, (err) => {
        if (err) {
            console.log(`File not found: ${filePath}`);
            // File not found
            res.writeHead(404, { 'Content-Type': 'text/html' });
            res.end(`
                <html>
                    <head><title>404 Not Found</title></head>
                    <body>
                        <h1>404 Not Found</h1>
                        <p>The requested file was not found on this server.</p>
                        <p>Requested: ${filePath}</p>
                        <a href="/">Go to Home</a>
                    </body>
                </html>
            `);
            return;
        }

        // Get file extension
        const ext = path.extname(filePath);
        const contentType = mimeTypes[ext] || 'application/octet-stream';

        // Read and serve file
        fs.readFile(filePath, (err, data) => {
            if (err) {
                console.log(`Error reading file: ${filePath}`, err.message);
                res.writeHead(500, { 'Content-Type': 'text/html' });
                res.end(`
                    <html>
                        <head><title>500 Internal Server Error</title></head>
                        <body>
                            <h1>500 Internal Server Error</h1>
                            <p>An error occurred while serving the file.</p>
                            <p>Error: ${err.message}</p>
                        </body>
                    </html>
                `);
                return;
            }

            console.log(`Serving: ${filePath} (${contentType})`);
            // Set CORS headers for development
            res.writeHead(200, {
                'Content-Type': contentType,
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type'
            });
            res.end(data);
        });
    });
}

server.listen(PORT, () => {
    console.log(`🚀 Bomberman Game Server running at http://localhost:${PORT}`);
    console.log(`🏠 Start menu available at http://localhost:${PORT}/`);
    console.log(`🎮 Lobby page available at http://localhost:${PORT}/lobby`);
    console.log(`🎮 Game page available at http://localhost:${PORT}/game`);
    console.log(`🔧 Framework files available at http://localhost:${PORT}/framework`);
    console.log(`🎯 Game files available at http://localhost:${PORT}/game`);
    console.log(`\nPress Ctrl+C to stop the server`);
}); 