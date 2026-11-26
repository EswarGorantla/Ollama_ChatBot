
import json
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, ConfigDict, Field
import ollama


BASE_DIR = Path(__file__).resolve().parent
CHATS_FILE = BASE_DIR / "chats.json"


# =====================================
# 1. FASTAPI CONFIGURATION
# =====================================

app = FastAPI(
    title="Nova AI",
    description="Personal AI Chatbot powered by Ollama",
    version="1.0"
)


# Serve CSS and JavaScript
app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)

# Load HTML templates
templates = Jinja2Templates(directory=BASE_DIR / "templates")


# =====================================
# 2. CONVERSATION STORAGE (chats.json)
# =====================================

def load_chats() -> dict:
    if not CHATS_FILE.exists():
        return {}
    try:
        data = json.loads(CHATS_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def save_chats() -> None:
    CHATS_FILE.write_text(
        json.dumps(chat_history, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )


chat_history = load_chats()


# =====================================
# 3. REQUEST MODEL
# =====================================

class ChatRequest(BaseModel):

    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(
        min_length=1,
        max_length=1000
    )

    chat_id: str | None = None


# =====================================
# 4. FRONTEND ROUTE
# =====================================

@app.get("/")
def home(request: Request):

    return templates.TemplateResponse(
        request=request,
        name="index.html"
    )


# =====================================
# 5. CHAT API
# =====================================

@app.post("/chat")
def chat(request: ChatRequest):

    # Generate a new chat ID if needed
    chat_id = request.chat_id or str(uuid4())

    # Create conversation if it doesn't exist
    if chat_id not in chat_history:
        chat_history[chat_id] = []

    # Add user message
    user_message = {
        "role": "user",
        "content": request.message
    }

    chat_history[chat_id].append(user_message)

    # System prompt
    system_message = {
        "role": "system",
        "content": (
            "You are Nova AI, a helpful AI assistant. "
            "Explain technical concepts in simple English. "
            "Provide examples whenever useful. "
            "Be friendly, clear and informative."
        )
    }

    # Send conversation to Ollama
    try:

        response = ollama.chat(
            model="llama3.2:1b",
            messages=[
                system_message,
                *chat_history[chat_id]
            ]
        )

        # Extract AI response
        ai_message = response["message"]["content"]

    except Exception as e:

        # Remove failed user message from history
        chat_history[chat_id].pop()

        # Remove empty conversation
        if not chat_history[chat_id]:
            del chat_history[chat_id]

        raise HTTPException(
            status_code=503,
            detail=f"Ollama service error: {str(e)}"
        )

    # Store AI response and save to chats.json
    chat_history[chat_id].append({
        "role": "assistant",
        "content": ai_message
    })
    save_chats()

    # Return response
    return {
        "chat_id": chat_id,
        "user_message": request.message,
        "ai_response": ai_message
    }


# =====================================
# 6. LIST & LOAD SAVED CHATS
# =====================================

@app.get("/chats")
def list_chats():

    chats = []
    for cid, messages in reversed(list(chat_history.items())):
        first_user = next(
            (m["content"] for m in messages if m.get("role") == "user"),
            "New conversation"
        )
        title = first_user[:40] + ("..." if len(first_user) > 40 else "")
        chats.append({
            "chat_id": cid,
            "title": title,
            "message_count": len(messages)
        })

    return {"chats": chats}


@app.get("/chats/{chat_id}")
def get_chat(chat_id: str):

    if chat_id not in chat_history:
        raise HTTPException(
            status_code=404,
            detail="Chat ID not found"
        )

    return {
        "chat_id": chat_id,
        "messages": chat_history[chat_id]
    }


# =====================================
# 7. CLEAR CHAT API
# =====================================

@app.delete("/chat/{chat_id}")
def clear_chat(chat_id: str):

    if chat_id not in chat_history:

        raise HTTPException(
            status_code=404,
            detail="Chat ID not found"
        )

    del chat_history[chat_id]
    save_chats()

    return {
        "message": "Chat history deleted successfully",
        "chat_id": chat_id
    }
