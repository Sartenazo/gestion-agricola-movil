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
// Se pregunta "¿cuántas hectáreas haces con la cuba llena?" y de ahí sale el caldo por hectárea (X.V), que es lo que se recuerda.
function abrirCuba(o) {
  const u = o.u, f = u && !usoHa(u) ? usoFac(u) : 0, c = u ? usoCaldo(u) : null, p = o.p;
  const ha = typeof parte !== 'undefined' && parte ? haParte() : 0, L = usoNu(leeLS('cubaL'));
  const V = usoNu((p && p.caldo) || leeLS('caldoHa')) || 0;
  cubaX = { ...o, f, c, un: unidadDe(u ? [u] : usosDeProd(p), o.reg || (p && p.registro)), V: c ? Math.min(Math.max(V || c[0], c[0]), c[1]) : V };
  const dosis = p ? +p.dosis_ha : u ? usoHa(u) : 0;
  $('cubaTitulo').textContent = '🧮 ' + o.nombre;
  $('cubaCuerpo').innerHTML = (u ? `<p class="nota">${esc([u.cultivo, u.plaga].filter(Boolean).join(' · '))}<br>Autorizado: <b>${esc(u.dosis || '—')}</b>${c ? ` · agua <b>${c[0] === c[1] ? c[0] : c[0] + ' - ' + c[1]} litros por hectárea</b>` : ''}</p>` : '') +
    `<div class="fila dos"><label>Hectáreas que voy a tratar<input id="cuA" inputmode="decimal" autocomplete="off" value="${usoTx(ha)}"></label>
      ${f ? `<label>Concentración (${esc(String(u.un).replace(/\s*\(.*/, ''))})<input id="cuK" inputmode="decimal" autocomplete="off" value="${usoTx(+u.dmax || +u.dmin)}"></label>`
      : `<label>Dosis por hectárea<input id="cuD" inputmode="decimal" autocomplete="off" value="${usoTx(dosis)}"></label>`}</div>
    <label>Litros que caben en la cuba<input id="cuL" inputmode="decimal" autocomplete="off" placeholder="Por ejemplo 1000" value="${usoTx(L)}"></label>
    <label>¿Cuántas hectáreas haces con la cuba llena?<input id="cuH" inputmode="decimal" autocomplete="off" placeholder="Por ejemplo 2"></label>
    <p id="cuN" class="nota"></p>
    <div id="cuRes" class="cu-res"></div><p id="cuAv" class="dz-av oculto"></p>
    <button type="button" class="secundario" data-cerrar-cuba>Cerrar</button>`;
  haCuba(); abrirDlg('dlgCuba'); $('dlgCuba').querySelector('.dialogo-caja').scrollTop = 0; cuentaCuba();
}
function haCuba() { const L = usoNu($('cuL').value); $('cuH').value = cubaX.V && L ? usoTx(L / cubaX.V) : ''; }
function calculaCuba(X, L, V, D, K) {                                        // L litros de cuba · V caldo/ha · D dosis/ha · K concentración
  const a = []; let d = D, prod = 0;
  if (X.f) {
    if (V) { const r = usoCalcula(X.u, K, V, null); d = r.d; a.push(...r.a); prod = L / V * d; }
    else { prod = L * K * X.f; d = 0; const mx = +X.u.dmax || +X.u.dmin || 0; if (K > mx || K < (+X.u.dmin || mx)) a.push('La concentración está fuera de lo autorizado.');
      if (usoTope(X.u)) a.push('El registro pone un máximo por hectárea: escribe cuántas hectáreas haces con la cuba para comprobarlo.'); }
  } else {
    prod = V ? L / V * D : 0;
    if (X.u && D) { const m = usoMax(X.u); if (m && D > m * 1.001) a.push('Dosis por encima del máximo autorizado: ' + usoTx(m) + ' por hectárea.'); }
    if (X.u && X.c && V && (V < X.c[0] || V > X.c[1])) a.push('Los litros de agua por hectárea están fuera de lo autorizado.');
    if (X.p && D) a.push(...avisosProd({ ...X.p, dosis_ha: D }));
  }
  return { d, prod, a, ha: V ? L / V : 0 };
}
function cuentaCuba() {
  const X = cubaX, v = id => ($(id) ? usoNu($(id).value) : 0); if (!X) return;
  const A = v('cuA'), L = v('cuL'), V = X.V, D = v('cuD'), K = v('cuK'), r = calculaCuba(X, L, V, D, K);
  $('cuN').textContent = V ? 'Gastas ' + redLt(V) + ' litros de agua por hectárea.' : '';
  const falta = !X.f && !D ? 'Escribe la dosis por hectárea.' : X.f && !K ? 'Escribe la concentración.' : !L ? 'Escribe los litros que caben en la cuba.' : !V ? 'Escribe cuántas hectáreas haces con la cuba llena.' : '';
  let h = falta ? `<p class="nota">${falta}</p>` : '';
  if (!falta) {
    if (A) {
      const T = A * V, n = Math.floor(T / L + 1e-6), q = T - n * L, resto = q > .5 ? q : 0;
      h = `<small>Para las ${usoTx(A)} hectáreas necesitas</small><strong>${redLt(T)} litros de agua</strong><strong>${esc(cant(A * r.d, X.un))} de producto</strong>
        <div class="cu-parte"><b>Cómo repartirlo:</b>` + (n ? `<div class="cu-lin">🛢 ${n} ${n === 1 ? 'cuba llena' : 'cubas llenas'} de ${redLt(L)} litros: <b>${esc(cant(r.prod, X.un))}</b>${n > 1 ? ' en cada una' : ''}</div>` : '') +
        (resto ? `<div class="cu-lin">🛢 ${n ? 'Otra' : 'Una cuba'} con ${redLt(resto)} litros de agua: <b>${esc(cant(resto / V * r.d, X.un))}</b></div>` : '') + '</div>';
    } else h = `<small>En una cuba llena de ${redLt(L)} litros echa</small><strong>${esc(cant(r.prod, X.un))}</strong><span>Escribe las hectáreas para saber el total.</span>`;
  }
  $('cuRes').innerHTML = h;
  $('cuAv').textContent = r.a.join(' '); $('cuAv').classList.toggle('oculto', !r.a.length);
}
$('cubaCuerpo').addEventListener('input', e => {
  const X = cubaX, L = usoNu($('cuL').value); if (!X) return;
  if (e.target.id === 'cuH') { const H = usoNu(e.target.value); X.V = H && L ? L / H : 0; }
  if (e.target.id === 'cuL') { if (X.V) haCuba(); else { const H = usoNu($('cuH').value); if (H && L) X.V = L / H; } }
  cuentaCuba();
  if (L) guardaLS('cubaL', String(L));
  if (X.V && e.target.id === 'cuH') guardaLS('caldoHa', usoTx(X.V));
});
const cerrarCuba = () => { cubaX = null; cerrarDlg('dlgCuba'); };
$('cubaCuerpo').addEventListener('click', e => { if (e.target.closest('[data-cerrar-cuba]')) cerrarCuba(); });
$('cubaCerrar').addEventListener('click', cerrarCuba);
