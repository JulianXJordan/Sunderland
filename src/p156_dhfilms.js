// =============================== Addendum 16 §12.4 / §13.6: the dark heroes, staged — the chokepoint held, and the intrusion that outranks the boss ===============================
// Addendum 12 owns the venues, rolls and outcomes; these are films over its existing moments. Skippable; with cuts off, Addendum 12 plays exactly as before.
const DHF_HOLD = ['The four of {F} hold the stair across its width, and wait.', 'Down the passage, four figures stand where the stair narrows. They have been waiting a long time.', 'The way down is held. Four of {F}, arranged like a sentence.'];
const DHF_BACK = ['Behind you, the stair you came down is still open.', 'The way back is still there. It has always been there.', 'Nobody follows you if you climb. That is the offer.'];
const DHF_HORN = ['A horn sounds — not the boss\'s, not yours.', 'Over the noise of the fight, a horn. Then another.', 'Something outranks this fight. A horn says so.'];
const DHF_DOOR = ['The four of {F} come through a door the arena does not have.', 'At the edge of the fight, the air opens, and the Chosen of {F} step through.', 'Four of {F}, walking into someone else\'s battle as if it were theirs.'];
const DHF_NAME = ['Your {S}. Hand it over.', 'We have come for the {S}.', 'The {S}. That is all we want from you. Today.'];
function dhfDecl(line, S, rg) { line = String(line || '').replace(/^“|”$/g, ''); return line.indexOf(S) >= 0 ? line : (line + ' ' + fillS(rg.pick(DHF_NAME), { S })).trim(); }
function dhfFac(fid) { return FAC[fid].n.replace(/^The /, 'the '); }
function dhfLead(A) { const R = dhRec(A.fid); return (A.four || []).find((e) => e.dhOffice === R.severer && !e.dead) || (A.four || [])[0]; }
function dhfCentre(A) { const L = (A.four || []).filter((e) => !e.dead); let x = 0, z = 0; for (const e of L) { x += e.pos.x; z += e.pos.z; } return L.length ? { x: x / L.length, z: z / L.length } : { x: A.px || 0, z: A.pz || 0 }; }
// ---- §12.4 the chokepoint, held ----
{
  const ds = dhStair;
  dhStair = function (D) {
    const r = ds.apply(this, arguments);
    try {
      const A = G._dhAmb; if (G.canonWorld || G.cutsOff || !A || !A.four || !A.four.length || !G.dialog || !G.dialog.dhStair) return r;
      const saved = { dialog: G.dialog, text: (() => { try { return $('dtx').textContent; } catch (e) { return ''; } })() }, fn = dhfFac(A.fid), rg = CUT_RNG(), P = G.P;
      try { $('dialog').classList.add('hidden'); } catch (e) {}
      G.dialog = null; G.paused = false;
      const C = dhfCentre(A), gy = groundY(C.x, C.z), hx = P.pos.x, hz = P.pos.z, dx = C.x - hx, dz = C.z - hz, dl = Math.hypot(dx, dz) || 1;
      for (const e of A.four) faceEach([e], hx, hz);
      const shots = [{ cam: (k) => { const b = 0.55 + k * 0.08; return [lerp(hx, C.x, 0.1) - dz / dl * 2, gy + 1.9, lerp(hz, C.z, 0.1) + dx / dl * 2, C.x, gy + 1.3, C.z]; }, line: fillS(rg.pick(DHF_HOLD), { F: fn }), col: '#e8d8b0', voice: false, d: 3.0 }];
      const each = rg.shuffle(L_DARK_EACH.slice());
      A.four.forEach((e, j) => shots.push({ cam: camClose(e, rg.chance(0.5) ? 0.5 : -0.5, 2.5), who: e.name, line: fill(each[j % each.length], { N: e.name.split(',')[0], F: fn }), col: '#ff9a8a', voice: e, d: 2.3 }));
      const sev = dhfLead(A);
      shots.push({ cam: (k) => { const e = sev; return [e.pos.x - dx / dl * (2.2 - k * 0.3), groundY(e.pos.x, e.pos.z) + 1.7, e.pos.z - dz / dl * (2.2 - k * 0.3), e.pos.x, groundY(e.pos.x, e.pos.z) + (e.h || 2) * 0.82, e.pos.z]; }, who: sev.name, line: dhfDecl(saved.text, A.sk.name, rg), col: '#ff9a8a', voice: sev, d: 4.2 });
      // the way back, shown once by the camera's own framing: the film honours the refusal
      shots.push({ cam: (k) => [C.x - dx / dl * 2 + (-dz / dl) * 1.5, gy + 2.6 + k * 0.8, C.z - dz / dl * 2 + (dx / dl) * 1.5, hx - dx / dl * (6 + k * 4), gy + 1.2, hz - dz / dl * (6 + k * 4)], line: rg.pick(DHF_BACK), col: '#e8d8b0', voice: false, d: 2.8 });
      A.filmed = true; G._dhfStair = (G._dhfStair || 0) + 1;
      playCut(shots, () => {
        G.cut = null; G.dialog = saved.dialog; G.paused = true;
        try { $('dialog').classList.remove('hidden'); } catch (e) {}
        dlgText(saved.text, [['Face them', 'dhgo'], ['Turn back and climb out of the Depths', 'dhrun']]);
      });
    } catch (e) { if (G.dbg) console.log(e); }
    return r;
  };
}
// ---- §13.6 the intrusion: the camera leaves the boss for the arena's edge ----
{
  const da = dhArrive;
  dhArrive = function (A) {
    const r = da.apply(this, arguments);
    try {
      if (G.canonWorld || G.cutsOff || !A || A.venue !== 'boss' || !G.inArena || A.filmed || !A.four || !A.four.length) return r;
      A.filmed = true; const B = A.boss && A.boss.pos ? A.boss : null, fn = dhfFac(A.fid), rg = CUT_RNG(), C = dhfCentre(A), gy = groundY(C.x, C.z);
      for (const e of A.four) e.arrive = Math.max(e.arrive || 0, 0.5);
      const shots = [];
      if (B) shots.push({ cam: camClose(B, 0.5, Math.max(3, (B.h || 3) * 1.1)), line: rg.pick(DHF_HORN), col: '#e8d8b0', voice: false, d: 2.2, fn: () => { try { sfx('boom'); } catch (e) {} } });
      shots.push({ cam: (k) => { const e = k * k * (3 - 2 * k), ang = Math.atan2(C.z, C.x), R0 = Math.hypot(C.x, C.z) * (0.35 + e * 0.35); return [Math.cos(ang) * R0, gy + 2.2 - e * 0.6, Math.sin(ang) * R0, C.x, gy + 1.3, C.z]; }, line: fillS(rg.pick(DHF_DOOR), { F: fn }), col: '#e8d8b0', voice: false, d: 2.8 });
      const sev = dhfLead(A); if (G.P) faceEach([sev], G.P.pos.x, G.P.pos.z);
      shots.push({ cam: camClose(sev, -0.5, 2.4), who: sev.name, line: dhfDecl(A.line, A.sk.name, rg), col: '#ff9a8a', voice: sev, d: 3.6 });
      G._dhfIntr = (G._dhfIntr || 0) + 1;
      playCut(shots, () => { G.cut = null; });
    } catch (e) { if (G.dbg) console.log(e); }
    return r;
  };
}
