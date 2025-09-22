// Game state management for real-time multiplayer

// Simple game state for real-time updates
export let gameState = {
    players: new Map(), // playerId -> {id, x, y, lastUpdate}
    lastUpdate: Date.now()
};

// Store shared game map (generated once, used by all players)
export let sharedGameMap = null;

// Generate a shared map for all players to use
export function generateSharedMap() {
    // Create a 15x13 map (same as the game)
    const width = 15;
    const height = 13;
    const map = [];
    
    // Use a random seed for each game session, but make it deterministic
    const seed = Math.floor(Math.random() * 1000000); // Random seed for this game session
    console.log(`🎲 Generated map with seed: ${seed}`);
    
    // Simple seeded random number generator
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
            } else if (isCornerArea(x, y, width, height)) {
                // Skip corner areas around player spawns
                row.push(0); // EMPTY
            } else {
                // Use seeded random for deterministic but random block placement
                const randomValue = seededRandom(seed + x * 1000 + y * 100);
                if (randomValue < 0.4) { // 40% chance for blocks
                    row.push(2); // BLOCK
                } else {
                    row.push(0); // EMPTY
                }
            }
        }
        map.push(row);
    }
    
    return map;
}

// Helper function to check if position is in corner area (player spawn zones)
function isCornerArea(x, y, width, height) {
    // Top-left corner area (2x2 area around spawn point)
    if (x <= 2 && y <= 2) {
        return true;
    }
    
    // Top-right corner area (2x2 area around spawn point)
    if (x >= width - 3 && y <= 2) {
        return true;
    }
    
    // Bottom-left corner area (2x2 area around spawn point)
    if (x <= 2 && y >= height - 3) {
        return true;
    }
    
    // Bottom-right corner area (2x2 area around spawn point)
    if (x >= width - 3 && y >= height - 3) {
        return true;
    }
    
    return false;
}

// Update shared game map
export function setSharedGameMap(map) {
    sharedGameMap = map;
}

// Update map tile (for block destruction)
export function updateMapTile(x, y, tileType) {
    if (sharedGameMap && x >= 0 && x < sharedGameMap[0].length && y >= 0 && y < sharedGameMap.length) {
        sharedGameMap[y][x] = tileType;
        console.log(`🗺️ Updated map tile at (${x}, ${y}) to ${tileType}`);
        return true;
    }
    return false;
}

// Get current map state
export function getCurrentMap() {
    return sharedGameMap;
}
