# Nova AI — Local Ollama Chatbot with FastAPI

A simple, beginner-friendly personal AI chatbot built with **FastAPI**, **Ollama** (`llama3.2:1b`), and vanilla **HTML / CSS / JavaScript**.  
Conversations are remembered across turns and saved locally in a `chats.json` file so you can view and continue past chats from the sidebar.

---

## Features

- **Local AI chat** powered by [Ollama](https://ollama.com/) (`llama3.2:1b`) — runs privately on your machine.
- **Conversation memory** — sends the conversation history with each request so the model remembers context.
- **Saved chat history (`chats.json`)** — persists conversations on disk and lists them under **RECENT CHATS** in the sidebar.
- **Clean web UI** (`templates/index.html`, `static/style.css`, `static/style.js`):
  - **New conversation** & **Clear conversation** buttons
  - **AI Assistant** / **Explore AI** workspace tabs with clickable starter prompt cards
  - Auto-resizing message input with `1000`-character counter (`Enter` to send, `Shift+Enter` for a new line)
  - Typing indicator, toast notifications, and responsive mobile sidebar

---

## Project Structure

```text
Ollama_chatbot_FApi/
├── main.py                # FastAPI backend, API routes, and chats.json persistence
├── requirements.txt       # Python dependencies
├── .gitignore             # Excludes venv/, .env, chats.json, __pycache__/
├── templates/
│   └── index.html         # Main web UI template
└── static/
    ├── style.css          # Dark glassmorphism styles & responsive layout
    └── style.js           # Frontend logic (send/load/clear chats, tabs, UI events)
```

*(Note: `chats.json` is created automatically in the project root after your first message.)*

---

## Prerequisites

1. **Python 3.10+**
2. **Ollama** installed and running locally:
   - Download from [ollama.com](https://ollama.com/)
   - Pull the model used in `main.py`:
     ```bash
     ollama pull llama3.2:1b
     ```

---

## Setup & Run

1. **Clone the repository**
   ```bash
   git clone https://github.com/EswarGorantla/Ollama_ChatBot.git
   cd Ollama_ChatBot
   ```

2. **Create and activate a virtual environment**
   - Windows (PowerShell):
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - macOS / Linux:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the FastAPI server**
   ```bash
   uvicorn main:app --reload
   ```

5. **Open the app in your browser**
   - Web UI: [http://127.0.0.1:8000](http://127.0.0.1:8000)
   - Interactive API docs (Swagger): [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## How It Works

### Backend (`main.py`)
- **`GET /`** — Serves `templates/index.html` using `Jinja2Templates`.
- **`POST /chat`** — Validates input (`ChatRequest`: non-empty `message` up to 1000 characters, optional `chat_id`), appends the user message to `chat_history[chat_id]`, prepends a system prompt, calls `ollama.chat(model="llama3.2:1b", ...)`, saves the reply to `chats.json`, and returns:
  ```json
  {
    "chat_id": "uuid-string",
    "user_message": "Hello",
    "ai_response": "..."
  }
  ```
- **`GET /chats`** — Returns saved conversations (newest first) with `chat_id`, a short `title` from the first user message, and `message_count`.
- **`GET /chats/{chat_id}`** — Returns all messages for a saved `chat_id`.
- **`DELETE /chat/{chat_id}`** — Deletes a conversation from memory and updates `chats.json`.

### Frontend (`templates/index.html` + `static/style.js`)
- On load, `loadChatHistory()` fetches `GET /chats` and populates **RECENT CHATS** in the left sidebar.
- Clicking a saved chat calls `GET /chats/{chat_id}` and renders its messages so you can continue the conversation.
- Sending a message posts JSON to `POST /chat`, updates the UI safely using `textContent`, and refreshes the sidebar list.

---

## Customization

- **Change the Ollama model:** Edit `model="llama3.2:1b"` in `main.py` (and the display label in `templates/index.html` / `static/style.js`) to any model you have pulled with Ollama (e.g. `llama3.2`, `mistral`, `gemma2`).
- **Change the assistant personality:** Edit the `system_message` prompt in `main.py`.
