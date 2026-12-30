// Проверка перевода по частям. Ничего не рисует, только сравнивает.
window.CHECK = (() => {
  const noacc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  const clean = s => s.toLowerCase().replace(/[’ʼ`´‘]/g, "'").replace(/ ?' ?/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
  // слова с их местом в ответе: «l'» отдельно, «appeler» отдельно
  const words = s => [...s.replace(/[’ʼ`´‘]/g, "'").matchAll(/[\p{L}\p{N}]+'?/gu)].map(m => ({ w: m[0].toLowerCase(), a: m.index, b: m.index + m[0].length }));
  // (а|б|) раскрывается во все сочетания
  function expand(p) {
    let depth = 0, start = -1;
    for (let i = 0; i < p.length; i++) {
      if (p[i] === '(' && !depth++) start = i;
      else if (p[i] === ')' && !--depth) {
        const inner = p.slice(start + 1, i), alts = []; let d = 0, cur = '';
        for (const c of inner) { if (c === '(') d++; if (c === ')') d--; if (c === '|' && !d) { alts.push(cur); cur = '' } else cur += c }
        alts.push(cur);
        const tails = expand(p.slice(i + 1)), out = [];
        for (const a of alts) for (const x of expand(a)) for (const t of tails) out.push(p.slice(0, start) + x + t);
        return out;
      }
    }
    return [p];
  }
  const near = (a, b) => { // отличаются одной буквой
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    let j = 0; while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
    return Math.max(a.length, b.length) - i - j <= 1;
  };
  const price = (a, b) => a === b ? 0 : noacc(a) === noacc(b) ? .1 : near(a, b) ? .7 : 1.2;
  function align(u, v) { // таблица расстояний между словами ответа и образца
    const n = u.length, m = v.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i || j) D[i][j] = Math.min(i ? D[i - 1][j] + 1 : 1e9, j ? D[i][j - 1] + 1 : 1e9, i && j ? D[i - 1][j - 1] + price(u[i - 1], v[j - 1]) : 1e9);
    return D;
  }
  const same = (a, b) => Math.abs(a - b) < 1e-6;
  function steps(u, v) {
    const D = align(u, v), out = []; let i = u.length, j = v.length;
    while (i || j) {
      if (i && j && same(D[i][j], D[i - 1][j - 1] + price(u[i - 1], v[j - 1]))) { i--; j--; out.push([i, j, price(u[i], v[j])]) }
      else if (i && same(D[i][j], D[i - 1][j] + 1)) { i--; out.push([i, -1, 1]) }
      else { j--; out.push([-1, j, 1]) }
    }
    return out.reverse();
  }
  function check(ph, answer) {
    const U = words(answer), u = U.map(x => x.w), N = u.length;
    const parts = ph.p.map(p => [...new Set(expand(p).map(x => x.replace(/ +/g, ' ').trim()))].map(x => ({ t: x, w: words(x).map(y => y.w) })));
    // best[k][i]: как дёшево первые k частей укладываются в первые i слов
    let best = Array(N + 1).fill(1e9), back = []; best[0] = 0;
    parts.forEach((vs, k) => {
      const nb = Array(N + 1).fill(1e9), bk = Array(N + 1).fill(null);
      for (let i = 0; i <= N; i++) if (best[i] < 1e9) for (const v of vs) {
        const D = align(u.slice(i), v.w);
        for (let j = i; j <= N; j++) { const c = best[i] + D[j - i][v.w.length]; if (c < nb[j] - 1e-9) { nb[j] = c; bk[j] = [i, v] } }
      }
      best = nb; back[k] = bk;
    });
    let end = N; const res = [];
    for (let k = parts.length - 1; k >= 0; k--) {
      const [i, v] = back[k][end], seg = U.slice(i, end), st = steps(seg.map(x => x.w), v.w);
      const cost = st.reduce((s, x) => s + x[2], 0), vw = words(v.t);
      // подряд идущие расхождения собираются в одну поправку
      const runs = [];
      for (const [a, b, c] of st) {
        const l = runs.at(-1), bad = c > 0;
        if (l && l.bad === bad) { a >= 0 && l.u.push(a); b >= 0 && l.v.push(b) } else runs.push({ bad, u: a >= 0 ? [a] : [], v: b >= 0 ? [b] : [] });
      }
      const cut = (L, idx, src) => idx.length ? src.slice(L[idx[0]].a, L[idx.at(-1)].b) : '';
      res.unshift({ ok: cost < 1e-6, soft: cost > 1e-6 && st.every(x => x[2] <= .1), empty: !seg.length, sample: v.t,
        runs: runs.map(r => ({ bad: r.bad, u: cut(seg, r.u, answer.replace(/[’ʼ`´‘]/g, "'")), v: cut(vw, r.v, v.t) })) });
      end = i;
    }
    const text = noacc(clean(answer)), ok = res.every(r => r.ok || r.soft);
    const hit = L => L.filter(([re]) => new RegExp(noacc(re)).test(text)).map(x => x[1]);
    let errs = ok ? [] : hit(ph.e); if (!ok && !errs.length) errs = hit(window.PACK.common || []);
    return { ok, soft: ok && res.some(r => r.soft), parts: res, errs };
  }
  return { check, expand, clean };
})();
