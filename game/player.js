export class Player {
    constructor(id, x, y, nickname = `Player ${id}`) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.nickname = nickname;
        this.lives = 3;
        this.powerups = {
            bombs: 1,      // Number of bombs that can be placed
            flames: 1,     // Explosion range
            speed: 1       // Movement speed multiplier
        };
        this.activeBombs = 0;  // Track currently active bombs
        this.isAlive = true;
    }
    
    // Move player if position is walkable
    move(dx, dy, gameMap) {
        const newX = this.x + dx;
        const newY = this.y + dy;
        
        if (gameMap.isWalkable(newX, newY)) {
            this.x = newX;
            this.y = newY;
            return true;
        }
        return false;
    }
    
    // Place a bomb
    placeBomb(gameMap, TILE_TYPES) {
        // Check if player has remaining bombs
        if (this.activeBombs < this.powerups.bombs) {
            const bombId = `bomb_${this.id}_${Date.now()}`;
            const bomb = {
                id: bombId,
                x: this.x,
                y: this.y,
                owner: this.id,
                timer: 1500, 
                range: this.powerups.flames
            };
            
            this.activeBombs++; 
            console.log(`Player ${this.id} placed bomb (${this.activeBombs}/${this.powerups.bombs} active)`);
            
            // Set up timer to decrement active bombs count
            setTimeout(() => {
                this.activeBombs = Math.max(0, this.activeBombs - 1);
            }, 1500);
            
            gameMap.bombs.set(bombId, bomb);
            gameMap.setTile(this.x, this.y, TILE_TYPES.BOMB);
            return bombId;
        }
        console.log(`Player ${this.id} cannot place more bombs (${this.activeBombs}/${this.powerups.bombs} active)`);
        return null;
    }
    
    // Take damage
    takeDamage() {
        //this.lives--;
        console.log(`Player ${this.id} took damage! Lives: ${this.lives}`);
        
        // Player dies when lives reach 0 (not less than 0)
        if (this.lives <= 0) {
            this.lives = 0; // Ensure lives don't go negative
            this.isAlive = false;
            console.log(`💀 Player ${this.id} has been eliminated!`);
        }
        
        // Trigger damage feedback if this is called from game context
        if (typeof window !== 'undefined' && window.showPlayerDamageFeedback) {
            window.showPlayerDamageFeedback(this.id);
        }
        
        return this.isAlive;
    }
    
    // Collect powerup
    collectPowerup(type) {
        switch (type) {
            case 'bomb':
                this.powerups.bombs++;
                break;
            case 'flame':
                // Set flame range to 3 blocks (instead of incrementing)
                this.powerups.flames = 3;
                console.log(`Player ${this.id} collected flame powerup! Range set to ${this.powerups.flames} blocks`);
                
                // Add temporary duration (20 seconds)
                setTimeout(() => {
                    this.powerups.flames = Math.max(1, this.powerups.flames - 2); // Reset to 1
                    console.log(`Flame powerup expired for player ${this.id}. Range reset to ${this.powerups.flames}`);
                }, 20000);
                break;
            case 'speed':
                this.powerups.speed++;
                break;
        }
    }
    
    // Get player data for serialization
    toJSON() {
        return {
            id: this.id,
            x: this.x,
            y: this.y,
            nickname: this.nickname,
            lives: this.lives,
            powerups: this.powerups,
            isAlive: this.isAlive
        };
    }
}