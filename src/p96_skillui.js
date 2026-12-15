// ---------- replacing a skill: press and hold a skill to read what it does; forgetting one asks first ----------
function skTipEl() {
  let d = null; try { d = $('sktip'); } catch (e) {}
  if (!d && typeof document !== 'undefined' && document.body && document.createElement) { try { d = document.createElement('div'); d.id = 'sktip'; document.body.appendChild(d); } catch (e) { d = null; } }
  return d;
}
function skTipShow(i, btn) {
  const sk = G.P && G.P.kit && G.P.kit[i], d = skTipEl(); if (!sk || !d || !d.style) return;
  d.innerHTML = '<b>' + esc(sk.name) + '</b>' + (sk.tier > 1 ? ' <span class="hint">tier ' + sk.tier + '</span>' : '') + '<br>' + esc(skillDesc(sk));
  d.style.display = 'block';
  try { const r = btn.getBoundingClientRect(), h = d.offsetHeight || 80; d.style.top = Math.max(8, r.top - h - 10) + 'px'; } catch (e) {}
}
function skTipHide() { const d = skTipEl(); if (d && d.style) d.style.display = 'none'; }
{
  // remember the replace-a-skill screen so "No, go back" can return to it
  const dt = dlgText;
  dlgText = function (text, opts) {
    dt(text, opts);
    try {
      if (G.dialog && G.dialog.special && (opts || []).some((o) => /^forget:/.test(o[1]))) {
        G.dialog._skTxt = text; G.dialog._skOpts = opts;
        const tx = $('dtx'); if (tx && tx.appendChild && document.createElement) { const h = document.createElement('div'); h.className = 'hint'; h.style.marginTop = '6px'; h.textContent = G.touch ? 'Press and hold a skill to read what it does.' : 'Hover or press and hold a skill to read what it does.'; tx.appendChild(h); }
        for (const b of $('dopts').querySelectorAll('[data-d^="forget:"]')) { const sk = G.P.kit[+b.dataset.d.slice(7)]; if (sk) b.title = skillDesc(sk); }
      }
    } catch (e) {}
  };
  const dc = dialogClick;
  dialogClick = function (e) {
    if (G._skHeld) { G._skHeld = false; return; } // the press-and-hold that showed the description is not a choice
    const t = e && e.target && e.target.closest && e.target.closest('[data-d]'), D = G.dialog;
    if (t && D && D.special) {
      const a = t.dataset.d;
      if (a.indexOf('forget:') === 0) {
        const i = +a.slice(7), old = G.P.kit[i]; if (!old) return dc(e);
        dt('Forget ' + old.name + ' to learn ' + D.special.name + '? ' + old.name + ' will be gone for good. — ' + skillDesc(old), [['Yes, forget ' + old.name, 'forgetok:' + i], ['No, go back', 'forgetback']]);
        return;
      }
      if (a.indexOf('forgetok:') === 0) { skTipHide(); return dc({ target: { closest: () => ({ dataset: { d: 'forget:' + a.slice(9) } }) } }); }
      if (a === 'forgetback') { dlgText(D._skTxt || '', D._skOpts || []); return; }
    }
    return dc(e);
  };
}
// press and hold (touch or mouse) on a "Forget …" button shows that skill's description
if (typeof document !== 'undefined' && document.addEventListener) {
  let tm = null, held = null;
  const btnOf = (e) => e.target && e.target.closest && e.target.closest('#dopts [data-d^="forget:"]');
  document.addEventListener('pointerdown', (e) => { const b = btnOf(e); if (!b) return; clearTimeout(tm); held = null; tm = setTimeout(() => { held = b; G._skHeld = true; skTipShow(+b.dataset.d.slice(7), b); }, 420); }, true);
  const end = () => { clearTimeout(tm); if (held) { held = null; setTimeout(skTipHide, 1800); } };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('contextmenu', (e) => { if (btnOf(e)) e.preventDefault(); }, true);
  document.addEventListener('mouseover', (e) => { const b = btnOf(e); if (b && !G.touch) skTipShow(+b.dataset.d.slice(7), b); }, true);
  document.addEventListener('mouseout', (e) => { if (btnOf(e) && !G.touch) skTipHide(); }, true);
}
