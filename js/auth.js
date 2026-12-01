/* S Executor — Auth module (local + Supabase) */

// ═══ HELPERS ═══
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
    const btn = inp.parentElement.querySelector('.toggle-password');
    inp.type = inp.type === 'password' ? 'text' : 'password';
}

// ═══ HWID TOGGLE ═══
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

// ═══ LOCAL CRYPTO ═══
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
            const raw = [
                nav.userAgent, nav.language, nav.hardwareConcurrency,
                screen.width, screen.height, screen.colorDepth,
                new Date().getTimezoneOffset(), nav.platform
            ].join('|');
            const hash = raw.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0);
            hwid = 'WEB-' + Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
            localStorage.setItem('s_hwid', hwid);
        }
        return hwid;
    } catch { return 'WEB-00000000'; }
}

// ═══ LOCAL AUTH STORAGE ═══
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

// ═══ SIGN UP ═══
async function handleSignUp(e) {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim();
    const email    = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value;
    const confirm  = document.getElementById('signup-confirm').value;

    hideAlert('auth-alert');

    if (!username || username.length < 3) { showAlert('auth-alert', 'Username must be at least 3 characters', 'error'); return; }
    if (!email || !email.includes('@'))    { showAlert('auth-alert', 'Enter a valid email', 'error'); return; }
    if (password.length < 6)              { showAlert('auth-alert', 'Password must be at least 6 characters', 'error'); return; }
    if (password !== confirm)             { showAlert('auth-alert', 'Passwords do not match', 'error'); return; }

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
        const user = {
            id: generateId(),
            username,
            email,
            passwordHash: hash,
            hwid: null,
            subscription: 'Free',
            createdAt: new Date().toISOString()
        };
        users.push(user);
        localSaveUsers(users);
        setLoading(btn, false);
        showAlert('auth-alert', 'Account created! Redirecting to login...', 'success');
        setTimeout(() => { window.location.href = 'index.html'; }, 1500);
    } else {
        const sb = getSupabase();
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
        setLoading(btn, false);
        if (error) { showAlert('auth-alert', error.message, 'error'); return; }
        showAlert('auth-alert', 'Account created! Check your email to verify, then log in.', 'success');
        setTimeout(() => { window.location.href = 'index.html'; }, 2500);
    }
}

// ═══ LOGIN ═══
async function handleLogin(e) {
    e.preventDefault();
    const email    = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    hideAlert('auth-alert');
    if (!email || !password) { showAlert('auth-alert', 'Enter email and password', 'error'); return; }

    const btn = e.target.querySelector('button[type="submit"]');
    setLoading(btn, true);

    if (isLocalAuth()) {
        const users = localGetUsers();
        const hash = await hashPassword(password);
        const user = users.find(u => u.email === email && u.passwordHash === hash);
        setLoading(btn, false);
        if (!user) { showAlert('auth-alert', 'Invalid email or password', 'error'); return; }

        const hwid = getHWID();
        if (!user.hwid) {
            user.hwid = hwid;
            localSaveUsers(users);
        } else if (user.hwid !== hwid) {
            showAlert('auth-alert', 'HWID mismatch — this account is bound to another device', 'error');
            return;
        }

        localSaveSession({ user, loggedInAt: new Date().toISOString() });
        toast('Welcome back, ' + user.username + '!', 'success');
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    } else {
        const sb = getSupabase();
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        setLoading(btn, false);
        if (error) { showAlert('auth-alert', error.message, 'error'); return; }
        toast('Welcome back!', 'success');
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    }
}

// ═══ LOGOUT ═══
async function handleLogout() {
    if (isLocalAuth()) {
        localClearSession();
    } else {
        const sb = getSupabase();
        if (sb) await sb.auth.signOut();
    }
    window.location.href = 'index.html';
}

// ═══ SESSION CHECK ═══
async function checkSession() {
    if (isLocalAuth()) return localGetSession();
    const sb = getSupabase();
    if (!sb) return null;
    const { data: { session } } = await sb.auth.getSession();
    return session;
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

// ═══ DASHBOARD / PROFILE ═══
async function loadDashboard() {
    if (isLocalAuth()) {
        const session = localGetSession();
        if (!session || !session.user) { window.location.href = 'index.html'; return; }
        const user = session.user;

        const emailEl = document.getElementById('dash-email');
        if (emailEl) emailEl.textContent = user.email;

        const emailStat = document.getElementById('stat-email');
        if (emailStat) emailStat.textContent = user.email;

        const usernameEl = document.getElementById('stat-username');
        if (usernameEl) usernameEl.textContent = user.username;

        const memberSince = document.getElementById('stat-member-since');
        if (memberSince) memberSince.textContent = new Date(user.createdAt).toLocaleDateString();

        const hwidEl = document.getElementById('stat-hwid');
        const hwidStatus = document.getElementById('hwid-status');
        if (user.hwid) {
            if (hwidEl) {
                hwidEl.setAttribute('data-hwid', user.hwid);
                hwidEl.textContent = '••••••••••••••••';
                hwidEl.className = 'hwid-value masked';
            }
            if (hwidStatus) { hwidStatus.textContent = 'Bound'; hwidStatus.className = 'hwid-status bound'; }
        } else {
            if (hwidEl) {
                hwidEl.setAttribute('data-hwid', '');
                hwidEl.textContent = 'Not bound yet';
                hwidEl.className = 'hwid-value masked';
            }
            if (hwidStatus) { hwidStatus.textContent = 'Unbound'; hwidStatus.className = 'hwid-status unbound'; }
        }

        const subEl = document.getElementById('stat-subscription');
        if (subEl) { subEl.textContent = user.subscription; }
    } else {
        const session = await requireAuth();
        if (!session) return;
        const user = session.user;
        const username = user.user_metadata?.username || user.email.split('@')[0];

        const emailEl = document.getElementById('dash-email');
        if (emailEl) emailEl.textContent = user.email;

        const emailStat = document.getElementById('stat-email');
        if (emailStat) emailStat.textContent = user.email;

        const usernameEl = document.getElementById('stat-username');
        if (usernameEl) usernameEl.textContent = username;

        const memberSince = document.getElementById('stat-member-since');
        if (memberSince) memberSince.textContent = new Date(user.created_at).toLocaleDateString();

        const sb = getSupabase();
        const { data: profile } = await sb.from('profiles').select('hwid, subscription').eq('id', user.id).single();
        const hwidEl = document.getElementById('stat-hwid');
        const hwidStatus = document.getElementById('hwid-status');
        if (profile && profile.hwid) {
            if (hwidEl) {
                hwidEl.setAttribute('data-hwid', profile.hwid);
                hwidEl.textContent = '••••••••••••••••';
                hwidEl.className = 'hwid-value masked';
            }
            if (hwidStatus) { hwidStatus.textContent = 'Bound'; hwidStatus.className = 'hwid-status bound'; }
        } else {
            if (hwidEl) {
                hwidEl.setAttribute('data-hwid', '');
                hwidEl.textContent = 'Not bound yet';
                hwidEl.className = 'hwid-value masked';
            }
            if (hwidStatus) { hwidStatus.textContent = 'Unbound'; hwidStatus.className = 'hwid-status unbound'; }
        }
        const subEl = document.getElementById('stat-subscription');
        if (subEl) {
            const sub = profile?.subscription || 'Free';
            subEl.textContent = sub;
        }
    }
}
