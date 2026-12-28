// Ficha del producto (como la del ordenador, sin cobertura) y calculadora de la cuba.
// Los datos llegan con las listas de la oficina (cat_usos: S textos, R usos, F fichas).
let fichaX = null, cubaX = null;

const parteCult = () => (typeof parte !== 'undefined' && parte ? cultivosParte() : []);
const conBbch = t => (/^bbch/i.test(t) ? t : 'BBCH ' + t);
const conSaltos = t => esc(t).replace(/\r\n|\r|\n/g, '<br>');

// true si hay datos del producto en el móvil; si no, app.js abre la ficha del Ministerio como antes
function abrirFichaPropia(registro, nombre, id) {
  const reg = String(registro || '').trim(), F = USOS && USOS.F && USOS.F[reg];
  if (!F) return false;
  const [nom, titular, comp, estado, ins, cad, cond, idp] = F;
  const U = usosDeProd({ id_producto: id, registro: reg }), mios = parteCult();
  U.forEach(u => { u.mio = mios.some(m => cultOk(m, u.cultivo)); });
  U.sort((a, b) => (b.mio ? 1 : 0) - (a.mio ? 1 : 0));                       // primero los cultivos del parte
  fichaX = { reg, nombre: nombre || nom, U, ins, cad };
  $('fichaTitulo').textContent = nombre || nom;
  const fila = (t, v) => v ? `<div class="fi-caja"><small>${t}</small><b>${v}</b></div>` : '';
  const C = [...new Set(U.map(u => u.cultivo))];
  $('fichaCuerpo').innerHTML = `<p class="fi-cab"><b>${esc(reg)}</b> · ${esc(nom)}</p>
    ${estado && estado !== 'Vigente' ? `<p class="dz-av">⚠ En el Registro figura como «${esc(estado)}».</p>` : ''}
    <details class="fi-uso"><summary><b>Datos del producto</b><span class="fi-mas">▾ detalle</span></summary><div class="fi-dos">
      ${fila('Estado', esc(estado))}${fila('Inscripción', esc(ins))}${fila('Caducidad', esc(cad))}${fila('Titular', esc(titular))}</div>
      ${fila('Composición', esc(comp))}${cond ? `<div class="fi-caja"><small>Condiciones generales</small>${conSaltos(cond)}</div>` : ''}</details>
    <h3 class="dz-tit">Usos autorizados (${U.length})</h3>
    <p class="nota">Solo se puede usar en estos cultivos; en cualquier otro <b>no está autorizado</b>.</p>
    ${U.length ? `<div class="fi-chips">${C.slice(0, 40).map(c => `<button type="button" data-fichip="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <input id="fiBuscar" type="search" placeholder="🔎 Cultivo o plaga…" autocomplete="off">` : ''}
    <div id="fiUsos"></div>
    ${idp ? `<a class="nota fi-pdf" href="${URL_FICHA + encodeURIComponent(idp)}" target="_blank" rel="noopener">Ver el PDF del Ministerio (necesita cobertura)</a>` : ''}`;
  $('fichaMin').classList.add('oculto'); $('fichaCuerpo').classList.remove('oculto');
  pintarUsosFicha(''); abrirDlg('dlgFicha'); $('fichaCuerpo').scrollTop = 0;
  return true;
}
function pintarUsosFicha(q) {
  const X = fichaX, T = cuN(q).split(' ').filter(Boolean);
  const L = X.U.map((u, i) => [u, i]).filter(([u]) => T.every(t => cuN(u.cultivo + ' ' + u.plaga).includes(t)));
  const caja = (t, v) => `<div class="fi-caja"><small>${t}</small><b>${esc(v || '-')}</b></div>`;
  $('fiUsos').innerHTML = L.slice(0, 60).map(([u, i]) => `<details class="fi-uso${u.mio ? ' mio' : ''}" ${L.length <= 2 ? 'open' : ''}><summary>
      <b>🌱 ${esc(u.cultivo)}</b><span class="fi-plaga">🐞 ${esc(u.plaga || 'Sin especificar')}</span>
      <span>Dosis <b class="fi-d">${esc(u.dosis || '—')}</b>${/^\d+$/.test(u.plazo) ? ' · plazo ' + u.plazo + ' días' : ''}</span>
      ${u.ambito || u.bbch ? `<span>🏠 ${esc([u.ambito, u.bbch && conBbch(u.bbch)].filter(Boolean).join(' · '))}</span>` : ''}
      ${u.mio ? '<span class="fi-mio">✔ Cultivo de este parte</span>' : ''}<span class="fi-mas">▾ detalle</span></summary>
    <div class="fi-dos">${caja('Dosis', u.dosis)}${caja('Caldo', u.caldo)}${caja('Nº aplicaciones', u.aplic)}${caja('Intervalo', u.interv)}
      ${caja('Plazo de seguridad', /^\d+$/.test(u.plazo) ? u.plazo + ' días' : u.plazo === '--' ? '' : u.plazo)}${caja('Modo de aplicación', u.metodo)}</div>
    <div class="fi-caja"><small>Condiciones de este uso</small>${conSaltos(u.cond || '-')}</div>
    <button type="button" class="principal" data-ficuba="${i}">🧮 Calcular la cuba</button></details>`).join('') +
    (L.length > 60 ? `<p class="nota">Se ven 60 de ${L.length}: escribe el cultivo o la plaga para encontrar el tuyo.</p>` : '') ||
    '<p class="nota">Ningún uso con ese nombre.</p>';
}
$('fichaCuerpo').addEventListener('input', e => { if (e.target.id === 'fiBuscar') pintarUsosFicha(e.target.value); });
$('fichaCuerpo').addEventListener('click', e => {
  const c = e.target.closest('[data-fichip]'), b = e.target.closest('[data-ficuba]');
  if (c) { $('fiBuscar').value = c.dataset.fichip; return pintarUsosFicha(c.dataset.fichip); }
  if (b) abrirCuba({ nombre: fichaX.nombre, reg: fichaX.reg, u: fichaX.U[+b.dataset.ficuba] });
});

// ---- calculadora: cuánto producto se echa en los litros de agua que uno ponga ----
const leeLS = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const guardaLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
function unidadDe(L, reg) {                                                       // litros, kilos o "litros o kilos" si el registro no lo aclara
  const s = new Set(L.map(u => /^\s*(l|ml|cc)\s*\//i.test(u.un) ? 'l' : /^\s*(kg|g)\s*\//i.test(u.un) ? 'k' : ''));
  let t = s.size === 1 ? [...s][0] : '';
  if (!t) {                                                                  // dosis en %: lo dice el tipo de formulado, p. ej. [SC] líquido, [WG] sólido
    const m = /\[(\w\w)\]/.exec(((USOS && USOS.F && USOS.F[String(reg || '').trim()]) || [])[2] || ''), f = m ? m[1].toUpperCase() : '';
    t = /^(SC|SL|EC|EW|OD|ME|SE|CS|ZC|EO|OL|FS)$/.test(f) ? 'l' : /^(WP|WG|SP|SG|GR|DP|WS)$/.test(f) ? 'k' : '';
  }
  return ({ l: ['litros', 'ml'], k: ['kilos', 'g'] })[t] || ['litros o kilos', 'ml o g'];
}
const cant = (v, un) => { const t = usoTx(Math.round(v * 1000) / 1000) || '0'; return t + ' ' + un[0] + (v < 1 && v > 0 ? ' (' + Math.round(v * 1000) + ' ' + un[1] + ')' : ''); };
const redLt = v => fmt(Math.round(v));
// o = { nombre, u } desde un uso de la ficha, o { nombre, p } desde un producto del parte.
// La dosis y los litros de caldo por hectárea salen de la ficha técnica; las hectáreas, del parte.
function usoDelProducto(p) {                                                 // el uso elegido; si no se eligió, el del cultivo del parte cuando no hay duda
  const U = usosDeProd(p), k = u => [u.cultivo, u.plaga, u.dosis].filter(Boolean).join(' · '), e = p.uso && U.find(u => k(u) === p.uso);
  if (e) return e;
  const c = parteCult(), L = c.length === 1 ? delProblema(U.filter(u => cultOk(c[0], u.cultivo))) : [];
  return L.length && L.every(u => u.dosis === L[0].dosis && u.caldo === L[0].caldo) ? L[0] : null;
}
const rangoLt = c => c[0] === c[1] ? redLt(c[0]) : redLt(c[0]) + ' a ' + redLt(c[1]);
function abrirCuba(o) {
  const p = o.p, u = o.u || (p && usoDelProducto(p)) || null, f = u && !usoHa(u) ? usoFac(u) : 0, c = u ? usoCaldo(u) : null;
  const ha = typeof parte !== 'undefined' && parte ? haParte() : 0, rec = usoNu((p && p.caldo) || leeLS('caldoHa'));
  const V = c ? (rec >= c[0] && rec <= c[1] ? rec : c[0]) : rec, mx = u ? +u.dmax || +u.dmin : 0;
  cubaX = { ...o, u, f, c, modo: 'ha', un: unidadDe(u ? [u] : usosDeProd(p), o.reg || (p && p.registro)) };
  const K = f && p && p.uso && p.caldo && +p.dosis_ha ? Math.min(mx, p.dosis_ha / p.caldo / f) : mx, dosis = p ? +p.dosis_ha : u ? usoHa(u) : 0;
  $('cubaTitulo').textContent = '🧮 ' + o.nombre;
  $('cubaCuerpo').innerHTML = (p && typeof parte !== 'undefined' && parte ? cajaAvisos(avisosProd(p).filter(z => z.no)) : '') + (u ? `<p class="nota">${esc([u.cultivo, u.plaga].filter(Boolean).join(' · '))}<br>Ficha técnica: dosis <b>${esc(u.dosis || '—')}</b>${c ? ` · caldo <b>${rangoLt(c)} l/ha</b>` : ''}</p>` : '') +
    `<div class="cu-modo"><button type="button" data-cumodo="ha">Sé las hectáreas</button><button type="button" data-cumodo="lt">Sé los litros de caldo</button></div>
    <div class="fila dos"><label id="cuAl">Hectáreas a tratar<input id="cuA" inputmode="decimal" autocomplete="off" value="${usoTx(ha)}"></label>
      <label id="cuTl">Litros de caldo que preparo<input id="cuT" inputmode="decimal" autocomplete="off" placeholder="Por ejemplo 2000"></label>
      ${f ? `<label>Dosis (${esc(String(u.un).replace(/\s*\(.*/, ''))})<input id="cuK" inputmode="decimal" autocomplete="off" value="${usoTx(K)}"></label>`
      : `<label>Dosis por hectárea<input id="cuD" inputmode="decimal" autocomplete="off" value="${usoTx(dosis)}"></label>`}</div>
    <div class="fila dos"><label>Litros de caldo por hectárea<input id="cuV" inputmode="decimal" autocomplete="off" placeholder="Por ejemplo 500" value="${usoTx(V)}"></label>
      <label>Litros que caben en la cuba<input id="cuL" inputmode="decimal" autocomplete="off" placeholder="Por ejemplo 1000" value="${usoTx(usoNu(leeLS('cubaL')))}"></label></div>
    <p class="nota">${c ? `La ficha técnica pide <b>${rangoLt(c)}</b> litros de caldo por hectárea. Pon los que gasta tu máquina.` : 'La ficha técnica no dice los litros de caldo: pon los que gasta tu máquina. Orientativo: herbicidas 200 a 400, insecticidas y fungicidas 300 a 500, árboles 500 a 1000.'} Caldo es el agua con el producto ya mezclado.</p>
    <details class="cu-ayuda"><summary>¿No sabes cuántos gastas?</summary><label>¿Cuántas hectáreas haces con la cuba llena?<input id="cuH" inputmode="decimal" autocomplete="off" placeholder="Por ejemplo 2"></label></details>
    <div id="cuRes" class="cu-res"></div><p id="cuAv" class="dz-av oculto"></p>
    <button type="button" class="secundario" data-cerrar-cuba>Cerrar</button>`;
  modoCuba('ha'); abrirDlg('dlgCuba'); $('dlgCuba').querySelector('.dialogo-caja').scrollTop = 0;
}
function modoCuba(m) {
  cubaX.modo = m; $('cuAl').classList.toggle('oculto', m !== 'ha'); $('cuTl').classList.toggle('oculto', m !== 'lt');
  $('cubaCuerpo').querySelectorAll('[data-cumodo]').forEach(b => b.classList.toggle('activo', b.dataset.cumodo === m));
  cuentaCuba();
}
function calculaCuba(X, L, V, D, K) {                                        // L litros de cuba · V caldo/ha · D dosis/ha · K concentración
  const a = []; let d = D, prod = 0;
  if (X.f) {
    if (V) { const r = usoCalcula(X.u, K, V, null); d = r.d; a.push(...r.a); prod = L / V * d; }
    else { prod = L * K * X.f; d = 0; const mx = +X.u.dmax || +X.u.dmin || 0; if (K > mx || K < (+X.u.dmin || mx)) a.push('La concentración está fuera de lo autorizado.');
      if (usoTope(X.u)) a.push('El registro pone un máximo por hectárea: escribe los litros de caldo por hectárea para comprobarlo.'); }
  } else {
    prod = V ? L / V * D : 0;
    if (X.u && !X.p && D) { const m = usoMax(X.u); if (m && D > m * 1.001) a.push('Dosis por encima del máximo autorizado: ' + usoTx(m) + ' por hectárea.'); }
    if (X.u && X.c && V && (V < X.c[0] || V > X.c[1])) a.push('Los litros de caldo por hectárea no son los de la ficha técnica.');
    if (X.p && D) a.push(...avisosProd({ ...X.p, dosis_ha: D }).filter(z => z.no).map(z => z.t));
  }
  return { d, prod, a, ha: V ? L / V : 0 };
}
// total de caldo = hectáreas x litros por hectárea; producto = dosis x hectáreas; por cuba, lo que toca a sus litros
function repartoCuba(X, A, T, L, V, D, K) {
  const lt = X.modo === 'lt', r = calculaCuba(X, L || V || 1, V, D, K), porL = V ? r.d / V : K * X.f, tot = lt ? T : A * V;
  const n = L ? Math.floor(tot / L + 1e-6) : 0, q = L ? tot - n * L : 0;
  return { a: r.a, tot, ha: lt ? (V ? T / V : 0) : A, prod: tot * porL, n, cuba: L * porL, resto: q > .5 ? q : 0, prodResto: q * porL };
}
function cuentaCuba() {
  const X = cubaX, v = id => ($(id) ? usoNu($(id).value) : 0); if (!X) return;
  const lt = X.modo === 'lt', A = v('cuA'), T = v('cuT'), L = v('cuL'), V = v('cuV'), D = v('cuD'), K = v('cuK');
  const falta = lt && !T ? 'Escribe los litros de caldo que vas a preparar.' : !lt && !A ? 'Escribe las hectáreas.' : X.f ? (!K ? 'Escribe la dosis.' : !V && !lt ? 'Escribe los litros de caldo por hectárea.' : '') : !D ? 'Escribe la dosis por hectárea.' : !V ? 'Escribe los litros de caldo por hectárea.' : '';
  const r = repartoCuba(X, A, T, L, V, D, K);
  $('cuRes').innerHTML = falta ? `<p class="nota">${falta}</p>` :
    `<small>${lt ? `Con ${redLt(T)} litros de caldo` : `Para ${usoTx(A)} hectáreas necesitas`}</small>` + (lt ? (r.ha ? `<strong>tratas ${usoTx(r.ha)} hectáreas</strong>` : '') : `<strong>${redLt(r.tot)} litros de caldo</strong>`) +
    `<strong>${esc(cant(r.prod, X.un))} de producto</strong>` + (L ? `<div class="cu-parte"><b>Cuánto producto echar en la cuba:</b>` +
      (r.n ? `<div class="cu-lin">🛢 ${r.n} ${r.n === 1 ? 'cuba llena' : 'cubas llenas'} de ${redLt(L)} litros: <b>${esc(cant(r.cuba, X.un))}</b>${r.n > 1 ? ' en cada una' : ''}</div>` : '') +
      (r.resto ? `<div class="cu-lin">🛢 ${r.n ? 'La última' : 'Una cuba'}, hasta ${redLt(r.resto)} litros: <b>${esc(cant(r.prodResto, X.un))}</b></div>` : '') + '</div>' : '<span>Pon los litros de la cuba para saber cuánto echar en cada una.</span>');
  $('cuAv').textContent = r.a.join(' '); $('cuAv').classList.toggle('oculto', !r.a.length);
}
$('cubaCuerpo').addEventListener('input', e => {
  if (!cubaX) return;
  const L = usoNu($('cuL').value), H = usoNu($('cuH').value);
  if (e.target.id === 'cuV') $('cuH').value = '';
  if (H && L && (e.target.id === 'cuH' || e.target.id === 'cuL')) $('cuV').value = usoTx(L / H);
  if (e.target.id === 'cuL' && L) guardaLS('cubaL', String(L));
  if (/^cu[VHL]$/.test(e.target.id) && (e.target.id !== 'cuL' || H) && usoNu($('cuV').value)) guardaLS('caldoHa', $('cuV').value);
  cuentaCuba();
});
$('cubaCuerpo').addEventListener('click', e => { const b = e.target.closest('[data-cumodo]'); if (b && cubaX) modoCuba(b.dataset.cumodo); });
const cerrarCuba = () => { cubaX = null; cerrarDlg('dlgCuba'); };
$('cubaCuerpo').addEventListener('click', e => { if (e.target.closest('[data-cerrar-cuba]')) cerrarCuba(); });
$('cubaCerrar').addEventListener('click', cerrarCuba);
