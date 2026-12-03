/* S Executor — Auth module */

const OWNER_EMAIL = 'jahy8084@gmail.com';

function showAlert(id, msg, type) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'alert show alert-' + type;
    el.textContent = msg;
}
function hideAlert(id) {
    const el = document.getElementById(id);
    if (el) el.className = 'alert';
}
function setLoading(btn, loading) {
    if (loading) { btn.classList.add('loading'); btn.disabled = true; }
    else { btn.classList.remove('loading'); btn.disabled = false; }
}
function toast(msg, type) {
    let c = document.querySelector('.toast-container');
    if (!c) { c = document.createElement('div'); c.className = 'toast-container'; document.body.appendChild(c); }
    const t = document.createElement('div');
    t.className = 'toast toast-' + (type || 'info');
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3500);
}
function togglePassword(inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.type = inp.type === 'password' ? 'text' : 'password';
}

let hwidVisible = false;
function toggleHWID() {
    const el = document.getElementById('stat-hwid');
    const btn = document.getElementById('hwid-toggle');
    if (!el) return;
    const real = el.getAttribute('data-hwid') || '';
    hwidVisible = !hwidVisible;
    if (hwidVisible && real) {
        el.textContent = real;
        el.classList.remove('masked');
    } else {
        el.textContent = real ? '••••••••••••••••' : 'Not bound yet';
        el.classList.add('masked');
    }
    if (btn) {
        const open = btn.querySelector('.eye-open');
        const closed = btn.querySelector('.eye-closed');
        if (open && closed) {
            open.style.display = hwidVisible ? 'none' : 'block';
            closed.style.display = hwidVisible ? 'block' : 'none';
        }
    }
}

async function hashPassword(password) {
    const enc = new TextEncoder().encode(password);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function generateId() {
    return crypto.randomUUID ? crypto.randomUUID() : 'u-' + Date.now() + '-' + Math.random().toString(36).slice(2);
}
function getHWID() {
    try {
        let hwid = localStorage.getItem('s_hwid');
        if (!hwid) {
            const nav = navigator;
            const raw = [nav.userAgent, nav.language, nav.hardwareConcurrency, screen.width, screen.height, screen.colorDepth, new Date().getTimezoneOffset(), nav.platform].join('|');
            const hash = raw.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0);
            hwid = 'WEB-' + Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
            localStorage.setItem('s_hwid', hwid);
        }
        return hwid;
    } catch { return 'WEB-00000000'; }
}

function localGetUsers() {
    try { return JSON.parse(localStorage.getItem('s_users') || '[]'); } catch { return []; }
}
function localSaveUsers(users) {
    try { localStorage.setItem('s_users', JSON.stringify(users)); } catch {}
}
function localGetSession() {
    try { return JSON.parse(localStorage.getItem('s_session') || 'null'); } catch { return null; }
}
function localSaveSession(session) {
    try { localStorage.setItem('s_session', JSON.stringify(session)); } catch {}
}
function localClearSession() {
    try { localStorage.removeItem('s_session'); } catch {}
}

