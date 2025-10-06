// Tile types as constants for performance
export const TILE_TYPES = {
    EMPTY: 0,
    WALL: 1,
    BLOCK: 2,
    BOMB: 3,
    EXPLOSION: 4,
    POWERUP_BOMB: 5,
    POWERUP_FLAME: 6,
    POWERUP_SPEED: 7,
    PLAYER1: 8,    // Player 1 tile
    PLAYER2: 9,     // Player 2 tile
    PLAYER3: 10,   // Player 3 tile (bottom-left)
    PLAYER4: 11    // Player 4 tile (bottom-right)
};

// Basic 2D array map class
export class GameMap {
  constructor(width = 15, height = 13, generateMap = true) {
    this.width = width;
    this.height = height;
    this.tiles = [];
    this.players = new Map(); // playerId -> {x, y, lives, powerups}
    this.bombs = new Map(); // bombId -> {x, y, timer, owner, range}

    if (generateMap) {
      this.initMap();
    } else {
      // Create empty 2D array without generating walls/blocks
      for (let y = 0; y < this.height; y++) {
        this.tiles[y] = [];
        for (let x = 0; x < this.width; x++) {
          this.tiles[y][x] = TILE_TYPES.EMPTY;
        }
      }
    }
  }

  // Initialize the 2D array
  initMap() {
    // Create 2D array filled with empty tiles
    for (let y = 0; y < this.height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.width; x++) {
        this.tiles[y][x] = TILE_TYPES.EMPTY;
      }
    }

