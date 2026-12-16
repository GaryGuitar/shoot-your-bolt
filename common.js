// Shoot Your Bolt: shared code for the player and the card printer.
// Spotify login (PKCE, no server needed), Web API calls, song list loading.
(function () {
  const SCOPES = 'user-read-playback-state user-modify-playback-state streaming user-read-email user-read-private';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('syb_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('syb_' + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem('syb_' + k); } catch (e) {} }
  };

  // The folder this page lives in, e.g. https://name.github.io/shoot-your-bolt/
  const BASE = location.origin + location.pathname.replace(/[^/]*$/, '');
  const REDIRECT = BASE;

  function clientId() {
    return (LS.get('client', '') || (window.SYB_CONFIG && window.SYB_CONFIG.clientId) || '').trim();
  }

  function rand(n) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const a = crypto.getRandomValues(new Uint8Array(n));
    return Array.from(a, x => chars[x % chars.length]).join('');
  }
  async function challenge(v) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
    return btoa(String.fromCharCode(...new Uint8Array(d))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function login(returnTo) {
    const verifier = rand(64);
    LS.set('verifier', verifier);
    LS.set('return', returnTo || '');
    const p = new URLSearchParams({
      response_type: 'code',
      client_id: clientId(),
      scope: SCOPES,
      code_challenge_method: 'S256',
      code_challenge: await challenge(verifier),
      redirect_uri: REDIRECT
    });
    location.href = 'https://accounts.spotify.com/authorize?' + p;
  }

  function saveToken(j) {
    const t = LS.get('token', {}) || {};
    t.access = j.access_token;
    if (j.refresh_token) t.refresh = j.refresh_token;
    t.exp = Date.now() + (j.expires_in || 3600) * 1000;
    LS.set('token', t);
  }

  async function tokenRequest(params) {
    const r = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.error || ('Spotify login failed (' + r.status + ')'));
    saveToken(j);
  }

  // Call on page load. Returns the saved "return to" query string if we just came back from Spotify.
  async function handleRedirect() {
    const q = new URLSearchParams(location.search);
    if (q.get('error')) {
      history.replaceState(null, '', location.pathname + (LS.get('return', '') || ''));
      throw new Error('Spotify login was cancelled or refused: ' + q.get('error'));
    }
    const code = q.get('code');
    if (!code) return null;
    await tokenRequest({
      grant_type: 'authorization_code', code, redirect_uri: REDIRECT,
      client_id: clientId(), code_verifier: LS.get('verifier', '')
    });
    LS.del('verifier');
    const ret = LS.get('return', '') || '';
    LS.del('return');
    return ret;
  }

  function loggedIn() { const t = LS.get('token', null); return !!(t && t.refresh); }
  function logout() { LS.del('token'); }

  async function token() {
    const t = LS.get('token', null);
    if (!t || !t.refresh) throw new Error('Not logged in to Spotify');
    if (!t.access || Date.now() > t.exp - 60000) {
      await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: clientId() });
      return LS.get('token', {}).access;
    }
    return t.access;
  }

  class ApiError extends Error {
    constructor(status, msg, reason) { super(msg); this.status = status; this.reason = reason || ''; }
  }

  async function api(path, opts = {}, retried) {
    const r = await fetch('https://api.spotify.com/v1' + path, {
      method: opts.method || 'GET',
      headers: Object.assign({ Authorization: 'Bearer ' + await token() }, opts.body ? { 'Content-Type': 'application/json' } : {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    if (r.status === 401 && !retried) {
      const t = LS.get('token', {}); t.exp = 0; LS.set('token', t);
      return api(path, opts, true);
    }
    if (r.status === 204 || r.status === 202) return null;
    const text = await r.text();
    let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) {}
    if (!r.ok) {
      const e = j && j.error ? j.error : {};
      throw new ApiError(r.status, e.message || ('Spotify error ' + r.status), e.reason);
    }
    return j;
  }

  // ---------- Song list ----------
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
    return rows.filter(r => r.some(x => x.trim())).map(r => {
      const o = {}; head.forEach((h, i) => o[h] = (r[i] || '').trim()); return o;
    });
  }

  async function loadSongs() {
    const r = await fetch('songs.csv?v=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('Could not load songs.csv');
    return parseCSV(await r.text()).map(s => ({
      card: String(parseInt(s.card, 10)),
      artist: s.artist || '', title: s.title || '', year: s.year || '',
      spotify: s.spotify || '', skip: parseFloat(s.skip) || 0
    })).filter(s => s.card !== 'NaN');
  }

  function trackId(link) {
    const m = String(link).match(/track[/:]([A-Za-z0-9]{22})/) || String(link).match(/^([A-Za-z0-9]{22})$/);
    return m ? m[1] : null;
  }

  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
  const BAD = /\b(live|karaoke|instrumental|acoustic|remix|cover|tribute|demo|sped up|slowed|re recorded|version)\b/;

  // Find the Spotify track for a song. Returns the full track object.
  async function resolve(song) {
    const id = trackId(song.spotify);
    if (id) return api('/tracks/' + id + '?market=from_token');
    const key = norm(song.artist) + '|' + norm(song.title);
    const cache = LS.get('tracks', {});
    if (cache[key]) return cache[key];
    const cleanTitle = song.title.replace(/[()]/g, ' ').replace(/["]/g, '').trim();
    const tries = [`track:"${cleanTitle}" artist:"${song.artist}"`, `${song.title} ${song.artist}`];
    let best = null, bestScore = -1e9;
    for (const q of tries) {
      const j = await api('/search?type=track&limit=10&market=from_token&q=' + encodeURIComponent(q));
      const items = (j && j.tracks && j.tracks.items) || [];
      for (const t of items) {
        if (!t) continue;
        const artists = t.artists.map(a => norm(a.name));
        const na = norm(song.artist), nt = norm(song.title), tn = norm(t.name);
        let s = 0;
        if (artists[0] === na) s += 50; else if (artists.some(a => a === na)) s += 30; else if (artists.some(a => a.includes(na) || na.includes(a))) s += 15; else s -= 100;
        if (tn === nt) s += 30; else if (tn.startsWith(nt) || nt.startsWith(tn)) s += 15; else if (tn.includes(nt)) s += 5; else s -= 40;
        if (BAD.test(tn) && !BAD.test(nt)) s -= 25;
        if (t.album && t.album.album_type === 'compilation') s -= 10;
        if (song.year && t.album && t.album.release_date && t.album.release_date.slice(0, 4) === song.year) s += 8;
        s += (t.popularity || 0) / 10;
        if (s > bestScore) { bestScore = s; best = t; }
      }
      if (bestScore > 60) break;
    }
    if (!best || bestScore < 0) throw new Error('Could not find "' + song.title + '" by ' + song.artist + ' on Spotify. Add its Spotify link to songs.csv.');
    const slim = { uri: best.uri, id: best.id, name: best.name, artists: best.artists.map(a => ({ name: a.name })), album: { name: best.album.name, release_date: best.album.release_date }, external_urls: best.external_urls };
    cache[key] = slim; LS.set('tracks', cache);
    return slim;
  }

  window.SYB = { LS, BASE, REDIRECT, clientId, login, logout, loggedIn, handleRedirect, token, api, ApiError, loadSongs, parseCSV, resolve, trackId };
})();
