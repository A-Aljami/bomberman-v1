import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { Server } from "socket.io";
import { createServer } from "http";



const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);

const PORT = 3001;
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});


const connectedUsers = new Map();

  
io.on("connection", (socket) => {
  socket.on("join", (username) => {
    const name = username || "Anon";

    // Check if this username is already connected
    if (Array.from(connectedUsers.values()).includes(name)) {
      // Deny connection
      socket.emit("errorMessage", "This username is already connected!");
      return;
    }

    connectedUsers.set(socket.id, name);
    console.log("Connected users:", Array.from(connectedUsers.values()));

    // Send updated list to all clients
    io.emit("userList", Array.from(connectedUsers.values()));
  });

  // Remove user when they disconnect
});


// Enable CORS for development
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  next();
});

// Logging middleware
app.use((req, res, next) => {
  console.log(`Request: ${req.method} ${req.path}`);
  next();
});

// Serve static files from root directory
app.use(express.static(__dirname));

// Route: Serve the start menu page
app.get("/", (req, res) => {
  console.log(`Serving: ${path.join(__dirname, "index.html")}`);
  res.sendFile(path.join(__dirname, "index.html"));
});

// Route: Serve the game page
app.get("/game", (req, res) => {
  console.log(`Serving: ${path.join(__dirname, "game.html")}`);
  res.sendFile(path.join(__dirname, "game.html"));
});

// Route: Handle framework files with automatic .js extension (catch any nested path)
app.get("/framework/*", (req, res) => {
  let frameworkPath = req.params[0]; // This gets everything after /framework/

  // If no extension is provided, assume it's a .js file
  if (!frameworkPath.includes(".")) {
    frameworkPath += ".js";
  }

  const filePath = path.join(__dirname, "framework", frameworkPath);
  console.log(`Serving framework file: ${filePath}`);

  res.sendFile(filePath, (err) => {
    if (err) {
      console.log(`Framework file not found: ${filePath}`);
      res.status(404).send(`
                <html>
                    <head><title>404 Not Found</title></head>
                    <body>
                        <h1>404 Not Found</h1>
                        <p>The requested framework file was not found on this server.</p>
                        <p>Requested: ${filePath}</p>
                        <a href="/">Go to Home</a>
                    </body>
                </html>
            `);
    }
  });
});

// Special route: Handle /game/framework/* paths (redirects to framework)
app.get("/game/framework/*", (req, res) => {
  let frameworkPath = req.params[0];

  // If no extension is provided, assume it's a .js file
  if (!frameworkPath.includes(".")) {
    frameworkPath += ".js";
  }

  const filePath = path.join(__dirname, "framework", frameworkPath);
  console.log(`Serving framework file via /game/framework: ${filePath}`);

  res.sendFile(filePath, (err) => {
    if (err) {
      console.log(`Framework file not found: ${filePath}`);
      res.status(404).send(`
                <html>
                    <head><title>404 Not Found</title></head>
                    <body>
                        <h1>404 Not Found</h1>
                        <p>The requested framework file was not found on this server.</p>
                        <p>Requested: ${filePath}</p>
                        <a href="/">Go to Home</a>
                    </body>
                </html>
            `);
    }
  });
});

// Special route: Handle /game/game/* paths (serves from game directory)
app.get("/game/game/*", (req, res) => {
  let gamePath = req.params[0];

  // If no extension is provided, assume it's a .js file
  if (!gamePath.includes(".")) {
    gamePath += ".js";
  }

  const filePath = path.join(__dirname, "game", gamePath);
  console.log(`Serving game file via /game/game: ${filePath}`);

  res.sendFile(filePath, (err) => {
    if (err) {
      console.log(`Game file not found: ${filePath}`);
      res.status(404).send(`
                <html>
                    <head><title>404 Not Found</title></head>
                    <body>
                        <h1>404 Not Found</h1>
                        <p>The requested game file was not found on this server.</p>
                        <p>Requested: ${filePath}</p>
                        <a href="/">Go to Home</a>
                    </body>
                </html>
            `);
    }
  });
});

// Route: Handle other /game/* files (CSS, images, etc.)
app.get("/game/*", (req, res) => {
  const gamePath = req.params[0]; // This gets everything after /game/
  const filePath = path.join(__dirname, "game", gamePath);
  console.log(`Serving game resource: ${filePath}`);

  res.sendFile(filePath, (err) => {
    if (err) {
      console.log(`Game resource not found: ${filePath}`);
      res.status(404).send(`
                <html>
                    <head><title>404 Not Found</title></head>
                    <body>
                        <h1>404 Not Found</h1>
                        <p>The requested game resource was not found on this server.</p>
                        <p>Requested: ${filePath}</p>
                        <a href="/">Go to Home</a>
                    </body>
                </html>
            `);
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);
  res.status(500).send(`
        <html>
            <head><title>500 Internal Server Error</title></head>
            <body>
                <h1>500 Internal Server Error</h1>
                <p>An error occurred while processing your request.</p>
                <p>Error: ${err.message}</p>
                <a href="/">Go to Home</a>
            </body>
        </html>
    `);
});

// 404 handler for unmatched routes
app.use((req, res) => {
  console.log(`404 - Route not found: ${req.path}`);
  res.status(404).send(`
        <html>
            <head><title>404 Not Found</title></head>
            <body>
                <h1>404 Not Found</h1>
                <p>The requested resource was not found on this server.</p>
                <p>Requested: ${req.path}</p>
                <a href="/">Go to Home</a>
            </body>
        </html>
    `);
});

// Start the server
server.listen(PORT, () => {
  console.log(`🚀 Bomberman Game Server running at http://localhost:${PORT}`);
  console.log(`🏠 Start menu available at http://localhost:${PORT}/`);
  console.log(`🎮 Game page available at http://localhost:${PORT}/game`);
  console.log(
    `🔧 Framework files available at http://localhost:${PORT}/framework`
  );
  console.log(`🎯 Game files available at http://localhost:${PORT}/game`);
  console.log(`\nPress Ctrl+C to stop the server`);
});