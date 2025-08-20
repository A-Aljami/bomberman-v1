// Static file serving utilities
import fs from 'fs';
import path from 'path';
import { mimeTypes } from './config.js';

// Serve static files
export function serveFile(filePath, res) {
    fs.readFile(filePath, (err, data) => {
        if (err) {
            console.error('Error reading file:', err);
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('404 Not Found');
            return;
        }

        const ext = path.extname(filePath);
        const mimeType = mimeTypes[ext] || 'application/octet-stream';

        console.log(`Serving: ${filePath} (${mimeType})`);
        res.writeHead(200, { 'Content-Type': mimeType });
        res.end(data);
    });
}
