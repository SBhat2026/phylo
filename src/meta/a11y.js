// Polite live region singleton. announce() re-announces identical text by toggling a zero-width suffix.
let region = null; let flip = false;

export function announce(text) {
  const doc = globalThis.document;
  if (!doc) return false;
  if (!region || !region.isConnected) {
    region = doc.createElement('div');
    region.setAttribute('role', 'status'); region.setAttribute('aria-live', 'polite'); region.setAttribute('aria-atomic', 'true');
    region.id = 'phylo-live';
    region.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;padding:0';
    doc.body.appendChild(region);
  }
  flip = !flip;
  region.textContent = text + (flip ? '' : '​');
  return true;
}
