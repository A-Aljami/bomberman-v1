import { createElement, render } from "../framework/index.js";
import { customEvents } from "../framework/custom-events.js";
import { ClientChat } from "./chat.js";

export const ClientChats = new ClientChat(null, null, null);

export class LobbySystem {
  constructor() {
    this.ws = null;
    this.playerId = null;
    this.playerName = "";
    this.selectedAvatar = "";
    this.currentLobby = null;
    this.showChat = false;
    this.startTimer = false;
    this.countdown = null;
    this.LiveTimer = null;
    this.counter = 10;
    this.avatars = [
      { id: "player1", src: "./game/players/player1.webp", name: "Player 1" },
      { id: "player2", src: "./game/players/player2.jpg", name: "Player 2" },
      { id: "player3", src: "./game/players/player3.jpg", name: "Player 3" },
      { id: "player4", src: "./game/players/player4.png", name: "Player 4" },
    ];
    this.state = "setup"; // setup, lobby, game

    ClientChats.render = this.render.bind(this);
    ClientChats.lobby = this;
    this.init();
  }

  init() {
    this.render();
    this.setupEventListeners();
  }

  setupEventListeners() {
    customEvents.addListener(document, "keydown", (e) => {
      if (this.state === "game") {
        this.handleGameInput(e);
      }

      if (e.key.toLocaleLowerCase() === "tab") {
        this.showChatPopUp();
      }
      });
  }

  connectWebSocket() {
    this.ws = new WebSocket(`ws://${window.location.host}/ws`);

    this.ws.onopen = () => {
      console.log("WebSocket connected");
      ClientChats.socket = this.ws;
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.handleWebSocketMessage(data);
    };

    this.ws.onclose = () => {
      console.log("WebSocket disconnected");
      setTimeout(() => this.connectWebSocket(), 1000);
    };
  }

  handleWebSocketMessage(data) {
    switch (data.type) {
      case "joined_lobby":
        this.currentLobby = data.lobby;
        this.state = "lobby";
        this.startTimer = data.lobby.startTimer ?? false;
        this.counter = data.lobby.counter ?? 10;
        this.render();
        break;
      case "lobby_update":
        this.currentLobby = data.lobby;
         this.render();
        break;
      case "game_start":
        this.currentLobby = data.lobby;
        this.state = "game";
        this.render();
        // Redirect to game page after a short delay
        setTimeout(() => {
          this.redirectToGame(data.data);
        }, 2000);
        break;
      case "message":
        ClientChats.addMessageToChat(data.data);
        break;
      case "showMessages":
        ClientChats.addMessageToChat(data.data);
        break;
      case "countdown_started":
          this.startTimer = data.lobby.startTimer;
          if(this.startTimer){
            ClientChats.showChat = false;
          }
          this.render();
          break;
      case "countdown_reset":
          this.startTimer = data.lobby.startTimer;
          this.counter = data.lobby.counter;
          this.render();
          break;
      case "countdown_tick":
          this.counter = data.counter.counter;
          this.render();
          break;
      case "error":
        alert(data.message);
        break;
    }
  }

