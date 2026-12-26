// The night summary: a picture of the finished game in the table's style (felt, brass frame, gold),
// made on the phone with a canvas and shared to the group chat with the phone's own share menu.
(function () {
  const T = s => (window.tr ? window.tr(s) : s);
  const W = 1080;
  const C = {
    felt1: '#236444', felt2: '#164a32', felt3: '#0e3021', gold1: '#f3d77e', gold2: '#d4a441', gold3: '#a87a26',
    brass: '#6e4b14', text: '#f4efe2', muted: '#b5c9bc', win: '#7fe39a', lose: '#ff8b7b',
  };
  const DISPLAY = '"Playfair Display", Georgia, serif', BODY = '"Outfit", system-ui, sans-serif';

  // what the picture says: the standings and up to three highlights of the night
  function facts(g) {
    const r = ranking(g);
    const P = g.players;
    const live = g.rounds.length ? gameLive(g) : null;
    const tiles = [];
    let big = null;
    g.rounds.forEach(rd => (rd.points || []).forEach((p, i) => { if (p > 0 && (!big || p > big.pts)) big = { i, pts: p }; }));
    if (big) tiles.push({ emb: 'burst', big: '+' + big.pts, label: 'Største runde', who: P[big.i] });
    if (live) {
      const S = live.stats;
      const hot = S.map((st, i) => ({ i, v: st.hot })).sort((a, b) => b.v - a.v)[0];
      if (hot && hot.v >= 2) tiles.push({ emb: 'flame', big: `${hot.v} i træk`, label: 'Vinderstime', who: P[hot.i] });
      const c = S.map((st, i) => ({ i, w: st.callWins, n: st.calls })).filter(q => q.n >= 2).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0];
      const third = nightThird(g); if (third) tiles.push({ emb: 'rise', big: third.value, label: third.title, who: third.who });
      // fill the row with the night's archetypes
      P.forEach((p, i) => { const a = live.archetypes[i][0]; if (a && tiles.length < 3) tiles.push({ emb: a.emoji, big: a.name, label: 'Arketype', who: p, small: true }); });
    }
    const grp = g.groupId && loadGroups().find(x => x.id === g.groupId);
    return { r, tiles: tiles.slice(0, 3), grp };
  }

  // the avatar SVG as an image the canvas can draw
  const avatarImg = (i, arch) => new Promise(res => {
    const svg = avatarSvg(i, arch).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" ');
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });

  // The poster: the round table from the game, everyone in their seat with their plate, the winner in the middle.
  async function draw(g) {
    const f = facts(g);
    const H = 1350, CX = W / 2;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const at = (txt, cx, y, font, col, align = 'center', ls = 0) => { x.font = font; x.fillStyle = col; x.textAlign = align; x.letterSpacing = ls + 'px'; x.fillText(txt, cx + (align === 'center' ? ls / 2 : 0), y); x.letterSpacing = '0px'; };
    const fit = (txt, max, font) => { x.font = font; let t = String(txt); while (x.measureText(t).width > max && t.length > 2) t = t.slice(0, -2) + '…'; return t; };
    const goldText = (txt, cx, y, size) => {
      x.font = `800 ${size}px ${DISPLAY}`; x.textAlign = 'center';
      const gr = x.createLinearGradient(0, y - size * .8, 0, y + size * .1);
      gr.addColorStop(0, '#fff1c2'); gr.addColorStop(.5, '#f3d77e'); gr.addColorStop(1, '#c9952f');
      x.fillStyle = gr; x.fillText(txt, cx, y);
    };
    const diamond = (cx, cy, r, col) => { x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillStyle = col; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); };
    const rule = (cx, y, half, col) => {
      const gr = x.createLinearGradient(cx - half, 0, cx + half, 0);
      gr.addColorStop(0, 'rgba(212,164,65,0)'); gr.addColorStop(.5, col); gr.addColorStop(1, 'rgba(212,164,65,0)');
      x.strokeStyle = gr; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - half, y); x.lineTo(cx + half, y); x.stroke();
    };
    const grain = (n, x0, y0, w, h) => { for (let k = 0; k < n; k++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.028)'; x.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, 1.5, 1.5); } };

    // room: dark green with a lamp over the table
    x.fillStyle = '#0d2c1f'; x.fillRect(0, 0, W, H);
    const lamp = x.createRadialGradient(CX, 660, 60, CX, 680, 820);
    lamp.addColorStop(0, 'rgba(40,112,76,.8)'); lamp.addColorStop(.6, 'rgba(18,60,40,.3)'); lamp.addColorStop(1, 'rgba(3,14,9,.7)');
    x.fillStyle = lamp; x.fillRect(0, 0, W, H);
    grain(12000, 0, 0, W, H);
    x.strokeStyle = 'rgba(212,164,65,.85)'; x.lineWidth = 1.5; x.strokeRect(44, 44, W - 88, H - 88);
    x.strokeStyle = 'rgba(212,164,65,.3)'; x.lineWidth = 1; x.strokeRect(56, 56, W - 112, H - 112);

    // header
    const lang = window.getLang && getLang() === 'en' ? 'en-GB' : 'da-DK';
    at(fit((f.grp ? f.grp.name : T('Eget spil')).toUpperCase(), W - 240, `800 22px ${BODY}`), CX, 128, `800 22px ${BODY}`, '#d4a441', 'center', 10);
    at(T('Aftenens whist'), CX, 204, `800 68px ${DISPLAY}`, '#f4efe2');
    const date = new Date(g.createdAt).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const sub = [date.charAt(0).toUpperCase() + date.slice(1), g.finalScores ? T('indtastet resultat') : `${g.rounds.length} ${T(g.rounds.length === 1 ? 'runde' : 'runder')}`].join('  ·  ');
    at(fit(sub, W - 240, `500 25px ${BODY}`), CX, 248, `500 25px ${BODY}`, 'rgba(244,239,226,.72)');

    // ---- the table
    const n = g.players.length, TY = 690, small = n <= 4;
    // with 4 (or 8) at the table the seats sit on the diagonals, so no one is out at the side
    // and every plate can sit straight above or below its person
    const TURN = n % 4 === 0 ? Math.PI / n : 0;
    const FELT = small ? 232 : 218, RIM = small ? 266 : 250, SEAT = small ? 304 : n <= 6 ? 290 : 296;
    const PS = small ? 160 : n <= 6 ? 124 : 100; // person size
    // shadow under the table
    x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 70; x.shadowOffsetY = 26;
    x.fillStyle = '#3a1f0c'; x.beginPath(); x.arc(CX, TY, RIM, 0, Math.PI * 2); x.fill(); x.restore();
    // wooden rail with brass edges
    const wood = x.createRadialGradient(CX, TY - 60, FELT - 10, CX, TY, RIM + 4);
    wood.addColorStop(0, '#3a1f0c'); wood.addColorStop(.35, '#8a5630'); wood.addColorStop(.7, '#5e3417'); wood.addColorStop(1, '#2e180a');
    x.fillStyle = wood; x.beginPath(); x.arc(CX, TY, RIM, 0, Math.PI * 2); x.fill();
    const hl = x.createLinearGradient(0, TY - RIM, 0, TY + RIM);
    hl.addColorStop(0, 'rgba(255,220,170,.22)'); hl.addColorStop(.5, 'rgba(255,220,170,0)'); hl.addColorStop(1, 'rgba(0,0,0,.25)');
    x.fillStyle = hl; x.beginPath(); x.arc(CX, TY, RIM, 0, Math.PI * 2); x.arc(CX, TY, FELT, 0, Math.PI * 2, true); x.fill();
    x.strokeStyle = '#d4a441'; x.lineWidth = 2.5; x.beginPath(); x.arc(CX, TY, RIM - 1, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(243,215,126,.9)'; x.lineWidth = 3; x.beginPath(); x.arc(CX, TY, FELT + 2, 0, Math.PI * 2); x.stroke();
    // felt
    const felt = x.createRadialGradient(CX, TY - 70, 20, CX, TY, FELT);
    felt.addColorStop(0, '#2f8457'); felt.addColorStop(.65, '#1b5c3c'); felt.addColorStop(1, '#103d29');
    x.fillStyle = felt; x.beginPath(); x.arc(CX, TY, FELT, 0, Math.PI * 2); x.fill();
    x.save(); x.beginPath(); x.arc(CX, TY, FELT, 0, Math.PI * 2); x.clip(); grain(4000, CX - FELT, TY - FELT, FELT * 2, FELT * 2);
    const inner = x.createRadialGradient(CX, TY, FELT * .7, CX, TY, FELT); inner.addColorStop(0, 'rgba(0,0,0,0)'); inner.addColorStop(1, 'rgba(0,0,0,.35)');
    x.fillStyle = inner; x.fillRect(CX - FELT, TY - FELT, FELT * 2, FELT * 2); x.restore();
    x.strokeStyle = 'rgba(243,215,126,.25)'; x.lineWidth = 1; x.beginPath(); x.arc(CX, TY, FELT - 16, 0, Math.PI * 2); x.stroke();

    // centre of the felt: the winner
    const winners = f.r.filter(p => p.place === 1);
    const cr = 34, cy0 = TY - 92;
    x.save(); x.shadowColor = 'rgba(246,221,143,.6)'; x.shadowBlur = 36;
    const cg = x.createRadialGradient(CX - cr * .35, cy0 - cr * .4, 4, CX, cy0, cr);
    cg.addColorStop(0, '#fff4cc'); cg.addColorStop(.32, '#f3d77e'); cg.addColorStop(.7, '#d4a441'); cg.addColorStop(1, '#a87a26');
    x.fillStyle = cg; x.beginPath(); x.arc(CX, cy0, cr, 0, Math.PI * 2); x.fill(); x.restore();
    const s2 = (cr * 1.15) / 24;
    x.save(); x.translate(CX - 12 * s2, cy0 - 12 * s2); x.scale(s2, s2); x.strokeStyle = '#6e4b14'; x.lineWidth = 1.7; x.lineCap = 'round'; x.lineJoin = 'round';
    x.stroke(new Path2D(EMBLEMS.crown)); x.restore();
    at(T(winners.length > 1 ? 'Aftenens vindere' : 'Aftenens vinder').toUpperCase(), CX, TY - 26, `700 16px ${BODY}`, 'rgba(243,215,126,.8)', 'center', 7);
    const wn = winners.map(p => p.name).join(' & ');
    let size = 66; x.font = `800 ${size}px ${DISPLAY}`;
    while (x.measureText(wn).width > FELT * 1.6 && size > 34) { size -= 2; x.font = `800 ${size}px ${DISPLAY}`; }
    goldText(wn, CX, TY + 38, size);
    rule(CX, TY + 70, 90, 'rgba(243,215,126,.7)'); diamond(CX, TY + 70, 4, '#f3d77e');
    at(`${fmt(winners[0].pts)} point`, CX, TY + 110, `700 28px ${BODY}`, '#7fe39a');

    // seats: person facing the middle, plate on the outside
    const live = g.rounds.length ? gameLive(g) : null;
    const imgs = await Promise.all(g.players.map((p, i) => avatarImg(i, live && live.archetypes[i][0] ? live.archetypes[i][0].id : undefined)));
    const pts = g.finalScores || g.players.map((p, i) => g.rounds.reduce((a, rd) => a + ((rd.points || [])[i] || 0), 0));
    const winSet = new Set(winners.map(p => p.name));
    // place per seat, the same ranking as the result page (ties share a place)
    const sorted = [...pts].sort((p, q) => q - p);
    const places = pts.map(v => sorted.indexOf(v) + 1);
    g.players.forEach((name, i) => {
      const a = Math.PI / 2 + TURN + (i * 2 * Math.PI) / n;
      const sx = CX + SEAT * Math.cos(a), sy = TY + SEAT * Math.sin(a);
      if (imgs[i]) {
        x.save(); x.translate(sx, sy); x.rotate(a - Math.PI / 2);
        x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16; x.shadowOffsetY = 6;
        x.drawImage(imgs[i], -PS / 2, -PS / 2, PS, PS); x.restore();
      }
      // brass plate with a dark end-cap for the points
      const isWin = winSet.has(name);
      const pf = `800 ${n <= 4 ? 25 : 21}px ${BODY}`, ptf = `800 ${n <= 4 ? 25 : 21}px ${BODY}`;
      const nm = fit(name, 190, pf); x.font = pf; const nw = x.measureText(nm).width;
      const pv = fmt(pts[i]); x.font = ptf; const pw = Math.max(46, x.measureText(pv).width + 30);
      const ph = small ? 46 : 40, crownW = 12;
      const plw = 10 + crownW + nw + 14 + pw;
      const above = sy < TY - 4;
      const py = above ? sy - PS / 2 - ph + 6 : sy + PS / 2 - 22;
      const px = Math.min(Math.max(sx - plw / 2, 72), W - 72 - plw);
      x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 14; x.shadowOffsetY = 5;
      const bg = x.createLinearGradient(0, py, 0, py + ph);
      bg.addColorStop(0, '#fbe7a6'); bg.addColorStop(.45, '#e3b85a'); bg.addColorStop(.55, '#d4a441'); bg.addColorStop(1, '#b98a2e');
      x.fillStyle = bg; x.beginPath(); x.roundRect(px, py, plw, ph, ph / 2); x.fill(); x.restore();
      x.strokeStyle = '#6e4b14'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(px, py, plw, ph, ph / 2); x.stroke();
      const capX = px + plw - pw;
      const cap = x.createLinearGradient(0, py, 0, py + ph); cap.addColorStop(0, '#2b1b0d'); cap.addColorStop(1, '#0a120e');
      x.fillStyle = cap; x.beginPath(); x.roundRect(capX, py + 1, pw - 1, ph - 2, [0, ph / 2, ph / 2, 0]); x.fill();
      x.fillStyle = 'rgba(255,240,200,.45)'; x.fillRect(capX - 1, py + 2, 1, ph - 4);
      const ty = py + ph / 2 + (n <= 4 ? 9 : 8);
      at(nm, px + 10 + crownW, ty, pf, '#2a1a06', 'left');
      at(pv, capX + pw / 2, ty, ptf, pts[i] > 0 ? '#7fe39a' : pts[i] < 0 ? '#ff8b7b' : '#f4efe2');
    });

    // highlights under the table: three columns, thin gold dividers, no boxes
    const tiles = f.tiles.filter(t => !t.small);
    if (tiles.length) {
      const L = 140, R = W - 140, colW = (R - L) / tiles.length, ty = 1166;
      rule(CX, ty - 78, (R - L) / 2, 'rgba(212,164,65,.5)');
      tiles.forEach((t, k) => {
        const cx = L + colW * (k + .5);
        if (k) { x.fillStyle = 'rgba(212,164,65,.4)'; x.fillRect(L + colW * k, ty - 50, 1.5, 106); }
        goldText(T(t.big), cx, ty, 46);
        // the label shrinks its spacing, then its size, until it fits the column
        const lab = T(t.label).toUpperCase(); let lsz = 16, lls = 5;
        const lw = () => { x.font = `800 ${lsz}px ${BODY}`; x.letterSpacing = lls + 'px'; const w = x.measureText(lab).width; x.letterSpacing = '0px'; return w; };
        while (lw() > colW - 24 && (lls > 2 || lsz > 12)) { if (lls > 2) lls--; else lsz--; }
        at(lab, cx, ty + 32, `800 ${lsz}px ${BODY}`, '#d4a441', 'center', lls);
        at(fit(t.who, colW - 30, `600 23px ${BODY}`), cx, ty + 62, `600 23px ${BODY}`, '#f4efe2');
      });
    }

    // signature
    // signature: the app's spade coin sitting on the bottom frame line
    const logo = await new Promise(res => {
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSvg('x').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '));
    });
    if (logo) {
      const LS = 64, ly = H - 50;
      const px0 = x.getImageData(CX - 90, ly, 1, 1).data; x.fillStyle = `rgb(${px0[0]},${px0[1]},${px0[2]})`; x.beginPath(); x.arc(CX, ly, LS / 2 + 12, 0, Math.PI * 2); x.fill(); // break the frame lines
      x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 12; x.shadowOffsetY = 3; x.drawImage(logo, CX - LS / 2, ly - LS / 2, LS, LS); x.restore();
    }
    return cv;
  }

  // Make the picture and open the phone's share menu (or save it, where sharing files isn't possible).
  window.shareNight = async g => {
    try { if (document.fonts) { await document.fonts.load(`800 40px ${DISPLAY}`); await document.fonts.load(`700 30px ${BODY}`); } } catch {}
    const cv = await draw(g);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) return showMessage(T('Billedet kunne ikke laves.'));
    const file = new File([blob], 'whist-aften.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: T('Aftenens whist') }); } catch (e) { if (e && e.name !== 'AbortError') showMessage(T('Kunne ikke dele billedet.')); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'whist-aften.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  window.nightCanvas = draw; // used for the preview in tests
})();
