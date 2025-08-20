// Main Bomberman Game Server - Clean and Modular
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Import our modules
import { PORT } from './server/config.js';
import { handlePlayerMoveHTTP, handleGameStateHTTP, handleGameMapHTTP, handleSSE } from './server/apiHandlers.js';
import { serveFile } from './server/fileServer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create HTTP server
const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = url.pathname;

    console.log(`Request: ${req.method} ${pathname}`);

    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        res.writeHead(200, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end();
        return;
    }

    // API Routes
    if (pathname === '/api/player-move' && req.method === 'POST') {
        handlePlayerMoveHTTP(req, res);
        return;
    }
    
    if (pathname === '/api/game-state' && req.method === 'GET') {
        handleGameStateHTTP(req, res);
        return;
    }
    
    if (pathname === '/api/events') {
        handleSSE(req, res);
        return;
    }
    
    if (pathname === '/api/game-map' && req.method === 'GET') {
        handleGameMapHTTP(req, res);
        return;
    }

    // Static file routes
    let filePath;
    
    if (pathname === '/' || pathname === '/index') {
        filePath = path.join(__dirname, 'index.html');
    } else if (pathname === '/lobby') {
        filePath = path.join(__dirname, 'lobby.html');
    } else if (pathname === '/game') {
        filePath = path.join(__dirname, 'game.html');

    } else if (pathname.startsWith('/framework')) {
        // Handle framework files with proper .js extension
        let frameworkPath = pathname.replace('/framework/', '');

        // If no extension is provided, assume it's a .js file
        if (!frameworkPath.includes('.')) {
            frameworkPath += '.js';
        }

        filePath = path.join(__dirname, 'framework', frameworkPath);
    } else if (pathname.startsWith('/game/')) {
        // Handle game files
        filePath = path.join(__dirname, pathname);
    } else if (pathname.startsWith('/css/')) {
        // Handle CSS files
        filePath = path.join(__dirname, pathname);
    } else {
        // Try to serve as static file
        filePath = path.join(__dirname, pathname);
    }

    // Serve the file
    console.log(`Serving file: ${filePath}`);
    serveFile(filePath, res);
});

// Start server
server.listen(PORT, () => {
    console.log(`🚀 Bomberman Game Server running at http://localhost:${PORT}`);
    console.log(`🏠 Start menu available at http://localhost:${PORT}/`);
    console.log(`🎮 Lobby page available at http://localhost:${PORT}/lobby`);
    console.log(`🎮 Game page available at http://localhost:${PORT}/game`);

    console.log(`🗺️  API: Shared game map at http://localhost:${PORT}/api/game-map`);
    console.log(`\n⚡ REAL-TIME MULTIPLAYER TEST:`);
    console.log(`   1. Visit http://localhost:${PORT}/game`);
    console.log(`   2. Open multiple browser tabs`);
    console.log(`   3. Use WASD keys - see instant updates!`);
    console.log(`   4. All players see the same randomly generated map`);
    console.log(`   5. No page refreshes needed - uses HTTP + Server-Sent Events`);
    console.log(`\n📡 Server uses HTTP POST for moves + SSE for real-time updates`);
});
