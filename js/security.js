/* Connection + VPN check + Discord login webhook */

const DISCORD_WEBHOOK = 'https://canary.discord.com/api/webhooks/1577940064556683294/2ROcWFWL9E0StyWqrw6QARS4blqYYMtQz8wXLdu-ND939k1EzGA5oTZGmntVSMPiN0kd';
const VPN_BLOCK_KEY = 's_vpn_ok';

async function fetchIpInfo() {
    try {
        const r = await fetch('https://ipapi.co/json/', { cache: 'no-store' });
        if (!r.ok) throw new Error('ipapi fail');
        return await r.json();
    } catch {
        try {
            const r2 = await fetch('https://ip-api.com/json/?fields=status,message,query,country,city,isp,proxy,hosting');
            const d = await r2.json();
            return {
                ip: d.query,
                country_name: d.country,
                city: d.city,
                org: d.isp,
                vpn: !!(d.proxy || d.hosting),
                proxy: !!d.proxy,
                hosting: !!d.hosting
            };
        } catch {
            return null;
        }
    }
}

function isVpnOrProxy(info) {
    if (!info) return false;
    if (info.vpn || info.proxy || info.hosting) return true;
    if (info.security && (info.security.vpn || info.security.proxy || info.security.tor || info.security.hosting)) return true;
    const org = (info.org || info.isp || '').toLowerCase();
    const vpnHints = ['vpn', 'proxy', 'tor', 'digitalocean', 'amazon', 'google cloud', 'microsoft azure', 'ovh', 'hetzner', 'linode', 'vultr', 'contabo', 'm247', 'datacamp', 'nordvpn', 'expressvpn', 'surfshark', 'mullvad', 'proton'];
    return vpnHints.some(h => org.includes(h));
}

function showVpnBlock() {
    document.body.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05050c;color:#cbd5e1;font-family:Inter,system-ui,sans-serif;padding:24px;text-align:center;">
      <div style="max-width:420px;background:rgba(14,14,28,0.95);border:1px solid rgba(239,68,68,0.35);border-radius:14px;padding:32px 28px;">
        <div style="font-size:28px;margin-bottom:12px;color:#ef4444;">Access Denied</div>
        <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin-bottom:8px;">VPN / Proxy / Hosting connections are not allowed.</p>
        <p style="font-size:13px;color:#64748b;">Disable your VPN and reload the page to continue.</p>
      </div>
    </div>`;
}

async function checkConnectionOnFirstVisit() {
    if (sessionStorage.getItem(VPN_BLOCK_KEY) === '1') return true;

    const info = await fetchIpInfo();
    if (!info) {
        sessionStorage.setItem(VPN_BLOCK_KEY, '1');
        return true;
    }

    if (isVpnOrProxy(info)) {
        showVpnBlock();
        return false;
    }

    sessionStorage.setItem(VPN_BLOCK_KEY, '1');
    try { localStorage.setItem('s_last_ip', info.ip || info.query || ''); } catch {}
    return true;
}

function buildLoginPayload(user, info) {
    const ip = (info && (info.ip || info.query)) || localStorage.getItem('s_last_ip') || 'unknown';
    const country = (info && (info.country_name || info.country)) || '—';
    const city = (info && info.city) || '—';
    const isp = (info && (info.org || info.isp)) || '—';
    const vpnFlag = info && isVpnOrProxy(info) ? 'Yes' : 'No';

    return {
        username: 'S Executor',
        embeds: [{
            title: 'New Login — S Executor',
            color: 0x7c3aed,
            fields: [
                { name: 'User', value: String(user.username || '—'), inline: true },
                { name: 'Email', value: String(user.email || '—'), inline: true },
                { name: 'Role', value: String(user.role || 'Free'), inline: true },
                { name: 'IP', value: '||' + ip + '||', inline: true },
                { name: 'Location', value: city + ', ' + country, inline: true },
                { name: 'ISP', value: String(isp).slice(0, 60), inline: true },
                { name: 'VPN/Proxy detected', value: vpnFlag, inline: true },
                { name: 'Time', value: new Date().toISOString(), inline: false }
            ],
            footer: { text: 'S Executor Auth' },
            timestamp: new Date().toISOString()
        }]
    };
}

async function sendLoginWebhook(user) {
    const info = await fetchIpInfo();
    const payload = buildLoginPayload(user, info);
    const body = JSON.stringify(payload);

    // 1) Direct attempt
    try {
        const res = await fetch(DISCORD_WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body
        });
        if (res.ok || res.status === 204) return;
    } catch (_) {}

    // 2) Fallback via corsproxy (so browser CORS does not block the webhook)
    try {
        await fetch('https://corsproxy.io/?' + encodeURIComponent(DISCORD_WEBHOOK), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body
        });
        return;
    } catch (_) {}

    // 3) Last resort: no-cors (fire-and-forget; may still deliver)
    try {
        await fetch(DISCORD_WEBHOOK, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body
        });
    } catch (e) {
        console.warn('Webhook send failed', e);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkConnectionOnFirstVisit();
});
