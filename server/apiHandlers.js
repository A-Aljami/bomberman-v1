// API handlers for HTTP endpoints
import { gameState, sharedGameMap, generateSharedMap, setSharedGameMap, getCurrentMap } from './gameState.js';

// Store SSE clients
let sseClients = [];

// Handle player movement via HTTP POST
export function handlePlayerMoveHTTP(req, res) {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    
    req.on('end', () => {
        try {
            const data = JSON.parse(body);
            const { playerId, x, y } = data;
            
            console.log(`HTTP: Player ${playerId} moved to (${x}, ${y})`);
            
            // Update game state
            gameState.players.set(playerId, {
                id: playerId,
                x: x,
                y: y,
                lastUpdate: Date.now()
            });
            gameState.lastUpdate = Date.now();
            
            // Broadcast to SSE clients
            const moveMessage = JSON.stringify({
                type: 'player_moved',
                playerId: playerId,
                x: x,
                y: y,
                timestamp: Date.now()
            });
            
            sseClients.forEach(client => {
                try {
                    client.write(`data: ${moveMessage}\n\n`);
                } catch (error) {
                    console.log('Error sending SSE message:', error.message);
                }
            });
            
            // Send success response
            res.writeHead(200, {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST',
                'Access-Control-Allow-Headers': 'Content-Type'
            });
            res.end(JSON.stringify({
                success: true,
                playersOnline: gameState.players.size
            }));
            
        } catch (error) {
            console.error('Error handling player move:', error);
            res.writeHead(400, {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            });
            res.end(JSON.stringify({ error: 'Invalid request' }));
        }
    });
}

// Handle game state request via HTTP GET
export function handleGameStateHTTP(req, res) {
    const players = Array.from(gameState.players.values());
    console.log(`HTTP: Sending game state with ${players.length} players`);
    
    res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(JSON.stringify({
        players: players,
        lastUpdate: gameState.lastUpdate
    }));
}

// Handle shared game map request via HTTP GET
export function handleGameMapHTTP(req, res) {
    // Generate shared map if it doesn't exist yet
    if (!sharedGameMap) {
        console.log('HTTP: Generating new shared game map');
        setSharedGameMap(generateSharedMap());
    }
    
    console.log(`HTTP: Sending shared game map (${sharedGameMap.length}x${sharedGameMap[0].length})`);
    
    res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(JSON.stringify({
        map: sharedGameMap,
        width: 15,
        height: 13,
        generated: Date.now()
    }));
}

// Handle updated map request via HTTP GET
export function handleUpdatedMapHTTP(req, res) {
    const currentMap = getCurrentMap();
    
    if (!currentMap) {
        res.writeHead(404, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ error: 'No map available' }));
        return;
    }
    
    console.log(`HTTP: Sending updated game map (${currentMap.length}x${currentMap[0].length})`);
    
    res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(JSON.stringify({
        map: currentMap,
        width: 15,
        height: 13,
        updated: Date.now()
    }));
}

// Handle Server-Sent Events
export function handleSSE(req, res) {
    console.log('New SSE client connected');
    
    // Set SSE headers
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
    });
    
    // Send initial connection message
    res.write(`data: ${JSON.stringify({
        type: 'connected',
        message: 'SSE connected'
    })}\n\n`);
    
    // Add client to list
    sseClients.push(res);
    
    // Send current game state
    const players = Array.from(gameState.players.values());
    res.write(`data: ${JSON.stringify({
        type: 'game_state',
        players: players,
        timestamp: Date.now()
    })}\n\n`);
    
    // Handle client disconnect
    req.on('close', () => {
        console.log('SSE client disconnected');
        sseClients = sseClients.filter(client => client !== res);
    });
}