  joinLobby() {


    if (!this.playerName.trim()) {
      alert("Please enter your name");
      return;
    }

    if (!this.selectedAvatar) {
      alert("Please select an avatar");
      return;
    }

    this.playerId =
      "player_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    this.connectWebSocket();

    setTimeout(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        localStorage.setItem(
          "bomberman_lobby",
          JSON.stringify({
            playerId: this.playerId,
            playerName: this.playerName,
            playerAvatar: this.selectedAvatar,
            lobbyId: "lobby1",
            players: [],
          })
        );

        this.ws.send(
          JSON.stringify({
            type: "join_lobby",
            playerId: this.playerId,
            playerName: this.playerName,
            avatar: this.selectedAvatar,
            lobbyId: "lobby1",
            fromlobby: true,
          })
        );

        // Only request messages after joining
        this.ws.send(
          JSON.stringify({
            type: "showMessages",
            lobbyId: "lobby1",
          })
        );
      }
    }, 500);
  }

  leaveLobby() {
    if (this.ws && this.currentLobby) {
      this.ws.send(
        JSON.stringify({
          type: "leave_lobby",
          playerId: this.playerId,
          lobbyId: this.currentLobby.id,
        })
      );
    }

    this.state = "setup";
    this.currentLobby = null;
    this.playerId = null;
    this.startTimer = false;
    this.render();
  }

  toggleReady() {
    if (this.ws && this.currentLobby) {
      const player = this.currentLobby.players.find(
        (p) => p.id === this.playerId
      );
      const newReadyState = !player.ready;

      this.ws.send(
        JSON.stringify({
          type: "player_ready",
          playerId: this.playerId,
          lobbyId: this.currentLobby.id,
          ready: newReadyState,
        })
      );
    }
  }

  startGame() {
    if (this.ws && this.currentLobby) {
      this.ws.send(
        JSON.stringify({
          type: "start_game",
          lobbyId: this.currentLobby.id,
        })
      );
    }
  }

  redirectToGame() {
    // Store lobby info in localStorage for the game to use
    /*
    localStorage.setItem(
      "bomberman_lobby",
      JSON.stringify({
        playerId: this.playerId,
        playerName: this.playerName,
        playerAvatar: this.selectedAvatar,
        lobbyId: this.currentLobby.id,
        players: this.currentLobby.players,
      })
    );
    */

    const updatedPlayers = this.currentLobby.players.map((player) => ({
      ...player,
      ready: true,
    }));

    // Store lobby info in localStorage for the game to use
    localStorage.setItem(
      "bomberman_lobby",
      JSON.stringify({
        playerId: this.playerId,
        playerName: this.playerName,
        playerAvatar: this.selectedAvatar,
        lobbyId: this.currentLobby.id,
        players: updatedPlayers,
      })
    );

        if (sessionStorage.getItem('player_left_game')) {
            sessionStorage.removeItem("player_left_game");

        }

    // Redirect to the game page
    window.location.href = "/game";
  }

  handleGameInput(e) {
    const key = e.key.toLowerCase();

    // Only handle WASD for movement
    if (key === "w" || key === "a" || key === "s" || key === "d") {
      e.preventDefault();
      // Game input handling will be implemented here
      console.log(`Player ${this.playerName} pressed: ${key}`);
    }
  }

  render() {
    const app = document.getElementById("app");

    if (this.state === "setup") {
      render(this.renderSetup(), app);
    } else if (this.state === "lobby") {
      render(this.renderLobby(), app);
    } else if (this.state === "game") {
      render(this.renderGame(), app);
    }
  }

  renderSetup() {
    return createElement("div", { className: "lobby-container" }, [
      createElement("h1", {}, "Join Lobby"),
      createElement("div", { className: "setup-form" }, [
        createElement("div", { className: "form-group" }, [
          createElement("label", {}, "Player Name:"),
          createElement("input", {
            type: "text",
            placeholder: "Enter your name",
            value: this.playerName,
            oninput: (e) => (this.playerName = e.target.value),
            maxlength: 20,
          }),
        ]),
        createElement("div", { className: "form-group" }, [
          createElement("label", {}, "Choose Avatar:"),
          createElement(
            "div",
            { className: "avatar-grid" },
            this.avatars.map((avatar) =>
              createElement(
                "div",
                {
                  className: `avatar-option ${
                    this.selectedAvatar === avatar.id ? "selected" : ""
                  }`,
                  onclick: () => (this.selectedAvatar = avatar.id),
                },
                [
                  createElement("img", { src: avatar.src, alt: avatar.name }),
                  createElement("span", {}, avatar.name),
                ]
              )
            )
          ),
        ]),
        createElement(
          "button",
          {
            className: "join-btn",
            onclick: () => this.joinLobby(),
          },
          "Join Lobby"
        ),
        createElement(
          "button",
          {
            className: "back-btn",
            onclick: () => (window.location.href = "/"),
          },
          "Back to Menu"
        ),
      ]),
    ]);
  }

  showChatPopUp() {
    if (ClientChats != null && !this.startTimer) {
      ClientChats.toggleChat();
    } else {
      console.warn("ClientChat not initialized yet.");
    }
  }

  startCountdown() {
    if (this.startTimer) return;
    
    this.startTimer = true;
    this.currentLobby.status = "Starting...";
    this.render();
    this.counter = 10;

    this.countdown = setInterval(() => {
      if (
        this.currentLobby.players.length <= 2
      ) {
        if (this.LiveTimer) clearTimeout(this.LiveTimer);
        clearInterval(this.countdown);
        this.counter = 10;
        this.startTimer = false;
        this.currentLobby.status = "Waiting for players...";
        this.render();
        return;
      }

      this.counter -= 1;
      this.render();

      if (this.counter <= 0 && this.startTimer) {
        clearInterval(this.countdown);
        this.startTimer = false;
           this.ws.send(
             JSON.stringify({
               type: "player_ready",
               playerId: this.playerId,
               lobbyId: this.currentLobby.id,
               ready: true,
             })
           );
        this.startGame();
      }
    }, 1000);
  }

  renderLobby() {
    if (!this.currentLobby) return createElement("div", {}, "Loading...");

  
    localStorage.setItem(
      "bomberman_lobby",
      JSON.stringify({
        playerId: this.playerId,
        playerName: this.playerName,
        playerAvatar: this.selectedAvatar,
        lobbyId: this.currentLobby.id,
        players: this.currentLobby.players,
      })
    );

    const player = this.currentLobby.players.find(
      (p) => p.id === this.playerId
    );
    const canStart =
      this.currentLobby.players.length >= 2 &&
      this.currentLobby.players.every((p) => p.ready);

    return createElement("div", { className: "lobby-container" }, [
      createElement("h1", {}, `Lobby: ${this.currentLobby.name}`),
      createElement("div", { className: "lobby-info" }, [
        createElement(
          "p",
          {},
          `Players: ${this.currentLobby.players.length}/${this.currentLobby.maxPlayers}`
        ),
        this.startTimer
          ? createElement("p", {}, `Starting game in: ${this.counter}`)
          : null,
        createElement(
          "p",
          {},
          `Status: ${
            !this.startTimer ? this.currentLobby.status : "Starting..."
          }`
        ),
      ]),
      createElement("div", { className: "players-list" }, [
        createElement("h3", {}, "Players:"),
        ...this.currentLobby.players.map((p) =>
          createElement("div", { className: "player-item" }, [
            createElement("img", {
              src: this.avatars.find((a) => a.id === p.avatar)?.src,
              alt: p.name,
            }),
            createElement("span", { className: "player-name" }, p.name),
            createElement(
              "span",
              { className: `ready-status ${p.ready ? "ready" : "not-ready"}` },
              p.ready ? "Ready" : "Not Ready"
            ),
          ])
        ),
      ]),
      createElement(
        "div",
        { className: "lobby-actions" },
        [
          createElement(
            "button",
            {
              className: `ready-btn ${player?.ready ? "ready" : ""}`,
              onclick: () => this.toggleReady(),
            },
            player?.ready ? "Not Ready" : "Ready"
          ),
          canStart
            ? createElement(
                "button",
                {
                  className: "start-btn",
                  onclick: () => this.startGame(),
                },
                "Start Game"
              )
            : null,
          createElement(
            "button",
            {
              className: this.startTimer ? "back-btn" : "join-btn",
              onclick: () => {
                this.showChatPopUp();
              },
            },
            "Chats"
          ),
          createElement(
            "button",
            {
              className: "leave-btn",
              onclick: () => this.leaveLobby(),
            },
            "Leave Lobby"
          ),
        ].filter(Boolean)
      ),
      createElement(
        "span",
        {
          className: `h3`,
        },
        "HINT: PRESS TAB TO SEE CHAT"
      ),
      ClientChats.renderChatPopup(),
    ]);
  }

  renderGame() {
    return createElement("div", { className: "game-container" }, [
      createElement("h1", {}, "Game Started!"),
      createElement("p", {}, `Welcome ${this.playerName}! Use WASD to move.`),
      createElement("div", { className: "game-info" }, [
        createElement(
          "p",
          {},
          `Players in game: ${this.currentLobby.players
            .map((p) => p.name)
            .join(", ")}`
        ),
      ]),
      createElement(
        "button",
        {
          className: "back-btn",
          onclick: () => this.leaveLobby(),
        },
        "Back to Lobby"
      ),
    ]);
  }
}

export const lobby  = new LobbySystem();
window.ClientChats = ClientChats;