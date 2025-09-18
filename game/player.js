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
        if (this.powerups.bombs > 0) {
            const bombId = `bomb_${this.id}_${Date.now()}`;
            const bomb = {
                id: bombId,
                x: this.x,
                y: this.y,
                owner: this.id,
                timer: 3000, // 3 seconds
                range: this.powerups.flames
            };
            
            gameMap.bombs.set(bombId, bomb);
            gameMap.setTile(this.x, this.y, TILE_TYPES.BOMB);
            return bombId;
        }
        return null;
    }
    
    // Take damage
    takeDamage() {
        this.lives--;
        console.log(`Player ${this.id} took damage! Lives: ${this.lives}`);
        
        if (this.lives <= 0) {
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
                this.powerups.flames++;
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