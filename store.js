// 저장소: 기기에 먼저 저장하고, 가족 공용 저장소(구글 시트)가 연결돼 있으면 주고받아요.
window.Store = (() => {
  const LS_DATA = 'fam.data.v1';
  const LS_PEND = 'fam.pending.v1';
  const LS_CONN = 'fam.conn.v1';
  const LS_SINCE = 'fam.since.v1';

  let data = JSON.parse(localStorage.getItem(LS_DATA) || '{}');   // key -> value
  let pending = JSON.parse(localStorage.getItem(LS_PEND) || '[]'); // [{k,v,del}]
  let conn = JSON.parse(localStorage.getItem(LS_CONN) || 'null');  // {url, key}
  let since = Number(localStorage.getItem(LS_SINCE) || 0);
  let status = conn ? 'idle' : 'local';
  let listeners = [];
  let flushTimer = null, busy = false;

  const saveLocal = () => {
    localStorage.setItem(LS_DATA, JSON.stringify(data));
    localStorage.setItem(LS_PEND, JSON.stringify(pending));
  };
  const emit = () => listeners.forEach(f => f());
  const setStatus = s => { if (status !== s) { status = s; emit(); } };

  function get(k) { return data[k]; }
  function list(prefix) {
    const out = [];
    for (const k in data) if (k.startsWith(prefix)) out.push([k, data[k]]);
    return out;
  }
  function put(k, v, by) {
    data[k] = v;
    pending = pending.filter(p => p.k !== k);
    pending.push({ k, v, by });
    saveLocal(); emit(); scheduleFlush();
  }
  function del(k, by) {
    delete data[k];
    pending = pending.filter(p => p.k !== k);
    pending.push({ k, del: true, by });
    saveLocal(); emit(); scheduleFlush();
  }

  function scheduleFlush() {
    if (!conn) { pending = []; saveLocal(); return; }
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 600);
  }

  async function flush() {
    if (!conn || busy || !pending.length) return;
    busy = true; setStatus('busy');
    const ops = pending.slice();
    try {
      const res = await fetch(conn.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ k: conn.key || '', ops }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || 'fail');
      const sent = new Set(ops);
      pending = pending.filter(p => !sent.has(p));
      saveLocal();
      setStatus('ok');
    } catch (e) {
      console.warn('flush', e); setStatus('err');
    } finally {
      busy = false;
      if (pending.length && status !== 'err') scheduleFlush();
    }
  }

  async function pull() {
    if (!conn) return;
    if (pending.length) await flush();
    try {
      setStatus('busy');
      const s = Math.max(0, since - 120000);
      const url = `${conn.url}?k=${encodeURIComponent(conn.key || '')}&since=${s}`;
      const res = await fetch(url);
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || 'fail');
      const pendKeys = new Set(pending.map(p => p.k));
      let changed = false;
      for (const it of j.items) {
        if (pendKeys.has(it.k)) continue;
        if (it.d) { if (it.k in data) { delete data[it.k]; changed = true; } }
        else {
          const v = typeof it.v === 'string' ? JSON.parse(it.v) : it.v;
          if (JSON.stringify(data[it.k]) !== JSON.stringify(v)) { data[it.k] = v; changed = true; }
        }
      }
      since = j.now; localStorage.setItem(LS_SINCE, String(since));
      saveLocal();
      setStatus('ok');
      if (changed) emit();
      return true;
    } catch (e) {
      console.warn('pull', e); setStatus('err'); return false;
    }
  }

  function connect(url, key) {
    conn = url ? { url: url.trim(), key: (key || '').trim() } : null;
    if (conn) localStorage.setItem(LS_CONN, JSON.stringify(conn)); else localStorage.removeItem(LS_CONN);
    since = 0; localStorage.setItem(LS_SINCE, '0');
    status = conn ? 'idle' : 'local'; emit();
    if (!conn) return Promise.resolve(true);
    // 먼저 가족 시트 내용을 받아 오고, 시트에 없는 이 기기만의 기록만 올려요 (기본값이 시트를 덮지 않게)
    const local = data, localPend = pending; data = {}; pending = [];
    return pull().then(ok => {
      if (!ok) { data = local; pending = localPend; saveLocal(); emit(); return ok; }
      for (const k in local) if (!(k in data) && k !== 'cfg:family') { data[k] = local[k]; pending.push({ k, v: local[k] }); }
      saveLocal(); emit(); scheduleFlush(); return ok;
    });
  }

  let pollTimer = null;
  function startPolling() {
    clearInterval(pollTimer);
    pollTimer = setInterval(() => { if (document.visibilityState === 'visible') pull(); }, 20000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
    window.addEventListener('online', () => { flush(); pull(); });
    pull();
  }

  return {
    get, list, put, del, pull, flush, connect, startPolling,
    onChange: f => listeners.push(f),
    get status() { return status; },
    get conn() { return conn; },
    get pendingCount() { return pending.length; },
    exportAll: () => JSON.stringify(data),
  };
})();
