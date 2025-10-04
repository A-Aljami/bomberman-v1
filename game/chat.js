import { createElement } from "../framework/index.js";

export class ClientChat {
  constructor(socket, render = null, lobby) {
    this.socket = socket;
    this.render = render;
    this.lobby = lobby;
    this.showChat = false;
    this.messages = []; // store messages in order
    this.lobbyInfo = JSON.parse(localStorage.getItem("bomberman_lobby"));
  }

  // Add new message and re-render chat
  addMessageToChat(message) {
    this.messages = (message);
    if (this.render) this.render();
    setTimeout(() => {
      const container = document.getElementById("chat_messages_container");
      if (container) container.scrollTop = container.scrollHeight;
    }, 0);
  }

  getShowChat(){
    return this.showChat;
  }

  renderChatPopup() {
    if (!this.showChat) return null;

    const messagesElements = this.messages.length
      ? this.messages.map((msg) =>
          createElement(
            "p",
            {
              style: `
                margin: 6px 8px;
                color: #fff;
                background: rgba(255,255,255,0.15);
                border-radius: 8px;
                padding: 8px 12px;
                font-size: 14px;
                line-height: 1.4;
                text-align: left;
                transition: background 0.2s ease;
                word-break: break-word;
                &:hover {
                  background: rgba(255,255,255,0.25);
                }
              `,
            },
            [
              createElement(
                "span",
                {
                  style: `
                    font-weight: 600;
                    color: ${
                      this.lobbyInfo.playerName === msg.playerName
                        ? "#4CAF50 "
                        : "red"
                    };
                    margin-right: 8px;
                  `,
                },
                `${msg.playerName}:`
              ),
              createElement(
                "span",
                {
                  style: `
                    color: #e0e0e0;
                  `,
                },
                msg.message
              ),
            ]
          )
        )
      : [
          createElement(
            "p",
            {
              style: `
                color: #aaa;
                font-style: italic;
                font-size: 14px;
                text-align: center;
                margin: 12px 0;
              `,
            },
            "Welcome to chat!"
          ),
        ];

    return createElement("div", {}, [
      // Overlay
      createElement("div", {
        style:
          "position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.7); z-index: 999;",
        onclick: () => this.toggleChat(),
      }),
      // Chat box
      createElement(
        "div",
        {
          style:
            "position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 300px; height: 400px; background: rgba(0,0,0,0.9); border: 2px solid #555; border-radius: 8px; color: #fff; z-index: 1000; display: flex; flex-direction: column; width:70%; height:70%",
        },
        [
          // Header
          createElement(
            "div",
            {
              style:
                "padding: 8px 12px; background: #333; border-bottom: 1px solid #555; display: flex; justify-content: space-between; align-items: center;",
            },
            [
              createElement("span", {}, "Chat"),
              createElement(
                "button",
                {
                  style:
                    "background: #666; border: none; color: #fff; padding: 4px 8px; cursor: pointer; display:none;",
                  onclick: () => this.toggleChat(),
                },
                "X"
              ),
            ]
          ),
          // Messages area
          createElement(
            "div",
            {
              id: "chat_messages_container",
              style:
                "flex: 1; padding: 8px; overflow-y: auto; font-size: 12px;",
            },
            messagesElements
          ),
          // Input
          createElement(
            "div",
            {
              style: "display: flex; border-top: 1px solid #555; padding: 8px;",
            },
            [
              createElement("input", {
                type: "text",
                id: "message_box",
                style: `   flex: 1;
                            padding: 12px 10px;   
                            font-size: 14px;      
                            background: #333;
                            border: none;
                            color: #fff;
                            outline: none;`,
                placeholder: "Type message...",
              }),
              createElement(
                "button",
                {
                  style:
                    "padding: 8px 12px; background: #4CAF50; border: none; color: #fff; cursor: pointer; margin-left: 8px;",
                  onclick: () => {
                        this.lobbyInfo = JSON.parse(
                          localStorage.getItem("bomberman_lobby")
                        );

                    const msg = document
                      .getElementById("message_box")
                      .value.trim();
                    if (!msg) return;
                    this.socket.send(
                      JSON.stringify({
                        type: "message",
                        lobbyId: this.lobbyInfo.lobbyId ,
                        playerID: this.lobbyInfo.playerId,
                        playerName: this.lobbyInfo.playerName,
                        message: msg,
                        time: Date.now(),
                      })
                    );
                    document.getElementById("message_box").value = "";
                  },
                },
                "Send"
              ),
            ]
          ),
        ]
      ),
    ]);
  }

  toggleChat() {
    this.showChat = !this.showChat;
    console.log("Chat toggled, showChat:", this.lobbyInfo);
      const stored = localStorage.getItem("bomberman_lobby");
      this.lobbyInfo = stored ? JSON.parse(stored) : null;

      console.log("Chat toggled, showChat:", this.showChat);

      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(
          JSON.stringify({
            type: "showMessages",
            lobbyId: "lobby1",
          })
        );
      }
    if (this.render) this.render();
  }
}

