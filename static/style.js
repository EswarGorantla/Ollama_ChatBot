
/* =====================================
   1. DOM ELEMENTS
===================================== */

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");

const chatArea = document.getElementById("chatArea");
const messagesContainer = document.getElementById("messagesContainer");
const welcomeScreen = document.getElementById("welcomeScreen");

const newChatBtn = document.getElementById("newChatBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const assistantTabBtn = document.getElementById("assistantTabBtn");
const exploreTabBtn = document.getElementById("exploreTabBtn");
const profileMenuBtn = document.getElementById("profileMenuBtn");
const chatHistoryList = document.getElementById("chatHistoryList");
const topbarTitle = document.getElementById("topbarTitle");

const charCount = document.getElementById("charCount");

const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const sidebar = document.querySelector(".sidebar");


/* =====================================
   2. CHAT STATE
===================================== */

let chatId = null;
let isLoading = false;


/* =====================================
   3. AUTO RESIZE TEXTAREA
===================================== */

messageInput.addEventListener("input", () => {

    messageInput.style.height = "auto";

    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 150) + "px";

    charCount.textContent =
        `${messageInput.value.length} / 1000`;

});


async function parseJsonSafely(response) {

    try {
        return await response.json();
    } catch {
        return {};
    }

}


/* =====================================
   4. SEND MESSAGE
===================================== */

async function sendMessage(text = null) {

    const message = (text ?? messageInput.value).trim();

    if (!message || isLoading) {
        return;
    }

    if (message.length > 1000) {
        showError("Message cannot exceed 1000 characters.");
        return;
    }

    // Switch to chat view and hide welcome screen
    setActiveTab("assistant");
    welcomeScreen.style.display = "none";
    messagesContainer.style.display = "";

    // Display user message
    addMessage(message, "user");

    // Clear input
    messageInput.value = "";
    messageInput.style.height = "auto";
    charCount.textContent = "0 / 1000";

    // Show loading state
    isLoading = true;
    sendBtn.disabled = true;

    const typingElement = showTypingIndicator();

    try {

        const requestBody = {
            message: message
        };

        // Reuse existing conversation ID
        if (chatId) {
            requestBody.chat_id = chatId;
        }

        // Send request to FastAPI
        const response = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(requestBody)

        });

        const data = await parseJsonSafely(response);

        if (!response.ok) {
            throw new Error(
                data.detail || `Server error (${response.status}).`
            );
        }

        // Save conversation ID
        chatId = data.chat_id;

        // Display AI response
        addMessage(data.ai_response, "assistant");

        // Refresh sidebar history list
        loadChatHistory();

    }

    catch (error) {

        console.error("Chat error:", error);

        showError(error.message || "Unable to connect to the server.");

    }

    finally {

        typingElement.remove();

        isLoading = false;
        sendBtn.disabled = false;

        messageInput.focus();

    }

}


/* =====================================
   5. DISPLAY MESSAGES
===================================== */

function addMessage(text, role) {

    const messageDiv = document.createElement("div");

    messageDiv.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";

    avatar.textContent =
        role === "user" ? "U" : "✦";

    const content = document.createElement("div");
    content.className = "message-content";

    // Use textContent to safely display model output
    content.textContent = text;

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);

    messagesContainer.appendChild(messageDiv);

    scrollToBottom();

}


/* =====================================
   6. TYPING INDICATOR
===================================== */

function showTypingIndicator() {

    const messageDiv = document.createElement("div");

    messageDiv.className = "message assistant";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "✦";

    const typing = document.createElement("div");
    typing.className = "message-content typing-indicator";

    for (let i = 0; i < 3; i++) {

        const dot = document.createElement("span");

        typing.appendChild(dot);

    }

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(typing);

    messagesContainer.appendChild(messageDiv);

    scrollToBottom();

    return messageDiv;

}


/* =====================================
   7. ERROR MESSAGE
===================================== */

function showError(message) {

    const errorDiv = document.createElement("div");

    errorDiv.style.cssText = `
        margin: 10px auto;
        padding: 12px 18px;
        max-width: 600px;
        color: #ff9ca8;
        background: rgba(255, 70, 100, 0.08);
        border: 1px solid rgba(255, 70, 100, 0.2);
        border-radius: 12px;
        font-size: 12px;
        text-align: center;
    `;

    errorDiv.textContent = message;

    messagesContainer.appendChild(errorDiv);

    scrollToBottom();

}


/* =====================================
   8. SCROLL TO BOTTOM
===================================== */

function scrollToBottom() {

    chatArea.scrollTo({
        top: chatArea.scrollHeight,
        behavior: "smooth"
    });

}


/* =====================================
   9. SEND BUTTON
===================================== */

sendBtn.addEventListener("click", () => {

    sendMessage();

});


/* =====================================
   10. KEYBOARD SHORTCUTS
===================================== */

messageInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});


/* =====================================
   11. SUGGESTION CARDS
===================================== */

