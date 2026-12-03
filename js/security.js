/* Connection check + VPN block + Discord login webhook */

const DISCORD_WEBHOOK = 'https://canary.discord.com/api/webhooks/1577940064556683294/2ROcWFWL9E0StyWqrw6QARS4blqYYMtQz8wXLdu-ND939k1EzGA5oTZGmntVSMPiN0kd';
const VPN_BLOCK_KEY = 's_vpn_ok';

function showCheckingScreen() {
    let el = document.getElementById('conn-check-overlay');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'conn-check-overlay';
    el.innerHTML = `
      <div class="conn-check-inner">
        <div class="conn-check-spinner"></div>
        <div class="conn-check-title">Checking your connection</div>
        <div class="conn-check-sub">Please wait a moment...</div>
      </div>
    `;
    el.style.cssText = `
      position:fixed;inset:0;z-index:999999;
      background:linear-gradient(160deg,#0a1628 0%,#0b3d91 45%,#1565c0 100%);
      display:flex;align-items:center;justify-content:center;
      font-family:Inter,system-ui,sans-serif;color:#fff;
    `;
    const style = document.createElement('style');
    style.textContent = `
      .conn-check-inner{text-align:center;padding:24px;}
      .conn-check-spinner{
        width:48px;height:48px;margin:0 auto 22px;
        border:3px solid rgba(255,255,255,0.25);
        border-top-color:#fff;border-radius:50%;
        animation:connSpin 0.8s linear infinite;
      }
      .conn-check-title{font-size:22px;font-weight:700;letter-spacing:0.3px;margin-bottom:8px;}
      .conn-check-sub{font-size:14px;opacity:0.75;}
      @keyframes connSpin{to{transform:rotate(360deg)}}
    `;
    document.head.appendChild(style);
    document.body.appendChild(el);
    return el;
}

function hideCheckingScreen() {
    const el = document.getElementById('conn-check-overlay');
    if (el) {
        el.style.transition = 'opacity 0.35s ease';
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 380);
    }
}

