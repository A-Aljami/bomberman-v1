// Game state management for real-time multiplayer

// Simple game state for real-time updates
export let gameState = {
    players: new Map(), // playerId -> {id, x, y, lastUpdate}
    lastUpdate: Date.now()
};

// Store shared game maps per lobby (generated once per lobby, used by all players in that lobby)
export let sharedGameMaps = new Map(); // lobbyId -> map

// Generate a shared map for all players to use
export function generateSharedMap(lobbyId = 'default') {
    // Create a 15x13 map (same as the game)
    const width = 15;
    const height = 13;
    const map = [];
    
    // Use a random seed for each new game (but deterministic for this specific game instance)
    const seed = Math.floor(Math.random() * 1000000);
    console.log(`🎲 Generating NEW random map for lobby ${lobbyId} with seed: ${seed}`);
    
    // Simple seeded random function
    function seededRandom(seed) {
        const x = Math.sin(seed) * 10000;
        return x - Math.floor(x);
    }
    
    for (let y = 0; y < height; y++) {
        const row = [];
        for (let x = 0; x < width; x++) {
            if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
                // Border walls
                row.push(1); // WALL
            } else if (x >= 2 && y >= 2 && x % 2 === 0 && y % 2 === 0) {
                // Indestructible walls at even coordinates (internal grid pattern)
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
            } else if (isCornerBlock(x, y)) {
                // Skip corner blocks where players start
                row.push(0); // EMPTY
            } else if (seededRandom(seed + x + y * width) < 0.4) {
                // Random destructible blocks (40% chance)
                row.push(2); // BLOCK
            } else {
                // Empty space
                row.push(0); // EMPTY
            }
        }
        map.push(row);
    }
    
    console.log('Generated map preview (first 3 rows):', map.slice(0, 3));
    return map;
}

// Helper function to check if position is in corner area (player starting area)
function isCornerBlock(x, y) {
    const cornerBlocks = [
        { x: 2, y: 1 },
        { x: 2, y: 2 }, //blocks on the top left
        { x: 1, y: 2 },

        { x: 12, y: 1 },
        { x: 12, y: 2 }, //blocks on the top right
        { x: 13, y: 2 },

        { x: 1, y: 10 },
        { x: 2, y: 10 }, //blocks on the bottom left
        { x: 2, y: 11 },

        { x: 13, y: 10 },
        { x: 12, y: 10 }, //blocks on the bottom right
        { x: 12, y: 11 },
    ];

    return cornerBlocks.some((block) => block.x === x && block.y === y);
}

// Get or create shared game map for a specific lobby
export function getSharedGameMap(lobbyId) {
    if (!sharedGameMaps.has(lobbyId)) {
        console.log(`🎲 Generating NEW map for lobby: ${lobbyId}`);
        const map = generateSharedMap(lobbyId);
        sharedGameMaps.set(lobbyId, map);
        console.log(`✅ Map cached for lobby: ${lobbyId}`);
    } else {
        console.log(`♻️ Returning CACHED map for lobby: ${lobbyId}`);
    }
    const map = sharedGameMaps.get(lobbyId);
    console.log(`📤 Sending map with first row:`, map[0]);
    return map;
}

// Update shared game map for a specific lobby
export function setSharedGameMap(lobbyId, map) {
    sharedGameMaps.set(lobbyId, map);
}

// Clear cached map for a lobby (to generate new one on next game)
export function clearSharedGameMap(lobbyId) {
    if (sharedGameMaps.has(lobbyId)) {
        console.log(`🗑️ Clearing cached map for lobby: ${lobbyId}`);
        sharedGameMaps.delete(lobbyId);
    }
}
