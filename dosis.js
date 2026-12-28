// Preguntas de cultivo y plaga y cálculo de la dosis al elegir un producto en Tratamientos.
// Los usos autorizados llegan con las listas de la oficina (cat_usos) y se guardan en el móvil: funciona sin cobertura.
/* ---- cultivos y dosis del Registro de fitosanitarios: LAS MISMAS CUENTAS en el programa y en la app del móvil ---- */
const cuN=t=>String(t==null?'':t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
/* [cultivo propio, el mismo cultivo en el Registro, grupos del Registro que lo incluyen] */
const CUL=(()=>{const I=/^(cereales$|cereales de invierno|herbaceas extensivas)/,V=/^(cereales$|cereales de verano|herbaceas extensivas)/,F=/^(frutales de cascara|arboles y arbustos frutales)/,G=/^(leguminosas$|leguminosas de grano|herbaceas extensivas)/,H=/^(leguminosas$|leguminosas (de grano|forrajeras)|herbaceas extensivas)/,E=/^herbaceas extensivas/,B=/^(bulbos horticolas|horticolas)/;
 return[[/^cebada/,/^cebada/,I],[/^trigo/,/^trigo/,I],[/^avena/,/^avena/,I],[/^centeno/,/^centeno/,I],[/^triticale/,/^triticale/,I],[/^cereal/,/^cereales/,I],[/^maiz dulce/,/^maiz dulce/,/^horticolas/],[/^maiz/,/^maiz$/,V],[/^sorgo/,/^sorgo/,V],
 [/^(vina|vinedo|vid\b|uva)/,/^vid\b/],[/^oliv/,/^oliv/],[/^almendr/,/^almendr/,F],[/^pistach/,/^pistach/,F],[/^(nogal|nuez|nueces)/,/^nogal/,F],[/^avellan/,/^avellan/,F],
 [/^guisante.*(verde|fresco)/,/^guisante verde/,/^(leguminosas$|leguminosas verdes|horticolas)/],[/^guisante/,/^guisante (para grano|proteaginoso)/,G],[/^lentej/,/^lenteja$/,G],[/^garbanz/,/^garbanzo$/,G],[/^yero/,/^yero/,H],[/^veza/,/^veza/,H],
 [/^cebolla/,/^cebolla$/,B],[/^ajo/,/^ajo$/,B],[/^(brocoli|brecol)/,/^brecol/,/^(hortalizas del genero brassica|horticolas)/],[/^colza/,/^colza/,E],[/^girasol/,/^girasol/,E],
 [/^barbecho/,/^barbecho/,/^areas no cultivadas \(agricolas/],[/^forestal/,/^forestal/]]})();
function cultOk(a,b){const x=cuN(a),y=cuN(b);if(!x||!y)return false;if(/^especies vegetales/.test(y))return true;const c=CUL.find(z=>z[0].test(x));if(c)return c[1].test(y)||!!(c[2]&&c[2].test(y));const w=x.split(' ')[0].replace(/s$/,'');return w.length>3&&y.startsWith(w)}
const usoNu=t=>+String(t==null?'':t).replace(/\s/g,'').replace(/^0?\.(?=\d+$)/,'0,').replace(/\.(?=\d{3}\b)/g,'').replace(',','.')||0,usoTx=v=>{const c=Math.round(v*1e8)/1e4,k=Number.isInteger(c)?1e4:1e3;return v?String(Math.round(v*k)/k).replace('.',','):''};
/* dosis por hectárea en l o kg; 0 si el registro la da en %, por hectolitro o en una nota */
function usoHa(u){const v=+u.dmax||+u.dmin||0;if(!v||(u.un&&!/\/\s*ha/i.test(u.un)))return 0;return /^\s*(g|ml|cc)\s*\//i.test(u.un||'')?Math.round(v*100)/1e5:v}
/* litros o kilos de producto por litro de caldo que supone 1 unidad de concentración */
const usoFac=u=>{const n=String(u.un||'').toLowerCase();return n.startsWith('%')?.01:/^(g|ml|cc)\/hl/.test(n)?.00001:/^(kg|l)\/hl/.test(n)?.01:0};
function usoCaldo(u){const re=/(\d[\d.]*(?:,\d+)?)\s*(?:[-–a]\s*(\d[\d.]*(?:,\d+)?))?\s*l(?:itros)?\s*\/\s*ha/i,m=re.exec(u.caldo||'')||re.exec((/caldo[^.]{0,80}/i.exec(u.cond||'')||[''])[0]);if(!m)return null;const a=usoNu(m[1]),b=usoNu(m[2])||a;return a>=20?[Math.min(a,b),Math.max(a,b)]:null}
/* dosis máxima por hectárea que digan las condiciones (0 = no la dicen) */
function usoTope(u){let t=0;const re=/(?:dosis|sobrepasar|superar)[^0-9;]{0,70}(\d+(?:,\d+)?)(?:\s*[-–]\s*(\d+(?:,\d+)?))?\s*(l|kg|g|ml)\b[^\/;0-9]{0,20}\/\s*ha\b(?!\s*(?:y|por|\/)\s*(?:año|campaña))/gi;let m;while(m=re.exec(u.cond||''))t=Math.max(t,(usoNu(m[2])||usoNu(m[1]))/(/^(g|ml)$/i.test(m[3])?1000:1));return t}
/* lo máximo por hectárea de un uso (0 = no se puede saber) */
function usoMax(u){const h=usoHa(u);if(h)return h;const f=usoFac(u),t=usoTope(u),c=usoCaldo(u);return t||(f&&c?(+u.dmax||+u.dmin||0)*c[1]*f:0)}
/* cálculo de la dosis con la concentración y el caldo: {d: dosis, avisos: []}. Con D (escrita a mano) solo se comprueba */
function usoCalcula(u,k,v,D){const f=usoFac(u),c=usoCaldo(u),t=usoTope(u),mx=+u.dmax||+u.dmin||0,mn=+u.dmin||mx,a=[];let d=D==null?k*v*f:D,baja=0;if(D==null&&t&&d>t*1.001){baja=d;d=t}
 if(f&&k&&(k>mx||k<mn))a.push('La concentración está fuera de lo autorizado.');
 if(f&&c&&v&&(v<c[0]||v>c[1]))a.push('Los litros de caldo por hectárea no son los de la ficha técnica.');
 if(baja)a.push(`El cálculo da ${usoTx(baja)}, pero el registro pone ${usoTx(t)} por hectárea como máximo y he dejado esa.`);
 else if(t&&d>t*1.001)a.push(`Las condiciones hablan de ${usoTx(t)} por hectárea como máximo: léelas.`);
 else if(!t&&f&&c&&d>mx*c[0]*f*1.01)a.push('Es mucha dosis: con más agua se suele usar menos concentración. Mira la etiqueta.');
 return{d,a}}
/* ---- fin de las cuentas compartidas ---- */
/* ---- época y estado del cultivo: LAS MISMAS REGLAS en el programa y en la app del móvil ---- */
const EPM=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
 EPE=['brotación o reposo','hojas','brotes laterales','crecimiento del tallo','partes que se cosechan','botones florales','floración','desarrollo del fruto','maduración','reposo'];
/* estados del cultivo (escala BBCH, 0-99) que deja la ficha: si = tramos permitidos, no = tramos prohibidos */
function epEstados(t0){const t=cuN(t0).replace(/bbch\s*>\s*/g,'desde bbch '),si=[],no=[];let pend=null,ini=0,m;const mete=(L,a,b)=>{a=Math.max(0,a);b=Math.min(99,b);if(a<=b)L.push([a,b]);else L.push([a,99],[0,b])};
 const re=/bbch[\s:.-]*(\d{1,2})\b(?:\s*(?:\([^)]{0,160}\)\s*(?:[-–]|a|al|hasta)|[-–\/]|a|al|y|hasta)\s*(?:el\s+)?(?:bbch[\s:.-]*)?(\d{2})\b(?!\s*(?:dias|%|l\/|kg)))?/g;
 while(m=re.exec(t)){const ctx=t.slice(ini,m.index),X=+m[1],Y=m[2]?+m[2]:null,fr=ctx.split(/[.;]\s/).pop(),neg=/\bno (se )?(debe |deben |debera |podra )?(aplicar|tratar|efectuar|realizar|usar|utilizar)|\b(evitar|excepto|salvo)\b/.test(fr);ini=re.lastIndex;
  const u=[...fr.matchAll(/\b(desde|a partir de|entre|hasta|antes del?|despues del?)\b/g)].map(z=>z[1].replace(/del$/,'de')).pop()||'';
  if(pend!=null&&(neg||(Y!=null&&u!=='hasta'))){si.push([pend,99]);pend=null}
  if(Y!=null){if(neg)mete(no,X,Y);else if(pend!=null&&u==='hasta')mete(si,pend,Y);else mete(si,X,Y);pend=null;continue}
  if(neg){if(u==='antes de')mete(no,0,X-1);else if(u==='despues de')X<99&&mete(no,X+1,99);else if(u==='desde'||u==='a partir de')mete(no,X,99);else if(u==='hasta')mete(no,0,X);else mete(no,X,X%10?X:X+9);continue}
  if(pend!=null){mete(si,pend,u==='antes de'?X-1:X);pend=null;continue}
  if(u==='hasta')mete(si,0,X);else if(u==='antes de')mete(si,0,X-1);else if(u==='desde'||u==='a partir de'||u==='entre')pend=X;else if(u==='despues de')mete(si,X+1,99);else mete(si,X,X%10?X:X+9)}
 if(pend!=null)si.push([pend,99]);
 const fl=/\bno (?:se )?(?:debe |deben |debera |podra )?(?:aplicar|tratar|efectuar|realizar|usar|utilizar)[^.;]{0,60}?\b(?:en|durante)\s+(?:la\s+|el\s+(?:periodo|epoca)\s+de\s+(?:la\s+)?|plena\s+)?floracion/.test(t);if(fl)no.push([60,69]);
 if(!si.length&&!fl){const pre=/\bpre-?\s?floracion|antes de (la )?floracion/.test(t),pos=/\bpost-?\s?floracion|despues de (la )?floracion|caida de petalos/.test(t);
  if(/recoleccion( de la cosecha)? y la floracion de la siguiente/.test(t))si.push([90,99],[0,59]);
  else if(pre&&pos)si.push([0,59],[70,99]);else if(pre)si.push([0,59]);
  else if(/hasta (el )?(comienzo|inicio) de la maduracion/.test(t))si.push([0,80])}
 return{si,no:no.filter((z,i)=>no.findIndex(q=>q+''===z+'')===i)}}
const epUlt=[31,29,31,30,31,30,31,31,30,31,30,31],epSig=v=>v%100<epUlt[Math.floor(v/100)-1]?v+1:(Math.floor(v/100)%12+1)*100+1,epAnt=v=>v%100>1?v-1:((Math.floor(v/100)+10)%12+1)*100+epUlt[(Math.floor(v/100)+10)%12];
/* fechas del año (mes*100+día) que deja la ficha */
function epMeses(t0){const t=cuN(t0).replace(/setiembre/g,'septiembre'),si=[],no=[];let m;const M='('+EPM.join('|')+')',Q='(?:(principios?|comienzos?|mediados|finales|fin)\\s+de\\s+|(\\d{1,2})\\s*(?:de\\s+)?)?',nu=(q,d,mes,fin)=>(EPM.indexOf(mes)+1)*100+(d?+d:/^(prin|com)/.test(q||'')?10:q==='mediados'?15:fin?epUlt[EPM.indexOf(mes)]:1);
 const re=new RegExp('(?:\\b(?:desde|entre|de|del|durante|el)\\s+|\\(|\\s|^)(?:el\\s+)?'+Q+M+'\\s*(?:hasta|y|al?|-|–)\\s*(?:el\\s+)?'+Q+M+'\\b','g');
 while(m=re.exec(t)){const fr=t.slice(Math.max(0,m.index-90),m.index+6).split(/[.;]\s/).pop(),neg=/\bno (se )?(debe |deben |podra )?(aplicar|tratar|efectuar|realizar|usar|utilizar)|\b(evitar|prohibid)/.test(fr),L=neg?no:si;L.push([nu(m[1],m[2],m[3],0),nu(m[4],m[5],m[6],1)])}
 const r1=new RegExp('\\bno (?:se )?(?:debe |podra )?(?:aplicar|tratar|usar|utilizar)[^.;]{0,30}\\b(antes|despues) del?\\s+(?:dia\\s+)?'+Q+M,'g');
 while(m=r1.exec(t)){const f=nu(m[2],m[3],m[4],m[1]==='despues');m[1]==='antes'?no.push([101,epAnt(f)]):no.push([epSig(f),1231])}
 if(!si.length&&!no.length&&(m=/\b(?:aplicar|tratar|solo)\b[^.;]{0,40}\ben (?:el |la )?(primavera|verano|otono|invierno)(?:\s*(?:-|–|y|o|e)\s*(primavera|verano|otono|invierno))?/.exec(t))){const S={primavera:[301,630],verano:[601,930],otono:[901,1231],invierno:[1201,331]};si.push([S[m[1]][0],S[m[2]||m[1]][1]])}
 return{si,no}}
const epDentro=(v,[a,b])=>a<=b?v>=a&&v<=b:v>=a||v<=b,epDia=v=>(v%100)+' de '+EPM[Math.floor(v/100)-1],
 epTr=L=>L.map(([a,b])=>a===0&&b>=99?'siempre':a===0?`hasta el estado ${b} (${EPE[Math.floor(b/10)]})`:b>=99?`desde el estado ${a} (${EPE[Math.floor(a/10)]})`:`del estado ${a} (${EPE[Math.floor(a/10)]}) al ${b} (${EPE[Math.floor(b/10)]})`).join(', o ');
/* estado apuntado en el registro («60 Floración») como tramo BBCH; las casillas de la lista cubren hasta la siguiente */
function epMio(f){const m=/^\s*(\d{1,2})/.exec(f||'');if(!m)return null;const n=+m[1];return n%10?[n,n]:n===10?[10,29]:n===30?[30,49]:[n,n+9]}
/* {no:[no se puede], mira:[hay que comprobarlo]} de un uso, con la fecha (aaaa-mm-dd), el estado apuntado y las condiciones generales de la ficha */
function epUso(u,fecha,est,gen){const t=[u.bbch,u.cond].filter(Boolean).join('. '),no=[],mira=[],E=epEstados(t),F=epMeses(t),d=fecha?+fecha.slice(5,7)*100+ +fecha.slice(8,10):0,rec=/se recomienda/i.test(t);
 if(d){const p=F.no.find(z=>epDentro(d,z));if(p)no.push(`En esa fecha no se puede aplicar: la ficha lo prohíbe del ${epDia(p[0])} al ${epDia(p[1])}.`);
  else if(F.si.length&&!F.si.some(z=>epDentro(d,z)))(rec?mira:no).push(`${rec?'La ficha recomienda otra fecha':'Fuera de fecha: la ficha solo lo permite'}: ${F.si.map(z=>'del '+epDia(z[0])+' al '+epDia(z[1])).join(', o ')}.`)}
 const m=epMio(est);
 if(!m){const w=[];if(E.si.length&&!E.si.some(z=>z[0]===0&&z[1]>=99))w.push('solo se puede '+epTr(E.si));if(E.no.length)w.push('no se puede '+epTr(E.no));if(w.length)mira.push(`Depende del estado del cultivo: ${w.join('; ')}.`)}
 else{const cho=z=>m[0]<=z[1]&&m[1]>=z[0],den=z=>m[0]>=z[0]&&m[1]<=z[1],q=E.no.find(cho);
  if(q)(den(q)?no:mira).push(`${den(q)?'El cultivo está en un estado en el que no se puede aplicar':'Mira bien el estado del cultivo'}: la ficha lo prohíbe ${epTr(E.no)}.`);
  else if(E.si.length){if(!E.si.some(cho))no.push(`El cultivo está en un estado en el que no se puede aplicar: la ficha solo lo permite ${epTr(E.si)}.`);else if(!E.si.some(den))mira.push(`Mira bien el estado del cultivo: la ficha solo lo permite ${epTr(E.si)}.`)}}
 if(gen){const G=epEstados(String(gen).split(/(?<=[.\r\n])\s*/).filter(z=>/no\s+(se\s+)?(debe\s+|deben\s+)?(aplicar|tratar)/i.test(z)&&/floraci|bbch/i.test(z)).join(' ')).no,q=G.length&&m&&G.find(z=>m[0]<=z[1]&&m[1]>=z[0]);if(q)mira.push(`La ficha prohíbe aplicarlo ${epTr(G)}${/polinizaci|abeja/i.test(gen)?' en los cultivos que polinizan las abejas':''}.`)}
 if(!E.si.length&&!E.no.length&&!F.si.length&&!F.no.length&&/floraci|recolecci|cosecha|madura|brotaci|emergencia|trasplante|reposo|vegetativ|siembra|hojas|frutos?\b/i.test(t))mira.push(`La ficha pone condiciones que tienes que leer tú: «${t.replace(/\s+/g,' ').replace(/ver (en )?el apartado.*$/i,'').trim().slice(0,220)}».`);
 return{no,mira}}
/* varios usos posibles: solo es «no» si ninguno vale */
function epVarios(L,fecha,est,gen){const R=L.map(u=>epUso(u,fecha,est,gen)),ok=R.filter(z=>!z.no.length);if(!R.length)return{no:[],mira:[]};if(!ok.length)return{no:[...new Set(R.flatMap(z=>z.no))].slice(0,3),mira:[]};
 if(ok.some(z=>!z.mira.length)&&ok.length===R.length)return{no:[],mira:[]};const mi=[...new Set(ok.flatMap(z=>z.mira))].slice(0,3);if(ok.length<R.length)mi.unshift(`Vale para unas plagas y para otras no: elige bien el uso (${R.length-ok.length} de ${R.length} no se pueden ahora).`);return{no:[],mira:mi}}
/* ---- fin de época y estado ---- */

let USOS = null, dosisX = null;      // USOS: usos guardados · dosisX: lo que se está eligiendo
async function cargarUsos() { try { USOS = (await BD.leer('usos')) || null; } catch (e) { USOS = null; } return USOS; }
function usosDeProd(p) {
  if (!USOS || !USOS.R || !p) return [];
  const S = USOS.S || [], t = i => S[i] || '';
  return (USOS.R['p' + p.id_producto] || USOS.R[String(p.registro || '').trim()] || []).map(u =>
    ({ cultivo: t(u[0]), plaga: t(u[1]), dosis: t(u[2]), aplic: t(u[3]), caldo: t(u[4]), plazo: t(u[5]), dmin: u[6], dmax: u[7], cond: t(u[8]), un: t(u[9]),
      interv: t(u[10]), metodo: t(u[11]), ambito: t(u[12]), bbch: t(u[13]) }));
}
const cultivosParte = () => [...new Set((parte.lineas || []).map(l => l.tipo_cultivo).filter(Boolean))];
const delProblema = L => {           // si ya está puesto el problema fitosanitario, solo sus usos
  const q = cuN(parte.problema).slice(0, 6); if (!q) return L;
  const r = L.filter(u => cuN(u.plaga).includes(q)); return r.length ? r : L;
};
// avisos de un producto con las parcelas del parte: cultivo, fecha, estado del cultivo y dosis. no = no se puede usar así · mi = hay que mirarlo
function avisosProd(p) {
  const U = usosDeProd(p), r = [], pon = (no, t) => { if (!r.some(z => z.t === t)) r.push({ no, t }); }; if (!U.length) return r;
  const F = USOS && USOS.F && USOS.F[String(p.registro || '').trim()];
  if (F && F[3] && F[3] !== 'Vigente') pon(0, 'Figura como «' + F[3] + '» en el registro: pregunta en la oficina antes de usarlo.');
  cultivosParte().forEach(c => {
    const T = U.filter(u => cultOk(c, u.cultivo)), k = p.uso ? T.filter(u => [u.cultivo, u.plaga, u.dosis].filter(Boolean).join(' · ') === p.uso) : [], L = k.length ? k : delProblema(T);
    if (!L.length) return pon(1, 'No sale autorizado para ' + c + '.');
    const e = epVarios(L, parte.fecha, cultivosParte().length > 1 ? '' : parte.fenologico, F && F[6]), en = cultivosParte().length > 1 ? c + ': ' : '';
    e.no.forEach(t => pon(1, en + t)); e.mira.forEach(t => pon(0, en + t));
    const ps = Math.max(0, ...L.map(u => parseInt(u.plazo) || 0));
    if (ps && parte.fecha) pon(0, en + 'plazo de seguridad ' + ps + ' días: no recolectar antes del ' + new Date(Date.parse(parte.fecha) + ps * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/') + '.');
    const m = L.map(usoMax), mx = Math.max(...m);
    if (+p.dosis_ha && m.every(v => v > 0) && +p.dosis_ha > mx * 1.001) pon(1, 'Dosis por encima del máximo para ' + c + ': ' + usoTx(mx) + ' por hectárea.');
  });
  return r;
}

// ---- ventana en tres pasos: cultivo, plaga y (si hace falta) cálculo con el caldo ----
async function abrirDosis(p) {
  await cargarUsos();
  const U = usosDeProd(p); if (!U.length) return false;
  const c = cultivosParte();
  dosisX = { p, U, L: [], c: '' };
  const L = c.length === 1 ? delProblema(U.filter(u => cultOk(c[0], u.cultivo))) : [];
  if (L.length) { dosisX.L = L; dosisX.c = c[0]; }
  if (L.length === 1) { ponerUso(L[0]); return true; }
  abrirDlg('dlgDosis');
  L.length ? pasoPlagas() : pasoCultivos();
  return true;
}
const ulDosis = h => '<ul class="lista seleccionable">' + h + '</ul>';
function pasoCultivos() {
  const X = dosisX, n = {}; X.U.forEach(u => { n[u.cultivo] = (n[u.cultivo] || 0) + 1; });
  const mios = cultivosParte(), emp = [...new Set(parcelasEmpresa().map(x => x.tipo_cultivo).filter(Boolean))];
  const C = Object.keys(n).sort((a, b) => a.localeCompare(b, 'es')), es = l => c => l.some(m => cultOk(m, c));
  const A = C.filter(es(mios)), B = C.filter(c => !A.includes(c) && es(emp)(c)), D = C.filter(c => !A.includes(c) && !B.includes(c));
  const no = mios.filter(m => !C.some(c => cultOk(m, c)));
  const li = c => `<li data-cult="${esc(c)}"><div class="txt"><b>${esc(c)}</b><span>${n[c] === 1 ? '1 uso' : n[c] + ' usos'}</span></div></li>`;
  const bl = (t, l) => l.length ? `<h3 class="dz-tit">${t}</h3>` + ulDosis(l.map(li).join('')) : '';
  $('dosTitulo').textContent = X.p.producto + ': ¿para qué cultivo?';
  $('dosCuerpo').innerHTML = (no.length ? `<p class="dz-av">⚠ ${esc(no.join(', '))} no sale entre los cultivos autorizados de este producto. Pregunta en la oficina o mira la etiqueta antes de usarlo.</p>` : '') +
    '<input id="dosBuscar" type="search" placeholder="🔎 Escribe el cultivo…" autocomplete="off">' +
    bl('Cultivos de este parte', A) + bl('Cultivos de esta empresa', B) + bl(A.length || B.length ? 'Otros cultivos autorizados' : 'Cultivos autorizados', D) +
    '<p id="dosNada" class="nota oculto">Ningún cultivo autorizado con ese nombre.</p>';
  $('dlgDosis').querySelector('.dialogo-caja').scrollTop = 0;
}
// caja de avisos: roja si no se puede usar, ámbar si hay que mirarlo
function cajaAvisos(A) {
  const li = L => L.map(z => '<div>· ' + esc(z.t) + '</div>').join(''), N = A.filter(z => z.no), M = A.filter(z => !z.no);
  return (N.length ? `<div class="dz-no" role="alert"><b>⛔ NO LO ECHES ASÍ</b>${li(N)}<div><b>Llama a la oficina antes de llenar la cuba.</b></div></div>` : '') + (M.length ? `<div class="dz-mi"><b>⚠ Compruébalo antes</b>${li(M)}</div>` : '');
}
function pasoPlagas() {
  const X = dosisX; $('dosTitulo').textContent = X.p.producto + ' en ' + X.c;
  $('dosCuerpo').innerHTML = '<p class="nota">¿Contra qué lo vas a usar?</p>' + ulDosis(X.L.map((u, i) =>
    `<li data-uso="${i}"><div class="txt"><b>${esc(u.plaga || 'Sin plaga')}</b><span>${esc([u.cultivo !== X.c ? u.cultivo : '', 'Dosis ' + (u.dosis || '—'), u.aplic ? u.aplic + ' aplic.' : '', /^\d+$/.test(u.plazo) ? 'plazo ' + u.plazo + ' días' : ''].filter(Boolean).join(' · '))}</span></div></li>`).join('')) +
    '<button type="button" class="secundario" data-dos="otro">‹ Elegir otro cultivo</button>';
  $('dlgDosis').querySelector('.dialogo-caja').scrollTop = 0;
}
function ponerUso(u) {
  const v = usoHa(u); if (v) return ponerDosis(u, v);
  dosisX.u = u; const f = usoFac(u), c = usoCaldo(u); let ult = '';
  try { ult = localStorage.getItem('caldoHa') || ''; } catch (e) {}
  abrirDlg('dlgDosis'); $('dosTitulo').textContent = 'Dosis de ' + dosisX.p.producto;
  $('dosCuerpo').innerHTML = `<p class="nota">${esc([u.cultivo, u.plaga].filter(Boolean).join(' · '))}<br>Autorizado: <b>${esc(u.dosis || '—')}</b>${c ? ' · caldo <b>' + (c[0] === c[1] ? c[0] : c[0] + ' - ' + c[1]) + ' l/ha</b>' : ''}</p>` +
    (u.cond ? `<p class="dz-cond"><b>Condiciones:</b> ${esc(u.cond)}</p>` : '') +
    (f ? `<div class="fila dos"><label>Concentración (${esc(String(u.un).replace(/\s*\(.*/, ''))})<input id="dosC" inputmode="decimal" autocomplete="off" value="${usoTx(+u.dmax || +u.dmin)}"></label>
      <label>Litros de caldo por hectárea<input id="dosV" inputmode="decimal" autocomplete="off" value="${esc(c ? c[0] : ult)}" placeholder="Por ejemplo 500"></label></div>`
      : '<p>El registro no da una dosis por hectárea que se pueda calcular. Mira las condiciones o la etiqueta y escríbela:</p>') +
    `<label>Dosis por hectárea (litros o kilos)<input id="dosD" inputmode="decimal" autocomplete="off" class="dz-gr"></label>
    <p id="dosAv" class="dz-av oculto"></p><button type="button" class="principal" data-dos="poner">Poner esta dosis</button>`;
  $('dlgDosis').querySelector('.dialogo-caja').scrollTop = 0; cuentaDosis(true);
}
function cuentaDosis(calc) {
  const u = dosisX && dosisX.u, d = $('dosD'); if (!u || !d) return;
  const f = usoFac(u), r = usoCalcula(u, f ? usoNu($('dosC').value) : 0, f ? usoNu($('dosV').value) : 0, calc && f ? null : usoNu(d.value));
  if (calc && f) d.value = usoTx(r.d);
  avisoDosis(r.a.join(' '));
}
function avisoDosis(t) { $('dosAv').textContent = t; $('dosAv').classList.toggle('oculto', !t); }
function ponerDosis(u, v) {
  const p = dosisX.p; p.dosis_ha = Math.round(v * 1e5) / 1e5; p.uso = [u.cultivo, u.plaga, u.dosis].filter(Boolean).join(' · ');
  if (!parte.problema && u.plaga) { parte.problema = u.plaga; $('pProblema').value = u.plaga; }
  dosisX = null; cerrarDlg('dlgDosis'); pintarProductos(); autoguardar();
  toast('Dosis de ' + p.producto + ': ' + usoTx(p.dosis_ha) + ' por hectárea');
}
$('dosCerrar').addEventListener('click', () => { dosisX = null; cerrarDlg('dlgDosis'); });
$('dosCuerpo').addEventListener('click', e => {
  if (!dosisX) return;
  const c = e.target.closest('[data-cult]'), u = e.target.closest('[data-uso]'), b = e.target.closest('[data-dos]');
  if (c) { dosisX.c = c.dataset.cult; dosisX.L = dosisX.U.filter(x => x.cultivo === dosisX.c); return dosisX.L.length === 1 ? ponerUso(dosisX.L[0]) : pasoPlagas(); }
  if (u) return ponerUso(dosisX.L[+u.dataset.uso]);
  if (b && b.dataset.dos === 'otro') return pasoCultivos();
  if (b && b.dataset.dos === 'poner') {
    const v = usoNu($('dosD').value), f = usoFac(dosisX.u);
    if (!(v > 0)) return avisoDosis(f ? 'Escribe los litros de caldo por hectárea.' : 'Escribe la dosis.');
    if (f && usoNu($('dosV').value)) try { localStorage.setItem('caldoHa', $('dosV').value); } catch (err) {}
    dosisX.p.caldo = f ? usoNu($('dosV').value) || '' : '';      // el mismo caldo para la calculadora de la cuba
    ponerDosis(dosisX.u, v);
  }
});
$('dosCuerpo').addEventListener('input', e => {
  if (e.target.id === 'dosC' || e.target.id === 'dosV') return cuentaDosis(true);
  if (e.target.id === 'dosD') return cuentaDosis(false);
  if (e.target.id !== 'dosBuscar') return;
  const q = cuN(e.target.value); let k = 0;
  $('dosCuerpo').querySelectorAll('[data-cult]').forEach(li => { const ok = !q || cuN(li.dataset.cult).includes(q); li.classList.toggle('oculto', !ok); if (ok) k++; });
  $('dosCuerpo').querySelectorAll('.dz-tit').forEach(h => h.classList.toggle('oculto', !!q));
  $('dosNada').classList.toggle('oculto', k > 0);
});
cargarUsos().then(() => { if (typeof parte !== 'undefined' && parte && $('listaProductos').children.length) pintarProductos(); });
