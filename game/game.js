import { GameMap, TILE_TYPES } from './map.js';
import { Player } from './player.js';

export class BombermanGame {
    constructor() {
        this.map = new GameMap(15, 13);
        this.players = new Map();
        this.gameState = 'waiting'; // waiting, playing, finished
        this.lastUpdate = 0;
        this.fps = 60;
        this.frameTime = 1000 / this.fps;
        
        //this.initPlayers();
    }
    
    // Initialize players in corners
    initPlayers() {
        const corners = [
            {x: 1, y: 1},           // Top-left
            {x: this.map.width - 2, y: 1}, // Top-right
            {x: 1, y: this.map.height - 2}, // Bottom-left
            {x: this.map.width - 2, y: this.map.height - 2} // Bottom-right
        ];
        
        corners.forEach((corner, index) => {
            const player = new Player(index + 1, corner.x, corner.y);
            this.players.set(player.id, player);
        });
    }
    
    // Start the game
    startGame() {
        this.gameState = 'playing';
        this.lastUpdate = performance.now();
        this.gameLoop();
    }
    
    // Main game loop
    gameLoop() {
        if (this.gameState !== 'playing') return;
        
        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastUpdate;
        
        if (deltaTime >= this.frameTime) {
            this.update(deltaTime);
            this.lastUpdate = currentTime;
        }
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    // Update game state
    update(deltaTime) {
        this.updateBombs(deltaTime);
        // Note: checkGameEnd() removed to prevent interference with bomb placement
        // Win detection is now handled by the client-side popup system
    }
    
    // Update bomb timers and explosions
    updateBombs(deltaTime) {
        for (const [bombId, bomb] of this.map.bombs) {
            bomb.timer -= deltaTime;
            
            if (bomb.timer <= 0) {
                this.explodeBomb(bomb);
                this.map.bombs.delete(bombId);
            }
        }
    }
    
    // Handle bomb explosion
    explodeBomb(bomb) {
        const { x, y, range } = bomb;
        
        // Clear bomb tile and set explosion at bomb center
        this.map.setTile(x, y, TILE_TYPES.EXPLOSION);
        
        // Track destroyed blocks and affected players
        const destroyedBlocks = [];
        const affectedPlayers = [];
        const explosionTiles = [{x, y}]; // Track all explosion positions
        
        // Create explosion in 4 directions
        const directions = [
            {dx: 0, dy: -1}, // Up
            {dx: 0, dy: 1},  // Down
            {dx: -1, dy: 0}, // Left
            {dx: 1, dy: 0}   // Right
        ];
        
        directions.forEach(dir => {
            for (let i = 1; i <= range; i++) {
                const explosionX = x + (dir.dx * i);
                const explosionY = y + (dir.dy * i);
                const tile = this.map.getTile(explosionX, explosionY);
                
                if (tile === TILE_TYPES.WALL) {
                    break; // Stop explosion at wall
                }
                
                // Set explosion tile
                this.map.setTile(explosionX, explosionY, TILE_TYPES.EXPLOSION);
                explosionTiles.push({x: explosionX, y: explosionY});
                
                if (tile === TILE_TYPES.BLOCK) {
                    destroyedBlocks.push({x: explosionX, y: explosionY});
                    
                    // Chance to spawn powerup
                    if (Math.random() < 0.2) {
                        const powerupType = Math.floor(Math.random() * 3);
                        const powerupTile = TILE_TYPES.POWERUP_BOMB + powerupType;
                        // Set powerup after a short delay to show explosion first
                        setTimeout(() => {
                            this.map.setTile(explosionX, explosionY, powerupTile);
                        }, 500);
                    }
                    break; // Stop explosion at block
                }
            }
        });

        // NEW: Check for player damage on all explosion tiles immediately
        const explosionId = `explosion_${bomb.id}_${Date.now()}`;
        explosionTiles.forEach(pos => {
            const playerDamaged = this.damagePlayersAt(pos.x, pos.y, explosionId);
            if (playerDamaged) {
                affectedPlayers.push({x: pos.x, y: pos.y, playerId: playerDamaged.id});
            }
        });
        
        // Clear explosion tiles after 0.5 second (keep existing timing)
        setTimeout(() => {
            explosionTiles.forEach(pos => {
                const currentTile = this.map.getTile(pos.x, pos.y);
                if (currentTile === TILE_TYPES.EXPLOSION) {
                    // Only clear if it's still an explosion (not overwritten by powerup)
                    this.map.setTile(pos.x, pos.y, TILE_TYPES.EMPTY);
                }
            });
        }, 500);
        
        // Notify server about bomb explosion if callback is set
        if (this.onBombExploded) {
            this.onBombExploded(bomb.id, x, y, destroyedBlocks, affectedPlayers);
        }
    }
    
    // Damage players at position (detect affected players for server notification)
    damagePlayersAt(x, y, explosionId = null) {
        // Find affected players but don't damage them here
        // Damage is now processed when server sends bomb_exploded with affectedPlayers
        for (const player of this.players.values()) {
            if (player.x === x && player.y === y && player.isAlive) {
                console.log(`💥 Player ${player.id} affected by explosion at (${x}, ${y}) - will be processed by server data`);
                return player; // Return the player object so it can be used in affectedPlayers
            }
        }
        return null; // No player affected at this position
    }
    
    // NOTE: checkGameEnd() method removed - win detection now handled client-side only
    
    // Move player
    movePlayer(playerId, dx, dy) {
        const player = this.players.get(playerId);
        if (player && player.isAlive && this.gameState === 'playing') {
            return player.move(dx, dy, this.map);
        }
        return false;
    }
    
    // Place bomb for player
    placeBomb(playerId) {
        const player = this.players.get(playerId);
        console.log("state: ", this.gameState);
        if (player && player.isAlive && this.gameState === 'playing') {
            return player.placeBomb(this.map, TILE_TYPES);
        }
        return null;
    }
    
    // Get game state for rendering
    getGameState() {
        return {
            map: this.map.tiles,
            players: Array.from(this.players.values()).map(p => p.toJSON()),
            gameState: this.gameState,
            winner: this.winner ? this.winner.toJSON() : null
        };
    }
}