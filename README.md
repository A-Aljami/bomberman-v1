# 🎮 Bomberman DOM - Real-Time Multiplayer Game

A modern web-based Bomberman game built with vanilla JavaScript, featuring real-time multiplayer gameplay using HTTP + Server-Sent Events.

## ✨ Features

- **Real-time multiplayer** - Multiple players can play simultaneously
- **Shared game maps** - All players see the same randomly generated map
- **Instant updates** - No page refreshes needed, movements appear instantly
- **Clean architecture** - Modular server design with separated concerns
- **Modern web technologies** - Uses HTTP POST + Server-Sent Events for real-time communication

## 🚀 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   node server.js
   ```

3. **Play the game:**
   - Open your browser to `http://localhost:3002/game`
   - Open multiple tabs to test multiplayer
   - Use **WASD** keys to move your player
   - Press **Space** to place bombs

## 🏗️ Architecture

### Server Structure
```
server.js (80 lines) - Main HTTP server
server/
├── config.js - Configuration and MIME types
├── gameState.js - Game state management and map generation
├── apiHandlers.js - HTTP API endpoints and SSE handling
└── fileServer.js - Static file serving utilities
```

### Client Structure
```
game.html - Main game interface
framework/ - Custom DOM framework
game/ - Game logic (map, player, game classes)
css/ - Styling for all pages
```

## 🎯 How It Works

1. **Player Movement**: HTTP POST requests to `/api/player-move`
2. **Real-time Updates**: Server-Sent Events from `/api/events`
3. **Shared Maps**: Generated server-side via `/api/game-map`
4. **Game State**: Synchronized across all connected players

## 🎮 Controls

- **W, A, S, D** - Move player
- **Space** - Place bomb
- **Arrow Keys** - Alternative movement (via UI buttons)

## 📡 API Endpoints

- `GET /api/events` - Server-Sent Events for real-time updates
- `POST /api/player-move` - Send player movement
- `GET /api/game-state` - Get current game state
- `GET /api/game-map` - Get shared game map

## 🛠️ Development

The project uses:
- **Vanilla JavaScript** - No frameworks, pure JS
- **Custom DOM Framework** - Lightweight rendering system
- **Node.js HTTP Server** - Simple, efficient backend
- **Server-Sent Events** - Real-time communication
- **Modular Architecture** - Clean, maintainable code

## 📝 Recent Updates

- ✅ Cleaned up server from 846 lines to 80 lines
- ✅ Removed old WebSocket code
- ✅ Implemented HTTP + SSE real-time system
- ✅ Added shared map generation
- ✅ Removed test bots and unnecessary files
- ✅ Modular server architecture

## 🎲 Game Features

- Random map generation with consistent layouts
- Multiple player support
- Bomb placement and explosions
- Real-time position synchronization
- Visual feedback for movements and actions

---

**Ready to play?** Start the server and visit `http://localhost:3002/game` 🎮