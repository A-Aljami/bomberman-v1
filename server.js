import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = 3001;

// MIME types
const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.mp4': 'video/mp4',
    '.woff': 'application/font-woff',
    '.ttf': 'application/font-ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.otf': 'application/font-otf',
    '.wasm': 'application/wasm'
};

const server = http.createServer((req, res) => {
    // Parse URL
    const url = new URL(req.url, `http://${req.headers.host}`);
    let pathname = url.pathname;

    console.log(`Request: ${req.method} ${pathname}`);

    // Handle different routes
    let filePath;
    if (pathname === '/') {
        // Serve the start menu page
        filePath = path.join(__dirname, 'index.html');
    } else if (pathname === '/game') {
        // Serve the game page
        filePath = path.join(__dirname, 'game.html');
    } else if (pathname.startsWith('/framework')) {
        // Handle framework files with proper .js extension
        let frameworkPath = pathname.replace('/framework/', '');

        // If no extension is provided, assume it's a .js file
        if (!frameworkPath.includes('.')) {
            frameworkPath += '.js';
        }

        filePath = path.join(__dirname, 'framework', frameworkPath);
    } else if (pathname.startsWith('/game')) {
        // Handle game files with proper .js extension
        let gamePath = pathname.replace('/game/', '');

        // If no extension is provided, assume it's a .js file
        if (!gamePath.includes('.')) {
            gamePath += '.js';
        }

        filePath = path.join(__dirname, 'game', gamePath);
    } else if (pathname.startsWith('/game/players')) {
        // Handle player image files
        let playerPath = pathname.replace('/game/players/', '');
        filePath = path.join(__dirname, 'game', 'players', playerPath);
    } else {
        // For other files, try to serve from root directory
        filePath = path.join(__dirname, pathname);
    }

    console.log(`Serving file: ${filePath}`);
    serveFile(filePath, res);
});

function serveFile(filePath, res) {
    // Check if file exists
    fs.access(filePath, fs.constants.F_OK, (err) => {
        if (err) {
            console.log(`File not found: ${filePath}`);
            // File not found
            res.writeHead(404, { 'Content-Type': 'text/html' });
            res.end(`
                <html>
                    <head><title>404 Not Found</title></head>
                    <body>
                        <h1>404 Not Found</h1>
                        <p>The requested file was not found on this server.</p>
                        <p>Requested: ${filePath}</p>
                        <a href="/">Go to Home</a>
                    </body>
                </html>
            `);
            return;
        }

        // Get file extension
        const ext = path.extname(filePath);
        const contentType = mimeTypes[ext] || 'application/octet-stream';

        // Read and serve file
        fs.readFile(filePath, (err, data) => {
            if (err) {
                console.log(`Error reading file: ${filePath}`, err.message);
                res.writeHead(500, { 'Content-Type': 'text/html' });
                res.end(`
                    <html>
                        <head><title>500 Internal Server Error</title></head>
                        <body>
                            <h1>500 Internal Server Error</h1>
                            <p>An error occurred while serving the file.</p>
                            <p>Error: ${err.message}</p>
                        </body>
                    </html>
                `);
                return;
            }

            console.log(`Serving: ${filePath} (${contentType})`);
            // Set CORS headers for development
            res.writeHead(200, {
                'Content-Type': contentType,
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type'
            });
            res.end(data);
        });
    });
}

server.listen(PORT, () => {
    console.log(`🚀 Bomberman Game Server running at http://localhost:${PORT}`);
    console.log(`🏠 Start menu available at http://localhost:${PORT}/`);
    console.log(`🎮 Game page available at http://localhost:${PORT}/game`);
    console.log(`🔧 Framework files available at http://localhost:${PORT}/framework`);
    console.log(`🎯 Game files available at http://localhost:${PORT}/game`);
    console.log(`\nPress Ctrl+C to stop the server`);
}); 