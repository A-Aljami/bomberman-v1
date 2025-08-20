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

// Update shared game map
export function setSharedGameMap(map) {
    sharedGameMap = map;
}
