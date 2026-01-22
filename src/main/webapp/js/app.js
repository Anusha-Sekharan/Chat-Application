// --- DOM Elements ---
const loginView = document.getElementById('login-view');
const serverView = document.getElementById('server-view');
const chatView = document.getElementById('chat-view');

const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password'); // Not using efficiently for now
const loginBtn = document.getElementById('login-btn');
const welcomeMsg = document.getElementById('welcome-msg');
const logoutBtn = document.getElementById('logout-btn');

const roomNameHeader = document.getElementById('room-name');
const statusSpan = document.getElementById('status');
const chatWindow = document.getElementById('chat-window');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const exitBtn = document.getElementById('exit-btn');
const backBtn = document.getElementById('back-btn');

// --- State ---
let currentUser = null;
let currentRoom = null;
let socket = null;

// --- Login Logic ---
loginBtn.addEventListener('click', () => {
    const user = usernameInput.value.trim();
    const pass = passwordInput.value.trim();

    if (user && pass) {
        currentUser = user;
        showServerSelection();
    } else {
        alert("Please enter both username and password.");
    }
});

logoutBtn.addEventListener('click', () => {
    currentUser = null;
    usernameInput.value = '';
    passwordInput.value = '';
    switchView(loginView);
});

// --- Navigation ---
function switchView(view) {
    [loginView, serverView, chatView].forEach(v => v.classList.remove('active'));
    view.classList.add('active');
}

function showServerSelection() {
    welcomeMsg.textContent = `Hello, ${currentUser}`;
    switchView(serverView);
}

// --- Server Selection ---
document.querySelectorAll('.server-card').forEach(card => {
    card.querySelector('.join-btn').addEventListener('click', () => {
        const roomId = card.getAttribute('data-room');
        const roomName = card.querySelector('h3').textContent;
        joinRoom(roomId, roomName);
    });
});

// --- Chat Logic ---
function joinRoom(roomId, roomName) {
    currentRoom = roomId;
    roomNameHeader.textContent = roomName;
    chatWindow.innerHTML = '<div class="message system">Joining room...</div>';
    switchView(chatView);
    connectWebSocket(roomId);
}

function connectWebSocket(roomId) {
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    const host = window.location.host;
    // Construct URL with roomId path parameter
    let wsEndpoint = `${protocol}${host}${window.location.pathname.replace('index.html', '')}chat/${roomId}`;
    wsEndpoint = wsEndpoint.replace('//chat', '/chat');

    console.log(`Connecting to ${wsEndpoint}...`);

    socket = new WebSocket(wsEndpoint);

    socket.onopen = () => {
        statusSpan.textContent = 'Online';
        statusSpan.style.color = '#10b981'; // green

        // Announce join (Optional, server handles connection, but we can send a "HI")
        // NOTE: Server assigns "User-ID" if sender is empty. 
        // We want to use our *Login Username*.
        // So we send a first message effectively setting our name?
        // Or we just send messages with our name.
        // Let's just start sending messages with our currentUser name.
        sendMessage("Joined the group", "JOIN");
    };

    socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        displayMessage(msg);
    };

    socket.onclose = () => {
        statusSpan.textContent = 'Disconnected';
        statusSpan.style.color = '#ef4444'; // red
    };

    socket.onerror = (err) => {
        console.error("WS Error", err);
    };
}

function disconnect() {
    if (socket) {
        socket.close();
        socket = null;
    }
}

// --- Messaging ---
function displayMessage(msg) {
    const div = document.createElement('div');
    div.classList.add('message');

    // System messages
    if (msg.type === 'JOIN' || msg.type === 'LEAVE') {
        div.classList.add('system');
        div.textContent = `${msg.sender} ${msg.type === 'JOIN' ? 'joined' : 'left'}`;
    } else {
        // Chat messages
        if (msg.sender === currentUser) {
            div.classList.add('sent');
        } else {
            div.classList.add('received');
        }

        const meta = document.createElement('span');
        meta.classList.add('meta');
        meta.textContent = msg.sender;

        const content = document.createElement('div');
        content.textContent = msg.content;

        div.appendChild(meta);
        div.appendChild(content);
    }

    chatWindow.appendChild(div);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

function sendMessage(customContent = null, type = "CHAT") {
    const text = customContent || messageInput.value.trim();

    if (text && socket && socket.readyState === WebSocket.OPEN) {
        const msg = {
            sender: currentUser,
            content: text,
            type: type
        };
        socket.send(JSON.stringify(msg));

        if (!customContent) {
            messageInput.value = '';
        }
    }
}

// --- Exit / Back ---
exitBtn.addEventListener('click', () => {
    disconnect();
    showServerSelection();
});

backBtn.addEventListener('click', () => {
    disconnect();
    showServerSelection();
});

sendBtn.addEventListener('click', () => sendMessage());
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