async function handleSignUp(e) {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim();
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    hideAlert('auth-alert');
    if (!username || username.length < 3) { showAlert('auth-alert', 'Username must be at least 3 characters', 'error'); return; }
    if (!email || !email.includes('@')) { showAlert('auth-alert', 'Enter a valid email', 'error'); return; }
    if (password.length < 6) { showAlert('auth-alert', 'Password must be at least 6 characters', 'error'); return; }
    if (password !== confirm) { showAlert('auth-alert', 'Passwords do not match', 'error'); return; }
    const btn = e.target.querySelector('button[type="submit"]');
    setLoading(btn, true);
    if (isLocalAuth()) {
        const users = localGetUsers();
        if (users.find(u => u.email === email)) {
            setLoading(btn, false);
            showAlert('auth-alert', 'An account with this email already exists', 'error');
            return;
        }
        const hash = await hashPassword(password);
        const role = (email === OWNER_EMAIL) ? 'Owner' : 'Free';
        const user = {
            id: generateId(), username, email, passwordHash: hash,
            hwid: null, subscription: role === 'Owner' ? 'Owner' : 'Free',
            role, avatar: null, createdAt: new Date().toISOString()
        };
        users.push(user);
        localSaveUsers(users);
        setLoading(btn, false);
        showAlert('auth-alert', 'Account created! Redirecting to login...', 'success');
        setTimeout(() => { window.location.href = 'index.html'; }, 1500);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    hideAlert('auth-alert');
    if (!email || !password) { showAlert('auth-alert', 'Enter email and password', 'error'); return; }
    const btn = e.target.querySelector('button[type="submit"]');
    setLoading(btn, true);
    if (isLocalAuth()) {
        const users = localGetUsers();
        const hash = await hashPassword(password);
        let user = users.find(u => u.email === email && u.passwordHash === hash);
        setLoading(btn, false);
        if (!user) { showAlert('auth-alert', 'Invalid email or password', 'error'); return; }
        if (email === OWNER_EMAIL && user.role !== 'Owner') {
            user.role = 'Owner';
            user.subscription = 'Owner';
            localSaveUsers(users);
        }
        const hwid = getHWID();
        if (!user.hwid) { user.hwid = hwid; localSaveUsers(users); }
        else if (user.hwid !== hwid) {
            showAlert('auth-alert', 'HWID mismatch — this account is bound to another device', 'error');
            return;
        }
        localSaveSession({ user, loggedInAt: new Date().toISOString() });

        // Discord webhook with IP (spoiler)
        if (typeof sendLoginWebhook === 'function') {
            try { await sendLoginWebhook(user); } catch {}
        }

        toast('Welcome back, ' + user.username + '!', 'success');
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    }
}

async function handleLogout() {
    if (isLocalAuth()) localClearSession();
    window.location.href = 'index.html';
}

async function checkSession() {
    if (isLocalAuth()) return localGetSession();
    return null;
}
async function requireAuth() {
    const session = await checkSession();
    if (!session) { window.location.href = 'index.html'; return null; }
    return session;
}
async function redirectIfLoggedIn() {
    const session = await checkSession();
    if (session) window.location.href = 'dashboard.html';
}

function uploadProfilePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500000) { toast('Image too large (max 500KB)', 'error'); return; }
    const reader = new FileReader();
    reader.onload = function(ev) {
        const dataUrl = ev.target.result;
        const session = localGetSession();
        if (!session || !session.user) return;
        session.user.avatar = dataUrl;
        localSaveSession(session);
        const users = localGetUsers();
        const idx = users.findIndex(u => u.email === session.user.email);
        if (idx >= 0) { users[idx].avatar = dataUrl; localSaveUsers(users); }
        const photo = document.getElementById('profile-photo');
        const fallback = document.getElementById('profile-avatar-fallback');
        const headerAv = document.getElementById('header-avatar');
        if (photo) { photo.src = dataUrl; photo.style.display = 'block'; }
        if (fallback) fallback.style.display = 'none';
        if (headerAv) { headerAv.src = dataUrl; headerAv.style.display = 'block'; }
        toast('Profile photo updated!', 'success');
    };
    reader.readAsDataURL(file);
}

function assignRole() {
    const session = localGetSession();
    if (!session || !session.user || session.user.email !== OWNER_EMAIL) {
        toast('Only the Owner can assign roles', 'error');
        return;
    }
    const email = document.getElementById('role-email').value.trim().toLowerCase();
    const role = document.getElementById('role-select').value;
    if (!email) { toast('Enter an email', 'error'); return; }
    const users = localGetUsers();
    const user = users.find(u => u.email === email);
    if (!user) { toast('User not found', 'error'); return; }
    user.role = role;
    user.subscription = role;
    localSaveUsers(users);
    toast('Role ' + role + ' assigned to ' + email, 'success');
}

async function loadDashboard() {
    if (isLocalAuth()) {
        const session = localGetSession();
        if (!session || !session.user) { window.location.href = 'index.html'; return; }
        const user = session.user;
        const role = user.role || 'Free';

        const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        set('dash-username', user.username);
        set('stat-username', user.username);
        set('stat-email', user.email);
        set('stat-member-since', new Date(user.createdAt).toLocaleDateString());
        set('stat-subscription', role);
        set('stat-role', role);
        set('chat-role', role);

        if (user.avatar) {
            const photo = document.getElementById('profile-photo');
            const fallback = document.getElementById('profile-avatar-fallback');
            const headerAv = document.getElementById('header-avatar');
            if (photo) { photo.src = user.avatar; photo.style.display = 'block'; }
            if (fallback) fallback.style.display = 'none';
            if (headerAv) { headerAv.src = user.avatar; headerAv.style.display = 'block'; }
        } else {
            const fallback = document.getElementById('profile-avatar-fallback');
            if (fallback) fallback.textContent = (user.username || 'S')[0].toUpperCase();
        }

        const hwidEl = document.getElementById('stat-hwid');
        const hwidStatus = document.getElementById('hwid-status');
        if (user.hwid) {
            if (hwidEl) { hwidEl.setAttribute('data-hwid', user.hwid); hwidEl.textContent = '••••••••••••••••'; hwidEl.className = 'hwid-value masked'; }
            if (hwidStatus) { hwidStatus.textContent = 'Bound'; hwidStatus.className = 'hwid-status bound'; }
        } else {
            if (hwidEl) { hwidEl.setAttribute('data-hwid', ''); hwidEl.textContent = 'Not bound yet'; }
            if (hwidStatus) { hwidStatus.textContent = 'Unbound'; hwidStatus.className = 'hwid-status unbound'; }
        }

        if (user.email === OWNER_EMAIL || role === 'Owner') {
            const admin = document.getElementById('role-admin');
            if (admin) admin.style.display = 'block';
        }
    }
}
