const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const themeToggle = document.getElementById('theme-toggle-checkbox');

const conversation = [];

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function simpleMarkdownToHtml(text){
    // Escape first
    let s = escapeHtml(text);
    // bold **text**
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // inline code `code`
    s = s.replace(/`(.+?)`/g, '<code>$1</code>');
    // convert line breaks
    s = s.replace(/\n\s*\n/g, '</p><p>');
    s = s.replace(/\n/g, '<br/>');
    return '<p>' + s + '</p>';
}

function appendMessage(role, text){
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', role === 'user' ? 'user' : 'bot');

    if(role === 'bot'){
        messageElement.innerHTML = simpleMarkdownToHtml(text);
    } else {
        messageElement.textContent = text;
    }

    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
    return messageElement;
}

async function sendConversation(){
    const payload = { conversation };
    const resp = await fetch('/api/chat', {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)
    });
    return resp;
}

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userMessage = userInput.value.trim();
    if(!userMessage) return;

    appendMessage('user', userMessage);
    conversation.push({ role: 'user', text: userMessage });
    userInput.value = '';

    const thinkingMessage = appendMessage('bot', 'Thinking...');

    try{
        const response = await sendConversation();
        if(!response.ok){
            thinkingMessage.textContent = 'Failed to get response from server.';
            return;
        }
        const data = await response.json();
        if(data && data.result){
            // set formatted HTML
            thinkingMessage.innerHTML = simpleMarkdownToHtml(data.result);
            conversation.push({ role: 'model', text: data.result });
        } else {
            thinkingMessage.textContent = 'Sorry, no response received.';
        }
    }catch(err){
        console.error(err);
        thinkingMessage.textContent = 'Failed to get response from server.';
    }
});

// Theme toggle handling
function applyTheme(dark){
    if(dark) document.documentElement.setAttribute('data-theme','dark');
    else document.documentElement.removeAttribute('data-theme');
}

function initTheme(){
    const saved = localStorage.getItem('theme-dark');
    const dark = saved === '1' || (saved === null && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    themeToggle.checked = !!dark;
    applyTheme(dark);
}

themeToggle?.addEventListener('change', (e)=>{
    const dark = !!e.target.checked;
    applyTheme(dark);
    localStorage.setItem('theme-dark', dark ? '1' : '0');
});

initTheme();