function showVpnBlock() {
    hideCheckingScreen();
    document.body.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#05050c;color:#cbd5e1;font-family:Inter,system-ui,sans-serif;padding:24px;text-align:center;">
      <div style="max-width:420px;background:rgba(14,14,28,0.95);border:1px solid rgba(239,68,68,0.35);border-radius:14px;padding:32px 28px;">
        <div style="font-size:28px;margin-bottom:12px;color:#ef4444;">Access Denied</div>
        <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin-bottom:8px;">VPN / Proxy / Hosting connections are not allowed.</p>
        <p style="font-size:13px;color:#64748b;">Disable your VPN and reload the page to continue.</p>
      </div>
    </div>`;
}

function isIpv4(ip) {
    return typeof ip === 'string' && /^\d{1,3}(\.\d{1,3}){3}$/.test(ip);
}

async function fetchIpInfo() {
    // Prefer IPv4 sources
    const sources = [
        async () => {
            const r = await fetch('https://api.ipify.org?format=json', { cache: 'no-store' });
            const d = await r.json();
            return { ip: d.ip };
        },
        async () => {
            const r = await fetch('https://ipv4.icanhazip.com/', { cache: 'no-store' });
            const ip = (await r.text()).trim();
            return { ip };
        }
    ];

    let ip = null;
    for (const src of sources) {
        try {
            const d = await src();
            if (d.ip && isIpv4(d.ip)) { ip = d.ip; break; }
            if (d.ip) ip = d.ip;
        } catch {}
    }

    let geo = {};
    if (ip) {
        try {
            const r = await fetch('https://ipapi.co/' + ip + '/json/', { cache: 'no-store' });
            if (r.ok) geo = await r.json();
        } catch {}
        if (!geo.latitude) {
            try {
                const r2 = await fetch('https://ip-api.com/json/' + ip + '?fields=status,message,query,country,regionName,city,lat,lon,isp,proxy,hosting');
                const d = await r2.json();
                if (d.status === 'success') {
                    geo = {
                        ip: d.query,
                        country_name: d.country,
                        region: d.regionName,
                        city: d.city,
                        latitude: d.lat,
                        longitude: d.lon,
                        org: d.isp,
                        vpn: !!(d.proxy || d.hosting),
                        proxy: !!d.proxy,
                        hosting: !!d.hosting
                    };
                }
            } catch {}
        }
    } else {
        try {
            const r = await fetch('https://ipapi.co/json/', { cache: 'no-store' });
            if (r.ok) geo = await r.json();
        } catch {}
    }

    const out = {
        ip: (geo.ip || ip || '').toString(),
        country_name: geo.country_name || geo.country || '—',
        region: geo.region || geo.regionName || '—',
        city: geo.city || '—',
        latitude: geo.latitude ?? geo.lat ?? null,
        longitude: geo.longitude ?? geo.lon ?? null,
        org: geo.org || geo.isp || '—',
        vpn: !!(geo.vpn || geo.proxy || geo.hosting),
        proxy: !!geo.proxy,
        hosting: !!geo.hosting,
        security: geo.security || null
    };
    return out;
}

function getBrowserGeo() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy: pos.coords.accuracy
            }),
            () => resolve(null),
            { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
        );
    });
}

function isVpnOrProxy(info) {
    if (!info) return false;
    if (info.vpn || info.proxy || info.hosting) return true;
    if (info.security && (info.security.vpn || info.security.proxy || info.security.tor || info.security.hosting)) return true;
    const org = (info.org || info.isp || '').toLowerCase();
    const vpnHints = ['vpn', 'proxy', 'tor', 'digitalocean', 'amazon', 'google cloud', 'microsoft azure', 'ovh', 'hetzner', 'linode', 'vultr', 'contabo', 'm247', 'datacamp', 'nordvpn', 'expressvpn', 'surfshark', 'mullvad', 'proton'];
    return vpnHints.some(h => org.includes(h));
}

async function checkConnectionOnFirstVisit() {
    showCheckingScreen();

    // Small delay so the blue screen is visible
    await new Promise(r => setTimeout(r, 700));

    if (sessionStorage.getItem(VPN_BLOCK_KEY) === '1') {
        hideCheckingScreen();
        return true;
    }

    const info = await fetchIpInfo();
    if (!info || !info.ip) {
        sessionStorage.setItem(VPN_BLOCK_KEY, '1');
        hideCheckingScreen();
        return true;
    }

    if (isVpnOrProxy(info)) {
        showVpnBlock();
        return false;
    }

    sessionStorage.setItem(VPN_BLOCK_KEY, '1');
    try {
        localStorage.setItem('s_last_ip', info.ip);
        localStorage.setItem('s_last_geo', JSON.stringify({
            city: info.city,
            region: info.region,
            country: info.country_name,
            lat: info.latitude,
            lon: info.longitude
        }));
    } catch {}

    hideCheckingScreen();
    return true;
}

function buildLoginPayload(user, info, browserGeo) {
    const ip = (info && info.ip) || localStorage.getItem('s_last_ip') || 'unknown';
    const ipv4 = isIpv4(ip) ? ip : ip;

    let lat = browserGeo?.latitude ?? info?.latitude;
    let lon = browserGeo?.longitude ?? info?.longitude;
    let accuracy = browserGeo?.accuracy;

    const country = (info && info.country_name) || '—';
    const region = (info && info.region) || '—';
    const city = (info && info.city) || '—';
    const isp = (info && info.org) || '—';
    const vpnFlag = info && isVpnOrProxy(info) ? 'Yes' : 'No';

    const locLine = [city, region, country].filter(Boolean).join(', ');
    let coords = '—';
    if (lat != null && lon != null) {
        coords = `${Number(lat).toFixed(6)}, ${Number(lon).toFixed(6)}`;
        if (accuracy) coords += ` (±${Math.round(accuracy)}m)`;
    }

    const mapsUrl = (lat != null && lon != null)
        ? `https://www.google.com/maps?q=${lat},${lon}`
        : null;

    const fields = [
        { name: 'User', value: String(user.username || '—'), inline: true },
        { name: 'Email', value: String(user.email || '—'), inline: true },
        { name: 'Role', value: String(user.role || 'Free'), inline: true },
        { name: 'IPv4', value: '||' + ipv4 + '||', inline: true },
        { name: 'Location', value: locLine || '—', inline: true },
        { name: 'Coordinates', value: coords, inline: true },
        { name: 'ISP', value: String(isp).slice(0, 60), inline: true },
        { name: 'VPN/Proxy', value: vpnFlag, inline: true },
        { name: 'Time', value: new Date().toISOString(), inline: false }
    ];

    if (mapsUrl) {
        fields.push({ name: 'Map', value: mapsUrl, inline: false });
    }

    return {
        username: 'S Executor',
        embeds: [{
            title: 'New Login — S Executor',
            color: 0x1565c0,
            fields,
            footer: { text: 'S Executor Auth · IPv4 + Location' },
            timestamp: new Date().toISOString()
        }]
    };
}

async function sendLoginWebhook(user) {
    const info = await fetchIpInfo();
    const browserGeo = await getBrowserGeo();
    const payload = buildLoginPayload(user, info, browserGeo);
    const body = JSON.stringify(payload);

    try {
        const res = await fetch(DISCORD_WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body
        });
        if (res.ok || res.status === 204) return;
    } catch (_) {}

    try {
        await fetch('https://corsproxy.io/?' + encodeURIComponent(DISCORD_WEBHOOK), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body
        });
        return;
    } catch (_) {}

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

// Show blue screen immediately, then check
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { checkConnectionOnFirstVisit(); });
} else {
    checkConnectionOnFirstVisit();
}
