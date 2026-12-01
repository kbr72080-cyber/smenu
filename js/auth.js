/* S Executor — Auth module */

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
    if (loading) {
        btn.classList.add('loading');
        btn.disabled = true;
    } else {
        btn.classList.remove('loading');
        btn.disabled = false;
    }
}

function toast(msg, type) {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const t = document.createElement('div');
    t.className = 'toast toast-' + (type || 'info');
    t.textContent = msg;
    container.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3500);
}

async function handleSignUp(e) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) { showAlert('auth-alert', 'Backend not configured', 'error'); return; }

    const username = document.getElementById('signup-username').value.trim();
    const email    = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm  = document.getElementById('signup-confirm').value;

    hideAlert('auth-alert');

    if (!username || username.length < 3) {
        showAlert('auth-alert', 'Username must be at least 3 characters', 'error'); return;
    }
    if (!email) {
        showAlert('auth-alert', 'Enter a valid email', 'error'); return;
    }
    if (password.length < 6) {
        showAlert('auth-alert', 'Password must be at least 6 characters', 'error'); return;
    }
    if (password !== confirm) {
        showAlert('auth-alert', 'Passwords do not match', 'error'); return;
    }

    const btn = e.target.querySelector('button[type="submit"]');
    setLoading(btn, true);

    const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { username } }
    });

    setLoading(btn, false);

    if (error) {
        showAlert('auth-alert', error.message, 'error');
        return;
    }

    showAlert('auth-alert', 'Account created! Check your email to verify, then log in.', 'success');
    setTimeout(() => { window.location.href = 'index.html'; }, 2500);
}

async function handleLogin(e) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) { showAlert('auth-alert', 'Backend not configured', 'error'); return; }

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    hideAlert('auth-alert');

    if (!email || !password) {
        showAlert('auth-alert', 'Enter email and password', 'error'); return;
    }

    const btn = e.target.querySelector('button[type="submit"]');
    setLoading(btn, true);

    const { data, error } = await sb.auth.signInWithPassword({ email, password });

    setLoading(btn, false);

    if (error) {
        showAlert('auth-alert', error.message, 'error');
        return;
    }

    toast('Welcome back!', 'success');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
}

async function handleLogout() {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    window.location.href = 'index.html';
}

async function checkSession() {
    const sb = getSupabase();
    if (!sb) return null;
    const { data: { session } } = await sb.auth.getSession();
    return session;
}

async function requireAuth() {
    const session = await checkSession();
    if (!session) {
        window.location.href = 'index.html';
        return null;
    }
    return session;
}

async function redirectIfLoggedIn() {
    const session = await checkSession();
    if (session) window.location.href = 'dashboard.html';
}

async function loadDashboard() {
    const session = await requireAuth();
    if (!session) return;

    const user = session.user;
    const username = user.user_metadata?.username || user.email.split('@')[0];

    const emailEl = document.getElementById('dash-email');
    if (emailEl) emailEl.textContent = user.email;

    const usernameEl = document.getElementById('stat-username');
    if (usernameEl) usernameEl.textContent = username;

    const memberSince = document.getElementById('stat-member-since');
    if (memberSince) memberSince.textContent = new Date(user.created_at).toLocaleDateString();

    const sb = getSupabase();
    const { data: profile } = await sb.from('profiles').select('hwid, subscription').eq('id', user.id).single();

    const hwidEl = document.getElementById('stat-hwid');
    const hwidStatus = document.getElementById('hwid-status');
    if (profile && profile.hwid) {
        if (hwidEl) { hwidEl.textContent = profile.hwid; hwidEl.className = 'stat-value mono'; }
        if (hwidStatus) { hwidStatus.textContent = 'Bound'; hwidStatus.className = 'hwid-status bound'; }
    } else {
        if (hwidEl) { hwidEl.textContent = 'Not bound yet'; hwidEl.className = 'stat-value mono status-inactive'; }
        if (hwidStatus) { hwidStatus.textContent = 'Unbound'; hwidStatus.className = 'hwid-status unbound'; }
    }

    const subEl = document.getElementById('stat-subscription');
    if (subEl) {
        const sub = profile?.subscription || 'Free';
        subEl.textContent = sub;
        subEl.className = 'stat-value ' + (sub !== 'Free' ? 'status-active' : '');
    }
}

function togglePassword(inputId) {
    const inp = document.getElementById(inputId);
    const btn = inp.parentElement.querySelector('.toggle-password');
    if (inp.type === 'password') {
        inp.type = 'text';
        btn.textContent = '○';
    } else {
        inp.type = 'password';
        btn.textContent = '●';
    }
}
