// Service-worker registration + "new version ready" hook.
let waiting = null; const cbs = new Set();
function notify(w) { waiting = w; for (const f of cbs) f(w); }

export function onUpdate(cb) { cbs.add(cb); if (waiting) cb(waiting); return () => cbs.delete(cb); }

export async function register(url = 'sw.js') {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register(url);
    if (reg.waiting && navigator.serviceWorker.controller) notify(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) notify(w); });
    });
    return reg;
  } catch { return null; }
}

// Called from the "reload" button of the update toast.
export function applyUpdate() {
  if (!waiting) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  waiting.postMessage('SKIP_WAITING');
}