document.querySelectorAll(".suggestion-card").forEach(card => {

    card.addEventListener("click", () => {

        const prompt = card.dataset.prompt;

        if (prompt) {
            sendMessage(prompt);
        }

    });

});


/* =====================================
   12. SIDEBAR TABS, RESET & NEW CHAT
===================================== */

function setActiveTab(tab) {

    const isExplore = tab === "explore";

    assistantTabBtn.classList.toggle("active", !isExplore);
    exploreTabBtn.classList.toggle("active", isExplore);
    topbarTitle.textContent = isExplore ? "Explore AI" : "AI Assistant";

    if (isExplore) {
        welcomeScreen.style.display = "flex";
        messagesContainer.style.display = "none";
    } else {
        const hasMessages = messagesContainer.children.length > 0;
        welcomeScreen.style.display = hasMessages ? "none" : "flex";
        messagesContainer.style.display = "";
    }

    sidebar.classList.remove("open");

}

function resetChatUI() {

    chatId = null;

    messagesContainer.innerHTML = "";

    setActiveTab("assistant");

    messageInput.value = "";
    messageInput.style.height = "auto";

    charCount.textContent = "0 / 1000";

    messageInput.focus();

    renderChatHistoryActive();

}

async function loadChatHistory() {

    try {

        const response = await fetch("/chats");
        const data = await parseJsonSafely(response);

        if (!response.ok || !Array.isArray(data.chats)) {
            return;
        }

        chatHistoryList.innerHTML = "";

        if (data.chats.length === 0) {
            const empty = document.createElement("p");
            empty.className = "history-empty";
            empty.textContent = "No saved chats yet";
            chatHistoryList.appendChild(empty);
            return;
        }

        data.chats.forEach(chat => {

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "sidebar-item history-item";
            btn.dataset.chatId = chat.chat_id;

            if (chat.chat_id === chatId) {
                btn.classList.add("active");
            }

            const icon = document.createElement("span");
            icon.textContent = "💬";

            const title = document.createElement("span");
            title.className = "history-item-title";
            title.textContent = chat.title;

            btn.appendChild(icon);
            btn.appendChild(title);
            btn.addEventListener("click", () => openChat(chat.chat_id));

            chatHistoryList.appendChild(btn);

        });

    } catch (error) {
        console.error("Failed to load chat history:", error);
    }

}

function renderChatHistoryActive() {

    chatHistoryList.querySelectorAll(".history-item").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.chatId === chatId);
    });

}

async function openChat(selectedChatId) {

    if (isLoading) {
        showError("Please wait for the current response to finish.");
        return;
    }

    try {

        const response = await fetch(`/chats/${encodeURIComponent(selectedChatId)}`);
        const data = await parseJsonSafely(response);

        if (!response.ok) {
            throw new Error(data.detail || "Unable to load conversation.");
        }

        chatId = data.chat_id;
        messagesContainer.innerHTML = "";

        (data.messages || []).forEach(msg => {
            addMessage(msg.content, msg.role);
        });

        setActiveTab("assistant");
        renderChatHistoryActive();
        messageInput.focus();

    } catch (error) {
        showError(error.message || "Unable to load conversation.");
    }

}

function showToast(message) {

    const existing = document.querySelector(".toast-notice");
    if (existing) {
        existing.remove();
    }

    const toast = document.createElement("div");
    toast.className = "toast-notice";
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 2500);

}

assistantTabBtn.addEventListener("click", () => setActiveTab("assistant"));

exploreTabBtn.addEventListener("click", () => setActiveTab("explore"));

newChatBtn.addEventListener("click", resetChatUI);

profileMenuBtn.addEventListener("click", () => {

    const status = chatId ? `Active chat (${chatId.slice(0, 8)}...)` : "New session";
    showToast(`Nova AI · llama3.2:1b · ${status}`);

});


/* =====================================
   13. CLEAR CURRENT CHAT
===================================== */

clearChatBtn.addEventListener("click", async () => {

    if (isLoading) {
        showError("Please wait for the current response to finish.");
        return;
    }

    if (!chatId) {
        resetChatUI();
        loadChatHistory();
        showToast("Conversation cleared");
        return;
    }

    const currentChatId = chatId;

    try {

        const response = await fetch(
            `/chat/${encodeURIComponent(currentChatId)}`,
            {
                method: "DELETE"
            }
        );

        const data = await parseJsonSafely(response);

        if (!response.ok && response.status !== 404) {
            throw new Error(data.detail || "Unable to clear chat.");
        }

        resetChatUI();
        loadChatHistory();
        showToast("Conversation cleared");

    }

    catch (error) {

        showError(error.message || "Unable to clear chat.");

    }

});


/* =====================================
   14. MOBILE SIDEBAR
===================================== */

mobileMenuBtn.addEventListener("click", () => {

    sidebar.classList.toggle("open");

});

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
        sidebar.classList.remove("open");
    }

});


/* =====================================
   15. INITIAL STATE
===================================== */

welcomeScreen.style.display = "flex";

messageInput.focus();

loadChatHistory();

console.log("Nova AI frontend initialized successfully!");
