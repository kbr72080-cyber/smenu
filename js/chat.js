/* S Executor — Support Chat */
(function () {
    const REPLIES = [
        { keys: ['hola', 'hello', 'hi', 'hey', 'buenas'], text: 'Hey! Welcome to S Executor support. How can I help you today?' },
        { keys: ['precio', 'price', 'cost', 'buy', 'comprar', 'pago'], text: 'S Menu and S Executor are marked Coming Soon. Pricing will be announced when they launch.' },
        { keys: ['hwid', 'hardware'], text: 'Your HWID binds automatically on login from the loader. Open Profile to show/hide it with the eye icon. Contact support to reset.' },
        { keys: ['vpn', 'proxy'], text: 'VPN / Proxy connections are blocked for security. Disable them and reload the page.' },
        { keys: ['role', 'rol', 'owner', 'staff', 'customer'], text: 'Roles: Free, Customer, Staff, Owner. Only the Owner account can assign roles from the Profile page.' },
        { keys: ['menu', 's menu', 'smenu'], text: 'S Menu is our upcoming advanced menu system. Status: Coming Soon.' },
        { keys: ['executor', 'loader'], text: 'S Executor is the high-performance loader. Check Service Status on your Profile for online status.' },
        { keys: ['cuenta', 'account', 'register', 'signup', 'registro'], text: 'Create an account from Sign Up on the login page. Use a real email and password (min 6 characters).' },
        { keys: ['help', 'ayuda', 'support', 'soporte'], text: 'I can help with HWID, roles, products, VPN issues and account questions. Just ask!' },
        { keys: ['gracias', 'thanks', 'thank'], text: "You're welcome! If you need anything else, I'm here." }
    ];
    const DEFAULT_REPLY = 'Thanks for your message. A staff member will review it soon. Meanwhile you can ask about HWID, roles, products or VPN.';

    function getRole() {
        try {
            const s = JSON.parse(localStorage.getItem('s_session') || 'null');
            return (s && s.user && s.user.role) || 'Guest';
        } catch { return 'Guest'; }
    }
    function getUsername() {
        try {
            const s = JSON.parse(localStorage.getItem('s_session') || 'null');
            return (s && s.user && s.user.username) || 'You';
        } catch { return 'You'; }
    }
    function botReply(msg) {
        const m = msg.toLowerCase();
        for (const r of REPLIES) {
            if (r.keys.some(k => m.includes(k))) return r.text;
        }
        return DEFAULT_REPLY;
    }

    function ensureChatUI() {
        if (document.getElementById('se-chat-panel')) return;
        const style = document.createElement('style');
        style.textContent = `#se-chat-panel{position:fixed;right:20px;bottom:20px;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 40px);background:rgba(12,12,24,0.98);border:1px solid rgba(124,58,237,0.35);border-radius:16px;z-index:100000;display:none;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,0.55),0 0 40px rgba(124,58,237,0.15);overflow:hidden;font-family:Inter,system-ui,sans-serif}#se-chat-panel.open{display:flex;animation:seChatIn .25s ease}@keyframes seChatIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}.se-chat-header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(124,58,237,0.2);background:linear-gradient(135deg,rgba(124,58,237,0.2),rgba(21,101,192,0.15))}.se-chat-header h3{margin:0;font-size:14px;color:#f8fafc;font-weight:700;letter-spacing:.5px}.se-chat-header span{display:block;font-size:11px;color:#a78bfa;margin-top:2px}.se-chat-close{background:transparent;border:none;color:#94a3b8;font-size:20px;cursor:pointer;width:32px;height:32px;border-radius:8px;line-height:1}.se-chat-close:hover{background:rgba(255,255,255,0.06);color:#fff}.se-chat-messages{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}.se-msg{max-width:85%;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.45}.se-msg.bot{align-self:flex-start;background:rgba(124,58,237,0.15);border:1px solid rgba(124,58,237,0.25);color:#e2e8f0}.se-msg.user{align-self:flex-end;background:linear-gradient(135deg,#7c3aed,#5b21b6);color:#fff;border:none}.se-msg small{display:block;opacity:.6;font-size:10px;margin-bottom:4px}.se-chat-input-row{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(124,58,237,0.2);background:rgba(8,8,18,0.9)}.se-chat-input-row input{flex:1;background:rgba(18,18,36,0.9);border:1px solid rgba(124,58,237,0.25);border-radius:10px;padding:10px 12px;color:#f8fafc;font-size:13px;outline:none}.se-chat-input-row input:focus{border-color:#7c3aed}.se-chat-input-row button{background:linear-gradient(135deg,#7c3aed,#6d28d9);border:none;color:#fff;border-radius:10px;padding:0 16px;font-weight:600;font-size:13px;cursor:pointer}.se-chat-input-row button:hover{filter:brightness(1.08)}.chat-box{cursor:pointer;transition:border-color .2s,box-shadow .2s}.chat-box:hover{border-color:rgba(124,58,237,0.55);box-shadow:0 0 20px rgba(124,58,237,0.12)}.chat-box .chat-hint{font-size:11px;color:#64748b;margin-top:6px}`;
        document.head.appendChild(style);

        const panel = document.createElement('div');
        panel.id = 'se-chat-panel';
        panel.innerHTML = `<div class="se-chat-header"><div><h3>Support Chat</h3><span>Role: <b id="se-chat-role">Guest</b></span></div><button class="se-chat-close" type="button" aria-label="Close">×</button></div><div class="se-chat-messages" id="se-chat-messages"></div><div class="se-chat-input-row"><input id="se-chat-input" type="text" placeholder="Type a message..." maxlength="500" autocomplete="off"><button type="button" id="se-chat-send">Send</button></div>`;
        document.body.appendChild(panel);
        panel.querySelector('.se-chat-close').onclick = closeChat;
        panel.querySelector('#se-chat-send').onclick = sendMessage;
        panel.querySelector('#se-chat-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMessage(); });
    }

    function addMsg(text, who) {
        const box = document.getElementById('se-chat-messages');
        if (!box) return;
        const div = document.createElement('div');
        div.className = 'se-msg ' + who;
        const label = who === 'user' ? getUsername() : 'Support';
        div.innerHTML = '<small>' + label + '</small>' + escapeHtml(text);
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
    }
    function escapeHtml(s) {
        return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }
    function sendMessage() {
        const input = document.getElementById('se-chat-input');
        const text = (input.value || '').trim();
        if (!text) return;
        input.value = '';
        addMsg(text, 'user');
        setTimeout(() => addMsg(botReply(text), 'bot'), 450 + Math.random() * 400);
    }
    function openChat() {
        ensureChatUI();
        const panel = document.getElementById('se-chat-panel');
        const roleEl = document.getElementById('se-chat-role');
        if (roleEl) roleEl.textContent = getRole();
        panel.classList.add('open');
        const msgs = document.getElementById('se-chat-messages');
        if (msgs && msgs.children.length === 0) {
            addMsg('Hi! This is S Executor support chat. Ask me about products, HWID, roles, VPN or your account.', 'bot');
        }
        setTimeout(() => document.getElementById('se-chat-input')?.focus(), 100);
    }
    function closeChat() {
        document.getElementById('se-chat-panel')?.classList.remove('open');
    }
    function wireChatBoxes() {
        document.querySelectorAll('.chat-box').forEach((box) => {
            if (box.dataset.chatWired) return;
            box.dataset.chatWired = '1';
            if (!box.querySelector('.chat-hint')) {
                const hint = document.createElement('div');
                hint.className = 'chat-hint';
                hint.textContent = 'Click to open chat';
                box.appendChild(hint);
            }
            box.addEventListener('click', (e) => {
                if (e.target.closest('#role-admin') || e.target.closest('input,select,button')) return;
                openChat();
            });
        });
    }
    document.addEventListener('DOMContentLoaded', () => {
        ensureChatUI();
        wireChatBoxes();
    });
    window.openSupportChat = openChat;
})();
