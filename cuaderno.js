// Cuaderno de campo: SOLO LECTURA. Copia que manda la oficina (sin DNI/CIF ni datos de contacto).
(function () {
  var datos = null, q = '', anio = '';
  function fd(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (d || ''); }
  function fg(g) { return String(g || '').replace('T', ' ').slice(0, 16); }
  function anioDe(e) { var m = /^(\d{4})/.exec(e.fecha || ''); return String(e.anio || (m ? m[1] : '')); }
  function texto(e) {
    return [e.fecha, e.paraje, e.parcela, e.poligono, e.cultivo, e.tarea, e.equipo, e.empresa, e.aplicador, e.observaciones, e.orden,
      (e.lines || []).map(function (l) { return l.producto; }).join(' ')].join(' ').toLowerCase();
  }
  function campo(t, v) { return (v === undefined || v === null || String(v) === '' || v === 0) ? '' : '<div class="cq-f"><span>' + esc(t) + '</span><b>' + esc(v) + '</b></div>'; }
  function tarjeta(e) {
    var lines = (e.lines || []).map(function (l) {
      var agua = /^agua de riego/i.test(l.producto || '');
      return '<li><b>' + esc(agua ? 'Agua de riego' : l.producto) + '</b>' + (l.dosis ? (agua ? ' · ' + esc(l.dosis) + ' m³/ha' : ' · dosis ' + esc(l.dosis)) : '') + (l.litros ? ' · ' + esc(l.litros) + (agua ? ' m³' : ' l/kg') : '') + '</li>';
    }).join('');
    var sitio = [e.paraje, e.parcela ? 'parcela ' + e.parcela : '', e.poligono ? 'pol. ' + e.poligono : ''].filter(Boolean).join(' · ');
    function sec(k, h) { return h ? '<div class="cq-sec sec s-' + k + '">' + h + '</div>' : ''; }
    return '<div class="tarjeta cq"><div class="cq-cab"><b>' + esc(fd(e.fecha)) + '</b><span>' + esc(e.tarea || '') + '</span></div>' +
      sec('emp', campo('Empresa', e.empresa)) +
      sec('par', (sitio ? '<div class="cq-sitio">' + esc(sitio) + '</div>' : '') + campo('Cultivo', e.cultivo) + campo('Superficie', e.ha ? e.ha + ' ha' : '')) +
      sec('tra', campo('Equipo', e.equipo) + campo('Aplicador', e.aplicador)) +
      sec('pro', lines ? '<ul class="cq-prod">' + lines + '</ul>' : '') + sec('obs', campo('Observaciones', e.observaciones)) + '</div>';
  }
  function lista() {
    var es = (datos && datos.entradas) || [], t = q.trim().toLowerCase();
    var r = es.filter(function (e) { return (!anio || anioDe(e) === anio) && (!t || texto(e).indexOf(t) >= 0); });
    r.sort(function (a, b) { return String(b.fecha || '').localeCompare(String(a.fecha || '')); });
    document.getElementById('cqLista').innerHTML = r.length ? r.map(tarjeta).join('') : '<p class="cq-vacio">No hay entradas con ese filtro.</p>';
    document.getElementById('cqCuenta').textContent = r.length + ' de ' + es.length + ' entradas';
  }
  function mensaje(t) { document.getElementById('vCuaderno').innerHTML = '<div class="tarjeta">' + esc(t) + '</div>'; }
  function pantalla(aviso) {
    var es = (datos && datos.entradas) || [], anios = [];
    es.forEach(function (e) { var a = anioDe(e); if (a && anios.indexOf(a) < 0) anios.push(a); });
    anios.sort().reverse();
    document.getElementById('vCuaderno').innerHTML =
      '<div class="tarjeta cq-aviso">' + (aviso ? '<div>' + esc(aviso) + '</div>' : '') +
      '<div>Datos actualizados a <b>' + esc(fg(datos.generado)) + '</b> · solo lectura</div></div>' +
      '<div class="fila dos cq-filtros"><input id="cqBuscar" type="search" placeholder="Buscar…" value="' + esc(q) + '">' +
      '<select id="cqAnio"><option value="">Todos los años</option>' +
      anios.map(function (a) { return '<option value="' + esc(a) + '"' + (a === anio ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') +
      '</select></div><div id="cqCuenta" class="cq-cuenta"></div><div id="cqLista"></div>';
    document.getElementById('cqBuscar').addEventListener('input', function (ev) { q = ev.target.value; lista(); });
    document.getElementById('cqAnio').addEventListener('change', function (ev) { anio = ev.target.value; lista(); });
    lista();
  }
  window.abrirCuaderno = async function () {
    mostrar('vCuaderno', 'Cuaderno de campo', 'Solo lectura');
    if (sesion && sesion.demo) return mensaje('En el modo de prueba no hay cuaderno de campo.');
    var guardado = null;
    try { guardado = await BD.leer('cuaderno'); } catch (e) {}
    datos = guardado && guardado.entradas && guardado.entradas.length ? guardado : null; q = ''; anio = '';
    if (datos) pantalla(''); else mensaje('Cargando…');
    if (!navigator.onLine) return datos ? pantalla('Sin conexión: se muestra la última copia guardada.') : mensaje('Sin conexión y todavía no hay copia guardada en este móvil.');
    try {
      var r = await Sync.buzonGet({ accion: 'cuaderno', nombre: sesion.nombre, codigo: sesion.codigo, desde: datos ? String(datos.generado) : '' });
      if (!r.ok) {
        if (r.error === 'sinpermiso') {
          try { await BD.guardar('cuaderno', { formato: 'cuaderno-campo', generado: '', entradas: [] }); } catch (e) {}
          return mensaje('No tienes permiso para ver el cuaderno de campo. Pídelo en la oficina.');
        }
        if (r.error === 'anulado') return mensaje('Este móvil está dado de baja en la oficina.');
        return datos ? pantalla('') : mensaje('La oficina todavía no ha enviado el cuaderno de campo.');
      }
      if (!r.igual && r.cuaderno) { datos = r.cuaderno; try { await BD.guardar('cuaderno', datos); } catch (e) {} }
      if (!datos || !datos.entradas || !datos.entradas.length) return mensaje('El cuaderno de campo está vacío.');
      pantalla('');
    } catch (e) {
      if (datos) pantalla('No se ha podido actualizar: se muestra la última copia guardada.');
      else mensaje('No se puede conectar con el buzón. Mira que haya cobertura.');
    }
  };
})();