    this.generateWalls();
    this.generateBlocks();
  }

  // Generate permanent walls around the map
  generateWalls() {
    // Top and bottom walls
    for (let x = 0; x < this.width; x++) {
      this.tiles[0][x] = TILE_TYPES.WALL;
      this.tiles[this.height - 1][x] = TILE_TYPES.WALL;
    }

    // Left and right walls
    for (let y = 0; y < this.height; y++) {
      this.tiles[y][0] = TILE_TYPES.WALL;
      this.tiles[y][this.width - 1] = TILE_TYPES.WALL;
    }

    // Internal grid pattern - indestructible walls at even coordinates
    for (let y = 2; y < this.height - 2; y += 2) {
      for (let x = 2; x < this.width - 2; x += 2) {
        this.tiles[y][x] = TILE_TYPES.WALL;
      }
    }
  }

  // Generate random blocks (destructible)
  generateBlocks() {
    for (let y = 1; y < this.height - 1; y++) {
      for (let x = 1; x < this.width - 1; x++) {
        // Skip corner blocks where players start
        //we skip them so the player has space to destroy blocks if there is no path
        if (this.isCornerPosition(x, y) || this.isCornerBlock(x, y)) {
          continue;
        }

        // 40% chance to place a block
        if (Math.random() < 0.4) {
          this.tiles[y][x] = TILE_TYPES.BLOCK;
        }
      }
    }
  }

  // Check if position is a corner (player starting position)
  isCornerPosition(x, y) {
    const corners = [
      { x: 1, y: 1 }, // Top-left
      { x: this.width - 2, y: 1 }, // Top-right
      { x: 1, y: this.height - 2 }, // Bottom-left
      { x: this.width - 2, y: this.height - 2 }, // Bottom-right
    ];

    return corners.some((corner) => corner.x === x && corner.y === y);
  }
  // Check if position is in the corner area (player starting area)
  isInCornerArea(x, y) {
    // Top-left corner area (2x2 area around spawn point)
    if (x <= 2 && y <= 2) {
      return true;
    }

    // Top-right corner area (2x2 area around spawn point)
    if (x >= this.width - 3 && y <= 2) {
      return true;
    }

    // Bottom-left corner area (2x2 area around spawn point)
    if (x <= 2 && y >= this.height - 3) {
      return true;
    }

    // Bottom-right corner area (2x2 area around spawn point)
    if (x >= this.width - 3 && y >= this.height - 3) {
      return true;
    }

    return false;
  }

  isCornerBlock(x, y) {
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

  // Check if position is within map boundaries
  isWithinBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  // Add a player to the map
  addPlayer(playerId, x, y, nickname = `Player ${playerId}`) {
    // Validate that the position is within bounds and walkable
    if (!this.isWithinBounds(x, y) || !this.isWalkable(x, y)) {
      console.warn(
        `Invalid spawn position for player ${playerId}: (${x}, ${y})`
      );
      return null;
    }

    const player = {
      id: playerId,
      x: x,
      y: y,
      nickname: nickname,
      lives: 3,
      powerups: {
        bombs: 1,
        flames: 1,
        speed: 1,
      },
      isAlive: true,
    };

    this.players.set(playerId, player);

    // Do not modify the tile grid for players – keep players separate
    // Rendering will overlay player sprites based on game.players positions

    return player;
  }

  // Move a player
  movePlayer(playerId, dx, dy) {
    const player = this.players.get(playerId);
    if (!player || !player.isAlive) {
      return false;
    }

    const speed = player.powerups.speed;
    let totalMoved = false;
    let newX = player.x;
    let newY = player.y;

    // Move multiple steps based on speed powerup
    for (let step = 0; step < speed; step++) {
      const nextX = newX + dx;
      const nextY = newY + dy;

      // Check if new position is within bounds and walkable
      if (this.isWithinBounds(nextX, nextY) && this.isWalkable(nextX, nextY)) {
        const tile = this.getTile(newX, newY);

        // Check for powerups and collect them
        if (tile === TILE_TYPES.POWERUP_SPEED) {
        if (player.powerups.speed==1) player.powerups.speed += 1;
          this.setTile(newX, newY, TILE_TYPES.EMPTY);
          console.log(
            `Player ${playerId} collected speed powerup! Speed: ${player.powerups.speed}`
          );
          setTimeout(() => (player.powerups.speed -= 1), 20000);
        } else if (tile === TILE_TYPES.POWERUP_BOMB) {
          // Update the map's player object
          player.powerups.bombs++;
          this.setTile(newX, newY, TILE_TYPES.EMPTY);

          // Update the game's Player instance if it exists
          if (window.game && window.game.players) {
            const gamePlayer = window.game.players.get(playerId);
            if (gamePlayer) {
              gamePlayer.powerups.bombs++;
              setTimeout(() => {
                gamePlayer.powerups.bombs = Math.max(1, gamePlayer.powerups.bombs - 1);
                console.log(`Bomb powerup expired for player ${playerId}. New bomb limit: ${gamePlayer.powerups.bombs}`);
              }, 20000);
            }
          }

          console.log(
            `Player ${playerId} collected bomb powerup! Bombs: ${player.powerups.bombs}`
          );
        } else if (tile === TILE_TYPES.POWERUP_FLAME) {
          // Set flame range to 3 blocks (instead of incrementing)
          player.powerups.flames = 3;
          this.setTile(newX, newY, TILE_TYPES.EMPTY);

          // Update the game's Player instance if it exists
          if (window.game && window.game.players) {
            const gamePlayer = window.game.players.get(playerId);
            if (gamePlayer) {
              gamePlayer.powerups.flames = 3;
              console.log(`Flame powerup applied to game player ${playerId}. Range: ${gamePlayer.powerups.flames}`);
              
              // Add temporary duration (20 seconds like other powerups)
              setTimeout(() => {
                gamePlayer.powerups.flames = Math.max(1, gamePlayer.powerups.flames - 2); // Reset to 1
                player.powerups.flames = Math.max(1, player.powerups.flames - 2); // Reset map player too
                console.log(`Flame powerup expired for player ${playerId}. New flame range: ${gamePlayer.powerups.flames}`);
              }, 20000);
            }
          }

          console.log(
            `Player ${playerId} collected flame powerup! Flame range: ${player.powerups.flames} blocks`
          );
        
        }

        // Update tracking position
        newX = nextX;
        newY = nextY;
        totalMoved = true;
      } else {
        // Stop moving if we hit an obstacle
        break;
      }
    }

    // Only update player position after all steps are calculated
    if (totalMoved) {
      player.x = newX;
      player.y = newY;
    }

    return totalMoved;
  }

  // Get player position
  getPlayerPosition(playerId) {
    const player = this.players.get(playerId);
    return player ? { x: player.x, y: player.y } : null;
  }

  // Get all players
  getPlayers() {
    return Array.from(this.players.values());
  }

  // Check if a position has a player
  hasPlayerAt(x, y) {
    const tile = this.getTile(x, y);
    return (
      tile === TILE_TYPES.PLAYER1 ||
      tile === TILE_TYPES.PLAYER2 ||
      tile === TILE_TYPES.PLAYER3 ||
      tile === TILE_TYPES.PLAYER4
    ); 
  }

  // Get player at position
  getPlayerAt(x, y) {
    const tile = this.getTile(x, y);
    if (tile === TILE_TYPES.PLAYER1) {
      return this.players.get("player1");
    } else if (tile === TILE_TYPES.PLAYER2) {
      return this.players.get("player2");
    }
    return null;
  }

  // Get tile at position
  getTile(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return TILE_TYPES.WALL; // Out of bounds = wall
    }
    return this.tiles[y][x];
  }

  // Set tile at position
  setTile(x, y, tileType) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return false; // Out of bounds
    }
    this.tiles[y][x] = tileType;
    return true;
  }

  // Check if position is walkable
  isWalkable(x, y) {
    // First check if position is within bounds
    if (!this.isWithinBounds(x, y)) {
      return false;
    }

    const tile = this.getTile(x, y);
    
    // Check if there's a bomb at this position
    let hasBomb = false;
    for (const [_, bomb] of this.bombs) {
      if (bomb.x === x && bomb.y === y) {
        hasBomb = true;
        break;
      }
    }
    
    return (
      (tile === TILE_TYPES.EMPTY && !hasBomb) ||
      tile === TILE_TYPES.POWERUP_BOMB ||
      tile === TILE_TYPES.POWERUP_FLAME ||
      tile === TILE_TYPES.POWERUP_SPEED
    );
  }

  // Get map as string for debugging
  toString() {
    let result = "";
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        result += this.tiles[y][x];
      }
      result += "\n";
    }
    return result;
  }
} 