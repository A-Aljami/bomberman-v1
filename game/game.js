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
        this.needsVisualUpdate = false; // Flag to indicate if visual update is needed
        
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
        if(this.players.size>0)this.checkGameEnd();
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
        const explosionTiles = [{x, y}];
        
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
                            if (this.map.getTile(explosionX, explosionY) === TILE_TYPES.EMPTY) {
                                this.map.setTile(explosionX, explosionY, powerupTiles[powerupType]);
                            }
                        }, 600);
                    }
                    break; // Stop explosion at block
                }
            }
        });

        // CRITICAL: Use bomb.id for explosion ID to ensure consistency
        const explosionId = `explosion_${bomb.id}`;
        console.log(`💥 Creating explosion with ID: ${explosionId}`);
        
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
                    this.map.setTile(pos.x, pos.y, TILE_TYPES.EMPTY);
                }
            });
        }, 500);
        
        // Notify server about bomb explosion if callback is set
        if (this.onBombExploded) {
            this.onBombExploded(bomb.id, x, y, destroyedBlocks, affectedPlayers);
        }
    }
    
    // Damage players at position
    damagePlayersAt(x, y, explosionId = null) {
        for (const player of this.players.values()) {
            if (player.x === x && player.y === y && player.isAlive) {
                // NEW: Prevent multiple damage from same explosion
                if (explosionId) {
                    if (!player.lastExplosionId) {
                        player.lastExplosionId = new Set();
                    }
                    
                    // Skip if already damaged by this explosion
                    if (player.lastExplosionId.has(explosionId)) {
                        continue;
                    }
                    
                    // Mark this explosion as processed
                    player.lastExplosionId.add(explosionId);
                    
                    // Clean up old explosion IDs (keep only last 10)
                    if (player.lastExplosionId.size > 10) {
                        const oldIds = Array.from(player.lastExplosionId).slice(0, -10);
                        oldIds.forEach(id => player.lastExplosionId.delete(id));
                    }
                }
                
                // Apply damage
                const wasAlive = player.takeDamage();
                console.log(`💀 Player ${player.id} took damage! Lives remaining: ${player.lives}`);
                
                // NEW: Trigger immediate feedback for current player in browser context
                if (typeof window !== 'undefined' && window.currentPlayerId === player.id) {
                    setTimeout(() => {
                        if (window.showPlayerDamageFeedback) {
                            window.showPlayerDamageFeedback(player.id);
                        }
                    }, 50); // Slight delay to ensure UI updates
                }
                
                // Check if game should end after player takes damage
                this.checkGameEnd();
                
                return player; // Return the damaged player
            }
        }
        return null; // No player was damaged
    }
    
    // Check if game should end
    checkGameEnd() {
        const alivePlayers = Array.from(this.players.values()).filter(p => p.isAlive);
        console.log(`🎮 Game End Check: ${alivePlayers.length} alive players`);
        
        // Game ends when 0 or 1 player remains alive
        if (alivePlayers.length <= 1) {
            this.gameState = 'finished';
            this.winner = alivePlayers.length === 1 ? alivePlayers[0] : null;
            
            console.log(`🏁 Game finished! Winner:`, this.winner ? this.winner.id : 'No winner');
            
            // Trigger end game UI
            if (typeof window !== 'undefined' && window.showEndGame) {
                window.showEndGame(this.winner);
            }
        }
    }
    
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