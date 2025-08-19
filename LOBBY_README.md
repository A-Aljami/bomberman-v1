# Bomberman Lobby System

## Overview
The lobby system allows multiple players to join a game room before starting the actual Bomberman game. Each player can enter their name, choose an avatar, and join the lobby.

## How It Works

### 1. Start Menu
- Click "Play" to go to the lobby instead of directly to the game

### 2. Lobby Setup
- **Enter Player Name**: Choose a unique name for yourself
- **Select Avatar**: Pick from 4 available character avatars
- **Join Lobby**: Click to join the main lobby

### 3. Lobby Room
- **Player List**: See all players who have joined
- **Ready Status**: Each player can mark themselves as "Ready"
- **Start Game**: Once all players are ready, the game can start

### 4. Game Start
- When the game starts, all players are automatically redirected to the game page
- Each player only has **WASD controls** (no arrow keys)
- Players are positioned in different corners based on lobby order

## Multiplayer Features

- **Real-time Updates**: Players see each other join/leave in real-time
- **Ready System**: All players must be ready before starting
- **Player Limits**: Maximum 4 players per lobby
- **Cross-browser**: Works across different browser windows/tabs

## Technical Details

- **WebSocket Communication**: Real-time lobby updates
- **Local Storage**: Player info is stored for the game session
- **Dynamic Player Creation**: Game automatically creates players based on lobby data
- **Single Control Scheme**: Only WASD movement for all players

## Usage

1. **Start the server**: `node server.js`
2. **Open multiple browser windows** to `http://localhost:3001/`
3. **Join the lobby** from each window with different names/avatars
4. **Mark all players as ready**
5. **Start the game** when everyone is ready
6. **Play with WASD controls** in each window

## File Structure

- `lobby.html` - Lobby page with player setup and room
- `lobby.css` - Styling for the lobby system
- `server.js` - WebSocket server for real-time communication
- `game.html` - Updated game page that reads lobby data
- `package.json` - WebSocket dependency

## Controls

- **W** - Move up
- **A** - Move left  
- **S** - Move down
- **D** - Move right
- **Spacebar** - Place bomb

Each player only controls their own character with WASD keys.
