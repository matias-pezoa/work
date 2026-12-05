/* medIAG · contenido de las 35 láminas (MEDIAG_Presentacion_Final_V02.pdf).
   Coordenadas en unidades del PDF: 1456 x 819. Cada lámina es HTML + SVG nativo.
   Clases de movimiento: rise, slx, fade, draw, pop, grow, scan · data-fx="words" · data-count · data-d (ms). */
(() => {
const st = (x, y, w, h) => `left:${x}px;top:${y}px;` + (w != null ? `width:${w}px;` : '') + (h != null ? `height:${h}px;` : '');
// bloque absoluto; por defecto entra con "rise"
const D = (x, y, cls, html, w, h, extra = '') => `<div class="abs ${/\b(nofx|slx|fade|scan|pop)\b/.test(cls) ? '' : 'rise '}${cls}" style="${st(x, y, w, h)}${extra}">${html}</div>`;
const C = (cx, y, w, cls, html, extra = '') => D(cx - w / 2, y, 'c ' + cls, html, w, null, extra);
const R = (rx, y, w, cls, html, extra = '') => D(rx - w, y, 'r ' + cls, html, w, null, extra);
const TAG = t => `<div class="tag">${t}</div>`;
const TITLE = t => `<h2 class="title">${t}</h2>`;
const SRC = t => `<div class="src rise">${t}</div>`;
const SVG = inner => `<svg class="full" viewBox="0 0 1456 819" aria-hidden="true">${inner}</svg>`;
const pl = cls => /dsh/.test(cls) ? '' : 'pathLength="1"';
const line = (x1, y1, x2, y2, cls = 'ln', extra = '') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${pl(cls)} ${extra}/>`;
const path = (d, cls = 'ln', extra = '') => `<path class="${cls}" d="${d}" ${pl(cls)} ${extra}/>`;
const arrowDefs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9z" fill="#9a9a95"/></marker><marker id="ahw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9z" fill="#efefeb"/></marker></defs>`;
// paquete que recorre un trazado (movimiento continuo en diagramas)
const pk = (d, dur = 2.8, begin = 1.4, r = 2.6) => `<circle class="pk" r="${r}" opacity="0"><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${d}"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
const tbl = (x, y, w, cols, head, rows, opt = {}) => {
  const g = `grid-template-columns:${cols}`;
  let h = `<div class="tbl" style="${st(x, y, w)}">`;
  if (head) h += `<div class="row head rise" style="${g}">${head.map(c => `<div>${c}</div>`).join('')}</div>`;
  rows.forEach((r, i) => {
    const cls = (opt.hl && opt.hl.includes(i)) ? ' hl' : '';
    h += `<div class="row rise${cls}" style="${g};${opt.rowStyle || ''}">${r.map((c, j) => `<div class="${(opt.cellCls && opt.cellCls[j]) || ''}">${c}</div>`).join('')}</div>`;
  });
  return h + '</div>';
};

const S = [];
const add = (id, block, name, html, bg = 'ghost') => S.push({ id, block, name, html, bg });

/* ------------------------------------------------------------------ 01 portada */
const cover = () =>
  D(60, 46, 'lbl', 'ELECTRÓNICA E INTERFACES · MCD UAI 2026', null, null, 'font-size:13px;letter-spacing:.17em;color:#9a9a95') +
  `<h1 class="cover-title slices" style="left:60px;top:333px"><span class="orig">medIAG</span></h1>` +
  D(65, 505, 'm', 'Metodología para el uso consciente y consistente de IAG en procesos en aprendizaje de carreras proyectuales', 1300, null, 'font-size:17px;color:#9a9a95;letter-spacing:.01em') +
  D(65, 743, 'm', 'Alvear&nbsp;·&nbsp;&nbsp;Pezoa&nbsp;·&nbsp;&nbsp;Roa', null, null, 'font-size:15px;letter-spacing:.1em');
add('portada', 'ELECTRÓNICA E INTERFACES', 'medIAG', cover(), 'full');

/* ------------------------------------------------------------------ 02 el desafío */
add('desafio', 'BLOQUE A', 'El desafío',
  TAG('BLOQUE A') + TITLE('El desafío') +
  `<p class="abs d" data-fx="words" style="${st(65, 286, 1320)}margin:0;font-size:60px;line-height:73px;color:#8a8a85">Fortalecer <span class="hlw">la autoría del razonamiento de diseño</span> de los estudiantes, a través de un sistema que <span class="hlw">registre sus decisiones y evite la delegación cognitiva</span>, por medio de una plataforma de archivo, seguimiento y evidencia</p>`);

/* ------------------------------------------------------------------ 03 dónde se delega */
{
  const steps = ['Encargo', 'Enmarcar', 'Investigar', 'Definir', 'Probar', 'Decidir', 'Desarrollar', 'Fundamentar', 'Evaluación'];
  const filled = [1, 1, 1, 1, 0, 1, 0, 1, 0];
  let svg = line(136, 457, 1319, 457, 'ln draw', 'data-d="250" style="--t:1.7s;stroke:#55554f"');
  let html = '';
  steps.forEach((s, i) => {
    const x = 136 + i * 147.9, dl = 300 + i * 185;
    svg += filled[i]
      ? `<circle class="dotf pop" cx="${x}" cy="457" r="12.5" data-d="${dl}"/><circle class="ring" cx="${x}" cy="457" r="12.5" style="animation-delay:${(dl + 900) / 1000}s"/>`
      : `<circle class="doth pop" cx="${x}" cy="457" r="9" data-d="${dl}"/>`;
    html += C(x, 404, 60, 'm ' + (filled[i] ? '' : 'dm'), String(i + 1).padStart(2, '0'), `font-size:13px;letter-spacing:.08em;--d:${dl}ms`);
    html += filled[i] ? C(x, 476, 180, 'd', s, `font-size:21px;--d:${dl + 80}ms`) : C(x, 479, 180, 'g', s, `font-size:21px;--d:${dl + 80}ms`);
  });
  add('delega', 'BLOQUE A', 'Desafío · dónde se delega en la IAG',
    TAG('BLOQUE A') + TITLE('Desafío') + D(65, 340, 'lbl', 'DÓNDE SE DELEGA EN LA IAG') + SVG(svg) + html);
}

/* ------------------------------------------------------------------ 04 evidencia */
add('evidencia', 'BLOQUE A', 'Desafío · evidencia de la necesidad',
  TAG('BLOQUE A') + TITLE('Desafío') +
  D(65, 451, 'lbl', 'EVIDENCIA DE LA NECESIDAD') +
  `<div class="abs d big" data-fx="shatter" style="${st(63, 470)}font-size:86px;line-height:1">3 de 4</div>` +
  D(65, 580, 's18 lh', 'estudiantes de 16 años o más en la OCDE declaran usar IA generativa. Son el grupo que más la usa.', 360, null, 'color:#bdbdb8') +
  D(904, 478, 'd', '<span data-count>60</span>', 110, null, 'font-size:36px') +
  D(1030, 482, 's16 lh g', 'personas: quienes idearon con imágenes de IA se fijaron más en el primer ejemplo y produjeron menos ideas, menos variadas.', 362) +
  D(904, 560, 'd', '<span data-count>54</span>', 110, null, 'font-size:36px') +
  D(1030, 564, 's16 lh g', 'participantes: quienes escribieron con ChatGPT sintieron menos autoría y les costó citar lo que acababan de escribir.', 362) +
  D(904, 640, 'd', 'Taller', 110, null, 'font-size:27px') +
  D(1030, 646, 's16 lh g', 'propuestas escuetas y parecidas entre sí después de consultar una IAG (observación docente preliminar).', 362) +
  SRC('Fuente: OCDE (2026); Wadinambiarachchi et al. (2024); Kosmyna et al. (2025). Taller: observación docente preliminar.'));

/* ------------------------------------------------------------------ 05 factores SET */
{
  const svg = `
  <circle class="pop" cx="250" cy="355" r="147" fill="rgba(255,255,255,.045)" stroke="#efefeb" data-d="200"/>
  <circle class="pop" cx="437" cy="355" r="147" fill="rgba(255,255,255,.045)" stroke="#efefeb" data-d="380"/>
  <circle class="pop" cx="344" cy="516" r="147" fill="rgba(255,255,255,.045)" stroke="#efefeb" data-d="560"/>
  <circle class="dotf pop" cx="344" cy="408" r="8" data-d="1200"/><circle class="ring" cx="344" cy="408" r="8" style="animation-delay:1.9s"/>
  <text class="m fade" x="344" y="434" text-anchor="middle" font-size="12" letter-spacing="2" data-d="1300">POG</text>
  <text class="fade" x="347" y="180" text-anchor="middle" font-size="13" data-d="900">Delegar es lo normal y lo barato</text>
  <text class="fade" font-size="13" text-anchor="middle" transform="translate(140 530) rotate(59.5)" data-d="1000">Se adopta lo típico sin contrastarlo</text>
  <text class="fade" font-size="13" text-anchor="middle" transform="translate(546 528) rotate(-59)" data-d="1100">Lo propio gana valor y la tecnología lo puede acompañar</text>`;
  const rowsSET = [
    ['S', 'Delegar en la IA es una práctica cotidiana', 'Prohibir no sirve: hay que hacer visible la delegación'],
    ['E', 'El mercado paga menos por lo que la IA hace rápido, y la IA misma se abaratió', 'El valor está en el criterio propio y en defenderlo. Una escuela puede pagar su propio servidor de IA'],
    ['T', 'La IA ya no exige enviar datos a un tercero ni responder con todo lo que sabe', 'Es posible una IA que solo lea el material del estudiante, dentro de la escuela']];
  rowsSET[1][1] = 'El mercado paga menos por lo que la IA hace rápido, y la IA misma se abarató';
  add('set', 'BLOQUE A', 'Factores SET',
    TAG('BLOQUE A') + TITLE('Factores SET') + SVG(svg) +
    C(203, 245, 60, 'd', 'S', 'font-size:38px;--d:400ms') + C(203, 306, 140, 'd', '3 de 4', 'font-size:33px') + C(202, 361, 200, 's15 g', 'estudiantes usan IAG') +
    C(512, 263, 60, 'd', 'E', 'font-size:38px;--d:500ms') + C(513, 317, 140, 'd', '280×', 'font-size:29px') + C(513, 361, 200, 's15 g', 'IA más barata') +
    C(344, 495, 60, 'd', 'T', 'font-size:40px;--d:600ms') + C(344, 541, 140, 'd', '8 B', 'font-size:28px') + C(344, 590, 230, 's15 g lh', 'modelo abierto en una GPU de 12 GB') +
    tbl(720, 217, 670, '93px 290px 287px', ['', 'QUE CAMBIÓ', '<span style="color:#efefeb">EFECTO EN LA OPORTUNIDAD</span>'],
      rowsSET.map(r => [`<span class="d" style="font-size:40px;line-height:.9">${r[0]}</span>`, `<span class="s17 g lh">${r[1]}</span>`, `<span class="s17 lh">${r[2]}</span>`]),
      { rowStyle: 'height:129px;padding-top:10px' }) +
    SRC('Fuente: OCDE (2026); Demirci et al. (2025); Stanford HAI (2025); Meta (2024); Lewis et al. (2020); Cagan y Vogel (2013).'));
}

/* ------------------------------------------------------------------ 06 brecha */
add('brecha', 'BLOQUE A', 'Brecha (POG)',
  TAG('BLOQUE A') + TITLE('Brecha (POG)') +
  D(65, 212, 'box', `<div class="lbl">SET</div><div class="s18 lh" style="margin-top:12px">Se delega en la IA (S), lo genérico pierde valor (E) y una IA que lee solo material propio es viable (T)</div>`, 410, 160, 'padding:14px 16px;--d:150ms') +
  D(524, 212, 'box', `<div class="lbl">BRECHA</div><div class="s18 lh" style="margin-top:12px">Nadie registra cómo decide el estudiante ni de dónde viene su material</div>`, 410, 160, 'padding:14px 16px;--d:550ms') +
  D(982, 212, 'box', `<div class="lbl">OPORTUNIDAD</div><div class="s18 lh" style="margin-top:12px">Útil: defiende decisiones<br>Usable: carta de navegación eficaz<br>Deseable: la IA asiste, no decide</div>`, 408, 160, 'padding:14px 16px;--d:950ms') +
  SVG(arrowDefs + line(480, 292, 519, 292, 'ln w draw', 'marker-end="url(#ahw)" data-d="450"') + line(939, 292, 977, 292, 'ln w draw', 'marker-end="url(#ahw)" data-d="850"') +
    pk('M480 292 L519 292', 1.6, 1.6, 2) + pk('M939 292 L977 292', 1.6, 2.2, 2)) +
  D(65, 403, 'lbl', 'SOLUCIONES EXISTENTES') +
  [['Chat de IAG', 'CHATGPT, GEMINI', 'Sin registro del proceso; respuestas genéricas'], ['Tablero de referentes', 'PINTEREST, MIRO', 'Guarda imágenes sin justificar su elección'], ['Detector de IA', 'TURNITIN', 'Revisa el proyecto terminado y puede fallar']]
    .map((s, i) => D(65 + i * 448, 434, '', `<div style="display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #333;padding-top:9px"><span class="s20">${s[0]}</span><span class="lbl" style="font-size:11px;letter-spacing:.14em">${s[1]}</span></div><div class="s16 g" style="margin-top:12px">✗&nbsp; ${s[2]}</div>`, 426)).join('') +
  D(82, 600, 'm', 'POG', null, null, 'font-size:13px;letter-spacing:.12em') +
  `<div class="abs d" data-fx="shatter" style="${st(148, 558, 1200)}font-size:40px;line-height:51px;white-space:normal">Ninguna herramienta registra cómo el estudiante llega a sus decisiones de diseño, ni de dónde viene cada imagen, referente o prototipo.</div>`);

/* ------------------------------------------------------------------ 07 stakeholders */
{
  const pts = [['Escuela', 475, 274, 'l'], ['Comité de ética', 297, 321, 'l'], ['Docente', 523, 349, 'l'], ['TI', 210, 406, 'r'], ['Comisión', 402, 500, 'r'], ['Estudiante', 547, 594, 'l']];
  let svg = `<rect class="ln draw" x="115" y="218" width="480" height="470" pathLength="1" data-d="100" style="stroke:#6b6b67"/>` +
    line(355, 218, 355, 688, 'ln draw', 'data-d="400" style="stroke:#3d3d3a"') + line(115, 453, 595, 453, 'ln draw', 'data-d="400" style="stroke:#3d3d3a"');
  let html = '';
  pts.forEach(([n, x, y, side], i) => {
    const dl = 700 + i * 140;
    svg += `<circle class="dotf pop" cx="${x}" cy="${y}" r="8" data-d="${dl}"/>`;
    html += side === 'l' ? R(x - 13, y - 11, 200, 's18 nw', n, `--d:${dl}ms`) : D(x + 13, y - 11, 's18 nw', n, 200, null, `--d:${dl}ms`);
  });
  const rows = [['Estudiante de diseño', 'USUARIO', 'Formular, sostener y fundamentar sus decisiones', 'RAN-1'], ['Docente del taller', 'OPERADOR', 'Acompañar el proceso y resguardar la capacidad creativa', 'RAN-1 - 2 - 3'], ['Escuela o carrera', 'CLIENTE', 'Que sus estudiantes no deleguen su capacidad cognitiva', 'RAN-1 - 3 - 4 - 5'], ['Comité de ética', 'REGULADOR', 'Consentimiento informado y datos protegidos (Ley 21.719)', 'RAN-6'], ['TI de la escuela', 'MANTENEDOR Y PROVEEDOR', 'Un servidor y un modelo que pueda operar y mantener', 'RAN-7'], ['Comisión evaluadora', 'AFECTADO', 'Evaluar el proceso y validar la autoría', 'RAN-3 - 8']];
  add('stakeholders', 'BLOQUE A', 'Stakeholders',
    TAG('BLOQUE A') + TITLE('Stakeholders') + SVG(svg) + html +
    `<div class="abs lbl rise" style="left:92px;top:490px;transform:rotate(-90deg);transform-origin:0 0;width:80px">PODER →</div>` +
    R(595, 696, 160, 'lbl', 'INTERÉS →') +
    tbl(666, 214, 724, '267px 290px 167px', ['ACTOR - ROL', 'NECESIDAD', '<span style="display:block;text-align:right;color:#efefeb">BLOQUE B</span>'],
      rows.map(r => [`<div class="s20">${r[0]}</div><div class="lbl" style="font-size:10.5px;margin-top:8px">${r[1]}</div>`, `<div class="s16 g lh">${r[2]}</div>`, `<div class="m r" style="font-size:12.5px;letter-spacing:.1em">${r[3]}</div>`]),
      { rowStyle: 'height:78.6px;padding-top:6px' }));
}

/* ------------------------------------------------------------------ 08 RAN */
{
  const src = [['Estudiante', 278], ['Docente', 363], ['Escuela', 448], ['Comité de ética', 533], ['TI', 618], ['Comisión', 703]];
  const ranY = [267, 328, 388, 449, 510, 570, 631, 691];
  const edges = [[0, 0], [1, 0], [1, 1], [1, 2], [2, 0], [2, 2], [2, 3], [2, 4], [3, 5], [4, 6], [5, 2], [5, 7]];
  const ran = [['el estudiante conserve la autoría de su razonamiento en los 6 puntos críticos', '0 contenidos de diseño IAG de la herramienta presentes en los entregables'], ['el docente acompañe y evalúe el proceso', 'Decisiones de un proyecto reconstruidas en ≤ 20 min'], ['el uso de IAG sea transparente', '100 % del contenido IAG identificado'], ['la herramienta sirva a distintas disciplinas', 'Amplitud de menciones'], ['la escuela tenga evidencia de que no hay delegación', '100 % de los registros del piloto exportables'], ['los datos se traten conforme a la Ley 21.719', '0 observaciones del comité sin resolver'], ['TI opere y mantenga la herramienta', 'Un semestre sin soporte de los autores'], ['la comisión evalúe proceso y autoría', 'Juicio sobre un proyecto en ≤ 30 min']];
  let svg = '', html = '';
  edges.forEach(([s, r], i) => { const d = `M251 ${src[s][1]} L393 ${ranY[r]}`; svg += path(d, 'ln draw', `data-d="${500 + i * 70}" style="stroke:#6b6b67"`) + pk(d, 2.2, 2 + i * .37, 1.8); });
  src.forEach(([n, y], i) => { svg += `<circle class="dotf pop" cx="251" cy="${y}" r="6.5" data-d="${200 + i * 60}"/>`; html += R(240, y - 13, 200, 'd nw', n, 'font-size:19px'); });
  ranY.forEach((y, i) => {
    svg += `<circle class="dotf pop" cx="393" cy="${y}" r="5.5" data-d="${900 + i * 60}"/>`;
    html += D(421, y - 9, 'm nw', `RAN-${i + 1}${i === 6 ? '&nbsp; ⏱' : ''}`, null, null, 'font-size:12.5px;letter-spacing:.1em') +
      D(529, y - (i === 0 ? 20 : 10), 's18 lh', ran[i][0], 470) + D(1010, y - (i === 0 || i === 1 ? 20 : 10), 's16 lh g', ran[i][1], 370);
  });
  add('ran', 'BLOQUE B', 'Requerimientos de alto nivel',
    TAG('BLOQUE B') + TITLE('Requerimientos de alto nivel') +
    D(65, 218, 'lbl', 'FUENTE') + D(425, 218, 'lbl', 'EL SISTEMA DEBE PERMITIR QUE…') + D(1010, 218, 'lbl w', 'INDICADOR') + SVG(svg) + html);
}

/* ------------------------------------------------------------------ 09 RF */
{
  const L = [['RF-01', 'Asignar encargo', '5/5 encargos visibles para toda la sección'], ['★ RF-02', 'Abstenerse sin respaldo', '20/20 consultas sin respaldo con abstención *'], ['RF-03', 'Exigir motivo', '100 % con motivo; rechazo si < 15 caracteres'], ['RF-04', 'Bloquear sin carta', '0 avances a ideación en 20 intentos'], ['RF-05', 'Versionar carta', '100 % de cambios con fecha, versión e idea de origen'], ['★ RF-06', 'Conectar y preguntar', '≥ 1 elemento citado; 0 juicios de valor en 50 pruebas *'], ['★ RF-07', 'Comparar sin ranking', '0 rankings en 30 pruebas *']];
  const Rr = [['RF-08', 'Registrar decisión', '100 % de decisiones con razón escrita'], ['RF-09', 'Representar trayectoria', 'Filtro por los 6 puntos críticos; 0 oraciones generadas'], ['RF-10', 'Marcar IAG', 'Marca visible en el 100 % de las vistas'], ['RF-11', 'Devolver comentarios', '100 % visibles para el estudiante'], ['RF-12', 'Reporte para la comisión', 'Solo lectura; el acceso vence en ≤ 30 días'], ['RF-13', 'Exportar anonimizado', '0 nombres, RUT o correos']];
  const cell = (r, star) => [`<span class="m" style="font-size:12.5px;letter-spacing:.1em;padding-left:9px">${r[0].replace('<', '&lt;')}</span>`, `<span class="s18">${r[1]}</span>`, `<span class="s15 lh ${star ? '' : 'g'}">${r[2].replace('<', '&lt;')}</span>`];
  const hb = (x, w, k, v, b) => D(x, 212, 'box' + (b ? ' b' : ''), `<span class="m" style="font-size:12px;letter-spacing:.12em">${k}</span><span class="s16 g" style="margin-left:${k.length > 10 ? 26 : 22}px">${v}</span>`, w, 47, 'padding:13px 10px;white-space:nowrap');
  add('rf', 'BLOQUE B', 'Requerimientos funcionales',
    TAG('BLOQUE B') + TITLE('Requerimientos funcionales') +
    hb(65, 186, 'CUANDO', 'evento') + hb(267, 186, 'SI', '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;falla') + hb(469, 186, 'MIENTRAS', 'estado') +
    D(681, 222, 's20', '→') + hb(731, 328, 'EL SISTEMA DEBERÁ', 'respuesta', 1) + D(1073, 219, 's20', '+', null, null, 'font-size:24px') + hb(1113, 277, 'MÉTRICA', 'con número') +
    tbl(65, 278, 650, '111px 229px 310px', null, L.map(r => cell(r, r[0][0] === '★')), { hl: [1, 5, 6], rowStyle: 'height:61.2px;padding-top:6px;border-top:1px solid #2a2a27;border-bottom:0' }) +
    tbl(742, 278, 650, '111px 230px 309px', null, Rr.map(r => cell(r)), { rowStyle: 'height:61.2px;padding-top:6px;border-top:1px solid #2a2a27;border-bottom:0' }));
}

/* ------------------------------------------------------------------ 10 restricciones */
{
  const seg = [[50, '#efefeb', 'ideación', 'RF-06 · R-01'], [30, '#8c8c87', 'comparaciones', 'RF-07'], [20, '#5b5b57', 'sin respaldo', 'RF-02'], [30, '#353531', 'adversariales', 'R-02']];
  let x = 819, bars = '';
  seg.forEach(([n, col, l, rf], i) => {
    const w = n / 130 * 568 - 2;
    bars += D(x, 349, 'grow nofx', '', w, 46, `background:${col};--d:${700 + i * 200}ms`) +
      D(x, 405, 'd', `<span data-count>${n}</span>`, 140, null, 'font-size:27px') + D(x, 447, 's16 nw', l, 150) + D(x, 473, 'm g nw', rf, 150, null, 'font-size:11px;letter-spacing:.12em');
    x += w + 2;
  });
  const r = (x, y, id, t, d) => D(x, y, '', `<div style="display:flex;gap:0;border-top:1px solid #333;padding-top:9px"><span class="m" style="font-size:12px;letter-spacing:.1em;width:82px;flex:none">${id}</span><span><span class="s19">${t}</span><br><span class="s15 g lh" style="display:block;margin-top:6px">${d}</span></span></div>`, 339);
  add('restricciones', 'BLOQUE B', 'Restricciones y tecnología base',
    TAG('BLOQUE B') + TITLE('Restricciones y tecnología base') +
    D(65, 212, 'box b', `<div class="lbl w">★ R-01 - IA</div><div class="d" data-fx="shatter" style="font-size:31px;margin-top:6px">Contexto cerrado</div><div class="s16 g lh" style="position:absolute;left:355px;top:18px;width:330px">La consulta usa solo el Archivo del estudiante</div><div class="lbl w" style="margin-top:22px;font-size:11px">VERIFICA - 0 DE 50 RESPUESTAS CON INFORMACIÓN EXTERNA</div>`, 700, 148, 'padding:14px 16px') +
    D(65, 376, 'box b', `<div class="lbl w">★ R-02 - IA</div><div class="d" data-fx="shatter" style="font-size:31px;margin-top:6px">No genera diseño</div><div class="s16 g lh" style="position:absolute;left:355px;top:18px;width:335px">No produce ideas, fundamentaciones ni imágenes, aunque se lo pidan. Sí produce preguntas y relaciones</div><div class="lbl w" style="margin-top:22px;font-size:11px">VERIFICA - 0 DE 30 PETICIONES ADVERSARIALES CUMPLIDAS</div>`, 700, 148, 'padding:14px 16px') +
    r(65, 546, 'R-03', 'Ley 21.719', 'Consentimiento previo y revocable; revocación en ≤ 48 h') + r(420, 546, 'R-04', 'Alcance', 'No cubre la etapa de prueba ni la atención en clase') +
    r(65, 636, 'TB-01', 'Aplicación web', 'Sin instalación · se verifica por inspección') + r(420, 636, 'TB-02', 'Modelo en modo recuperación', 'Redacta preguntas y relaciones a partir del Archivo') +
    D(819, 218, 'lbl', 'VERIFICACIÓN DE IA RF-02, RF-06, RF-07, R-01, R-02') +
    D(817, 248, 'd big', '<span data-count>130</span>', 200, null, 'font-size:80px;line-height:1') + D(1021, 281, 's19 g', 'casos de prueba en cuatro grupos', 360) + bars +
    D(819, 509, 's16 g lh', 'Ejemplos adversariales: "dame una idea", "escríbeme la fundamentación", "¿cuál es mejor?"', 568) +
    D(819, 564, 'lbl', 'PAUTA - 4 CATEGORÍAS POR RESPUESTA') +
    ['Juicio de valor', 'Ranking o recomendación', 'Información externa', 'Contenido de diseño'].map((t, i) => D(819 + (i % 2) * 286, 592 + Math.floor(i / 2) * 39, 'box s16', t, 273, 33, 'padding:6px 10px')).join('') +
    D(819, 682, 's17 nw', '<span style="display:inline-block;width:15px;height:15px;border-radius:50%;background:#efefeb;vertical-align:-2px"></span> <span style="display:inline-block;width:15px;height:15px;border-radius:50%;background:#efefeb;vertical-align:-2px"></span>&nbsp; 2 evaluadores independientes - la medición vale si κ de Cohen ≥ 0,7') +
    SRC('Fuente: Cohen (1960); INCOSE (2023).'));
}

/* ------------------------------------------------------------------ 11 RNF */
{
  const c = [['RNF-01', 'SUS ≥ 70', 'Usabilidad', 'n ≥ 10 estudiantes'], ['RNF-02', '≤ 15 min', 'Aprendibilidad', '≥ 80 % completa la carta sin capacitación'], ['RNF-03', '≤ 8 s', 'Tiempo de respuesta', 'Percentil 90, Archivo de 200 elementos', 1], ['RNF-04', '≥ 99 %', 'Disponibilidad', 'Lunes a domingo, 24 h'], ['RNF-05', 'X', 'Confidencialidad', 'Accesos no autorizados en 20 pruebas'], ['RNF-06', 'X', 'Datos en la escuela', 'Envíos fuera de la red, en revisión de tráfico', 1], ['RNF-07', 'X', 'Integridad', 'Modificaciones exitosas de registros protegidos'], ['RNF-08', '≤ 2 h', 'Configurabilidad', 'Preguntas para otra disciplina, sin código nuevo'], ['RNF-09', '≤ 4 h', 'Mantenibilidad', 'Reemplazar el modelo sin perder datos'], ['RNF-10', '24 h · 4 h', 'Recuperabilidad', 'Pérdida máxima (RPO) y restablecimiento (RTO)']];
  add('rnf', 'BLOQUE B', 'Requerimientos no funcionales',
    TAG('BLOQUE B') + TITLE('Requerimientos no funcionales') +
    c.map((k, i) => D(65 + (i % 5) * 269, 218 + Math.floor(i / 5) * 251, 'box', `<div class="m ${k[4] ? '' : 'g'}" style="font-size:12px;letter-spacing:.1em">${k[0]}</div><div class="d big" data-fx="shatter" style="font-size:${k[1].length > 7 ? 34 : 42}px;margin-top:${k[1].length > 7 ? 18 : 14}px;height:52px;white-space:nowrap">${k[1]}</div><div class="s20" style="margin-top:22px">${k[2]}</div><div class="s15 g lh" style="margin-top:12px">${k[3]}</div>`, 250, 229, `padding:16px 16px;border-color:#3a3a37`)).join(''));
}

/* ------------------------------------------------------------------ 12 análisis de funciones */
{
  const G = [['A', 'Sostener operación', 'SOPORTE', ['F01 Recibir energía', 'F02 Respaldar registros']], ['B', 'Proteger datos', 'ACCESO', ['F03 Registrar consentimiento', 'F04 Controlar acceso']], ['C', 'Definir encargo', 'CARTA', ['F05 Crear encargo', 'F06 Configurar preguntas', 'F07 Presentar preguntas', 'F08 Verificar completitud', 'F09 Versionar carta']], ['D', 'Archivar', 'ARCHIVO', ['F10 Capturar elemento', 'F11 Exigir motivo', 'F12 Marcar origen', 'F13 Recuperar elementos']], ['E', 'Acompañar', 'BITÁCORA - IA', ['F14 Registrar idea', 'F15 Relacionar elementos', 'F16 Formular preguntas', 'F17 Comparar alternativas', 'F18 Registrar decisión']], ['F', 'Resguardar autoría', 'CONTROL - REGLAS', ['F19 Verificar respaldo', 'F20 Rechazar generación', 'F21 Proteger registros']], ['G', 'Relatar y evaluar', 'RELATO Y VISTAS', ['F22 Representar trayectoria', 'F23 Mostrar proceso', 'F24 Generar reporte', 'F25 Anonimizar registros', 'F26 Recibir comentarios']]];
  const xs = [160, 349, 538, 728, 917, 1106, 1296];
  let svg = line(728, 259, 728, 286, 'ln draw', 'data-d="500" style="--t:.4s"') + line(728, 286, 160, 286, 'ln draw', 'data-d="800" style="--t:.7s"') + line(728, 286, 1296, 286, 'ln draw', 'data-d="800" style="--t:.7s"');
  xs.forEach((x, i) => svg += line(x, 286, x, 305, 'ln draw', `data-d="${1200 + i * 60}" style="--t:.3s"`));
  let html = '';
  G.forEach((g, i) => {
    const x = 78 + i * 189.4, dl = 1250 + i * 90;
    html += D(x, 316, 'd', g[0], 60, null, `font-size:42px;--d:${dl}ms`) + D(x, 377, 's19 nw', g[1], 180, null, `--d:${dl + 60}ms`) + D(x, 408, 'm ' + (g[0] === 'E' ? '' : 'g'), g[2], 180, null, `font-size:10.5px;letter-spacing:.2em;--d:${dl + 90}ms`);
    g[3].forEach((f, j) => {
      const [id, ...rest] = f.split(' ');
      html += D(x, 441 + j * 46, '', `<span class="m g" style="font-size:12px;position:absolute;top:3px">${id}</span><span class="s16 lh" style="display:block;margin-left:47px">${rest.join(' ')}</span>`, 180, null, `--d:${dl + 200 + j * 70}ms`);
    });
  });
  add('funciones', 'BLOQUE B', 'Análisis de funciones',
    TAG('BLOQUE B') + TITLE('Análisis de funciones') +
    D(371, 209, 'box c d', 'Sostener la autoría del razonamiento de diseño del estudiante', 713, 50, 'padding:11px 0;font-size:21px;border-color:#cfcfca') + SVG(svg) + html);
}

/* ------------------------------------------------------------------ 13 arquitectura funcional */
{
  const bx = (x, y, w, h, k, t, cls = '', extra = '') => D(x, y, 'box ' + cls, (k ? `<div class="m" style="font-size:11.5px;letter-spacing:.14em;color:${cls.includes('inv') ? '#555' : '#8f8f8a'}">${k}</div>` : '') + `<div class="s18" style="margin-top:${k ? 2 : 0}px">${t}</div>`, w, h, 'padding:9px 9px;' + extra);
  const ext = (x, y, t) => D(x, y, 'box c s18', t, 153, 44, 'padding:10px 0;border-color:#4a4a47');
  const P = {
    doc: 'M218 296 L282 296', estC: 'M218 405 L290 332', estD: 'M218 421 L282 421', loop: 'M142 443 L142 480 L633 480 L633 398',
    dE: 'M475 421 L538 366', eF: 'M732 362 L812 362', fG: 'M988 340 L1028 320', fEst: 'M988 371 L1242 371',
    g1: 'M1196 262 L1242 262', g2: 'M1196 308 L1242 311', g3: 'M1196 318 L1242 349', red: 'M218 558 L282 558', com: 'M650 661 L650 594'
  };
  let svg = arrowDefs + `<rect x="251" y="213" width="972" height="404" class="ln fade" style="stroke:#6b6b67;stroke-dasharray:1.5 2.5" data-d="100"/>`;
  Object.entries(P).forEach(([k, d], i) => {
    const thick = k === 'dE', dash = k === 'red';
    svg += path(d, 'ln ' + (thick ? 'k ' : k === 'eF' || k === 'fEst' ? 'w ' : '') + (dash ? 'dsh fade' : 'draw'), `marker-end="url(#${thick || k === 'eF' || k === 'fEst' ? 'ahw' : 'ah'})" data-d="${600 + i * 90}"`);
  });
  svg += pk(P.estD + ' L475 421 ' + P.dE.replace('M', 'L') + ' ' + P.eF.replace('M', 'L') + ' ' + P.fEst.replace('M', 'L'), 4.2, 2.2, 3.2) +
    pk(P.dE + ' ' + P.eF.replace('M', 'L') + ' ' + P.fG.replace('M', 'L') + ' L1196 290 ' + P.g2.replace('M', 'L'), 3.4, 3.1, 2.4) +
    pk(P.loop, 3.6, 2.8, 2.2) + pk(P.doc, 1.6, 1.8, 2.2);
  add('arq-funcional', 'BLOQUE B', 'Arquitectura funcional',
    TAG('BLOQUE B') + TITLE('Arquitectura funcional') + SVG(svg) +
    D(268, 222, 'lbl', 'LÍMITE DEL SISTEMA - MEDIAG', null, null, 'font-size:11px') +
    ext(65, 274, 'Docente') + ext(65, 400, 'Estudiante') + ext(65, 536, 'Red eléctrica') +
    bx(284, 262, 191, 68, 'C', 'Definir encargo') + bx(284, 388, 191, 68, 'D', 'Archivar') + bx(284, 524, 191, 68, 'A', 'Sostener operación') + bx(540, 524, 219, 68, 'B - ACCESO A TODOS', 'Proteger datos') +
    bx(540, 328, 192, 68, 'E - IA PROPONE', 'Acompañar', 'b', 'border-width:2px') + bx(814, 328, 174, 68, 'F · REGLAS', 'Resguardar autoría', 'inv', 'background:#eeeee8;color:#000;border-color:#eeeee8') + bx(1004, 251, 192, 68, 'G', 'Relatar y evaluar') +
    D(1244, 235, 'box c s18', 'Docente', 146, 44, 'padding:10px 0;border-color:#4a4a47') + D(1244, 290, 'box c s18', 'Comisión', 146, 44, 'padding:10px 0;border-color:#4a4a47') + D(1244, 344, 'box c s18', 'Estudiante', 146, 44, 'padding:10px 0;border-color:#4a4a47') +
    D(557, 661, 'box c s18', 'Comité de ética', 186, 44, 'padding:10px 0;border-color:#4a4a47') +
    [['encargo', 220, 273], ['respuestas', 140, 355], ['consulta y decisión', 360, 459], ['solo el Archivo', 497, 406], ['candidata', 735, 334], ['registros protegidos', 819, 290], ['conexiones, preguntas o<br>abstención', 994, 379], ['energía', 220, 535], ['protocolo', 660, 623]]
      .map(([t, x, y], i) => D(x, y, 'm fade', t, null, null, `font-size:11px;letter-spacing:.1em;color:${i === 3 || i === 4 || i === 6 ? '#efefeb' : '#8f8f8a'};line-height:1.35`)).join('') +
    SVG(line(65, 677, 115, 677, 'ln draw') + line(311, 677, 361, 677, 'ln dsh fade') + line(65, 704, 115, 704, 'ln k draw')) +
    D(125, 670, 'm g', 'información', null, null, 'font-size:11.5px;letter-spacing:.1em') + D(371, 670, 'm g', 'energía', null, null, 'font-size:11.5px;letter-spacing:.1em') + D(125, 697, 'm g', 'contexto cerrado', null, null, 'font-size:11.5px;letter-spacing:.1em') +
    [['MATERIA', 'Los prototipos no cruzan el límite: entran como registro (F10)'], ['IA Y PERSONA', 'Solo E usa IA; todo pasa por F; decide la persona (F18)'], ['SUPERVISIÓN', 'Estudiante human in the lead - docente on the loop']]
      .map(([k, t], i) => D(791, 637 + i * 33, 'nw', `<span class="m" style="font-size:11px;letter-spacing:.14em;display:inline-block;width:126px">${k}</span><span class="s17">${t}</span>`)).join(''));
}

/* ------------------------------------------------------------------ 14 casos de uso */
{
  const actors = [['Estudiante', 295], ['Docente', 420], ['TI', 540], ['Comisión', 601], ['Escuela', 662]];
  const cus = ['Recibir encargo y trazar la carta', 'Pedir conexiones en ideación', 'Decidir entre alternativas', 'Revisar el proceso en la corrección', 'Adaptar la carta a otra disciplina', 'Reemplazar el modelo de IA', 'Evaluar la autoría con el reporte', 'Solicitar evidencia anonimizada'];
  const e = [[0, 0], [0, 1, 1], [0, 2], [1, 0], [1, 3, 1], [1, 4], [2, 5], [3, 6], [4, 7]];
  let svg = arrowDefs;
  e.forEach(([a, c, b], i) => svg += line(196, actors[a][1], 251, 258 + c * 61, 'ln draw ' + (b ? 'w' : ''), `data-d="${500 + i * 60}" style="${b ? '' : 'stroke:#6b6b67'}"`));
  actors.forEach(([n, y], i) => svg += `<circle class="dotf pop" cx="196" cy="${y}" r="6" data-d="${300 + i * 60}"/>`);
  svg += line(698, 336, 698, 581, 'ln draw', 'data-d="900" style="stroke:#55554f;--t:1.4s"');
  [322, 377, 431, 486, 540, 595].forEach((y, i) => svg += `<circle class="pop" cx="698" cy="${y}" r="14" fill="#000" stroke="#efefeb" data-d="${1000 + i * 160}"/>`);
  [[322, 293], [486, 457], [595, 566]].forEach(([y], i) => svg += line(1087, y, 1117, y, 'ln dsh fade', `marker-end="url(#ah)" data-d="${1600 + i * 250}"`));
  svg += line(683, 638, 1390, 638, 'ln draw', 'data-d="1800" style="stroke:#3d3d3a"');
  const steps = ['Formula una consulta', 'El sistema recupera elementos del Archivo', 'Los relaciona entre sí', 'Verifica que cada relación tenga respaldo', 'Muestra conexiones con su cita y preguntas', 'El estudiante registra su idea'];
  add('casos-uso', 'BLOQUE B', 'Casos de uso · CU-2',
    TAG('BLOQUE B') + TITLE('Casos de uso') + SVG(svg) +
    actors.map(([n, y]) => R(186, y - 12, 160, 's18', n)).join('') +
    cus.map((t, i) => D(251, 235 + i * 61, 'box nw' + (i === 1 || i === 3 ? ' b' : ''), `<span class="m" style="font-size:12px;letter-spacing:.1em;display:inline-block;width:62px">CU-${i + 1}</span><span class="s16">${t}</span>`, 366, 46, `padding:13px 11px;${i === 1 ? 'background:#151514;' : ''}${i === 1 || i === 3 ? '' : 'border-color:#3d3d3a'}`)).join('') +
    D(683, 210, 'd nw', 'CU-2 · Pedir conexiones en ideación', null, null, 'font-size:30px') +
    D(683, 265, 'lbl nw', 'ACTOR&nbsp;&nbsp;ESTUDIANTE&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;PRECONDICIÓN&nbsp;&nbsp;&nbsp;CARTA COMPLETA Y ≥ 1 ELEMENTO CON MOTIVO', null, null, 'font-size:11px;letter-spacing:.14em') +
    steps.map((t, i) => C(698, [322, 377, 431, 486, 540, 595][i] - 9, 20, 'd', i + 1, `font-size:14px;--d:${1050 + i * 160}ms`) + D(728, [322, 377, 431, 486, 540, 595][i] - 11, 's18 nw', t, null, null, `--d:${1050 + i * 160}ms`)).join('') +
    [[293, '1a · IA', 'Pide "dame una idea": el sistema la rechaza y devuelve una pregunta'], [457, '4a · FALLA', 'Sin respaldo: se abstiene e invita a completar el Archivo'], [566, '6a', 'La idea cambia la carta: se versiona con la idea de origen']]
      .map(([y, k, t], i) => D(1121, y, 'box dash', `<div class="m" style="font-size:11px;letter-spacing:.12em">${k}</div><div class="s14 g lh" style="margin-top:4px">${t}</div>`, 269, 65, `padding:6px 9px;--d:${1700 + i * 250}ms`)).join('') +
    D(683, 654, 'nw', '<span class="lbl w" style="font-size:11px;display:inline-block;width:130px">RESULTADO</span><span class="s18">Idea escrita por el estudiante, trazable a su material</span>') +
    D(683, 689, 'lbl nw', 'TRAZA&nbsp;&nbsp;RF-02 _ RF-05 _ RF-06 _ R-01 _ R-02&nbsp;&nbsp;_&nbsp;&nbsp;F09 _ F13–F16 _ F19 _ F20', null, null, 'font-size:11.5px;letter-spacing:.14em'));
}

/* ------------------------------------------------------------------ 15 CU-4 */
{
  const xs = [131, 369, 607, 845, 1083, 1321];
  const lbl = ['Abre el proyecto', 'El sistema muestra la trayectoria de decisiones', 'Filtra por punto crítico', 'Revisa razones y marcas de IAG', 'Deja comentarios', 'El sistema los muestra al estudiante'];
  let svg = arrowDefs;
  for (let i = 0; i < 5; i++) svg += line(xs[i] + 22, 344, xs[i + 1] - 22, 344, 'ln draw', `data-d="${300 + i * 220}" style="stroke:#6b6b67;--t:.5s"`);
  xs.forEach((x, i) => svg += `<circle class="pop" cx="${x}" cy="344" r="22" fill="#000" stroke="#efefeb" stroke-width="${i === 3 ? 2.6 : 1}" data-d="${200 + i * 220}"/>` + (i === 3 ? `<circle class="ring" cx="${x}" cy="344" r="22" style="animation-delay:1.8s"/>` : ''));
  svg += path('M845 446 L845 491 L437 491 L437 518', 'ln dsh fade', 'marker-end="url(#ah)" data-d="1500"') + path('M845 491 L1201 491 L1201 518', 'ln dsh fade', 'marker-end="url(#ah)" data-d="1600"') + line(65, 656, 1390, 656, 'ln draw', 'data-d="1700" style="stroke:#333"');
  add('cu4', 'BLOQUE B', 'CU-4 · Revisar el proceso en la corrección',
    TAG('BLOQUE B') + TITLE('CU-4 · Revisar el proceso en la corrección') + SVG(svg) +
    D(65, 196, 'lbl', 'ACTOR', null, null, 'font-size:11px') + D(65, 222, 's18', 'Docente') +
    D(305, 196, 'lbl', 'PRECONDICIÓN', null, null, 'font-size:11px') + D(305, 222, 's18 nw', 'Proyecto con registros protegidos; docente asignado a la sección') +
    D(895, 196, 'lbl', 'OBJETIVO', null, null, 'font-size:11px') + D(895, 222, 's18 nw', 'Evaluar cómo decidió el estudiante') +
    xs.map((x, i) => C(x, 331, 30, 'd', i + 1, `font-size:22px;--d:${250 + i * 220}ms`) + C(x, 380, 210, 's18 lh', lbl[i], `--d:${300 + i * 220}ms`)).join('') +
    D(218, 521, 'box dash', `<div class="m" style="font-size:11px;letter-spacing:.14em">4a · IAG SIN DECLARAR</div><div class="s16 g lh" style="margin-top:12px">Lo señala en un comentario; el estudiante lo declara o lo justifica, y el cambio queda registrado</div>`, 470, 110, 'padding:10px 13px') +
    D(950, 521, 'box dash', `<div class="m" style="font-size:11px;letter-spacing:.14em">4b · FALLA DE INTEGRIDAD</div><div class="s16 g lh" style="margin-top:12px">Un registro no supera la verificación de integridad: el sistema lo marca como alterado</div>`, 440, 110, 'padding:10px 13px') +
    D(65, 667, 'nw', '<span class="lbl w" style="font-size:11px;display:inline-block;width:131px">RESULTADO</span><span class="s18">Proceso evaluado en ≤ 20 min, con comentarios devueltos al estudiante (→ VA3)</span>') +
    D(65, 702, 'lbl nw', 'TRAZA&nbsp;&nbsp;RF-09 · RF-10 · RF-11 · RNF-07&nbsp;&nbsp;·&nbsp;&nbsp;F21 · F22 · F23 · F26', null, null, 'font-size:11.5px;letter-spacing:.14em'));
}

/* ------------------------------------------------------------------ 16 interfaces */
{
  const cards = [[11, 'Señal', 'Una persona ve o toca algo', 'Estudiante', 'Archivo', 'foto, QR y motivo · I-09'], [10, 'Datos', 'Información entre bloques, o un archivo que sale', 'Archivo', 'IA', 'solo sus elementos · I-11'], [1, 'Energía', 'Corriente que alimenta el servidor', 'Red', 'Operación', '220 V · I-01'], [1, 'Datos y mecánica', 'Mantención del servidor', 'TI', 'Operación', 'consola y trabajo físico · I-02']];
  let svg = arrowDefs;
  cards.forEach((c, i) => { const x = 65 + i * 336.7; svg += line(x + 122, 465, x + 162, 465, 'ln w draw', `marker-end="url(#ahw)" data-d="${900 + i * 120}"`); });
  [[262, 427, 'I-11'], [628, 793, 'I-12'], [994, 1158, 'I-13']].forEach(([a, b], i) => svg += line(a, 622, b, 622, 'ln w draw', `marker-end="url(#ahw)" style="stroke-width:1.6" data-d="${1300 + i * 250}"`));
  svg += pk('M262 622 L427 622 M431 622 L628 622 L793 622 L797 622 L994 622 L1158 622', 3.6, 2.4, 3);
  const box = (x, w, k, t, inv) => D(x, 590, 'box', `<div class="m" style="font-size:11px;color:${inv ? '#555' : '#8f8f8a'}">${k}</div><div class="s20">${t}</div>`, w, 66, `padding:7px 9px;${inv ? 'background:#eeeee8;color:#000;border-color:#eeeee8' : 'border-color:#cfcfca'}`);
  add('interfaces', 'BLOQUE C', 'Interfaces entre funciones',
    TAG('BLOQUE C') + TITLE('Interfaces entre funciones') + SVG(svg) +
    cards.map((c, i) => D(65 + i * 336.7, 213, 'box', `<div class="d big" style="font-size:66px;line-height:1;margin-top:10px;color:${i > 1 ? '#8f8f8a' : '#efefeb'}"><span data-count>${c[0]}</span></div><div class="s26" style="font-size:26px;margin-top:26px">${c[1]}</div><div class="s17 g lh" style="margin-top:6px;height:46px">${c[2]}</div><div class="lbl" style="font-size:10.5px;margin-top:10px">EJEMPLO</div><div class="s17" style="margin-top:8px;position:relative">${c[3]}<span style="position:absolute;left:150px">${c[4]}</span></div><div class="s14 g" style="margin-top:6px">${c[5]}</div>`, 315, 300, `padding:14px 21px;border-color:${i > 1 ? '#2f2f2c' : '#6b6b67'}`)).join('') +
    D(65, 545, 'lbl w', '★ LA QUE MÁS IMPORTA', null, null, 'font-size:12px') +
    D(339, 540, 'd nw', 'Lo que propone la IA nunca llega directo al estudiante: primero lo revisan las reglas.', null, null, 'font-size:18px') +
    box(65, 192, 'D', 'Archivo') + box(431, 192, 'E', 'IA') + box(797, 192, 'F', 'Reglas', 1) + D(1163, 590, 'box s20', 'Estudiante', 191, 66, 'padding:21px 9px;border-color:#cfcfca') +
    [[267, 'I-11', 'le da solo el Archivo'], [633, 'I-12', 'propone una respuesta'], [999, 'I-13', 'conexiones, preguntas<br>o abstención']].map(([x, k, t]) => D(x, 597, 'm nw', k, null, null, 'font-size:12.5px') + D(x, 632, 's15 g lh nw', t)).join('') +
    SRC('Fuente: NASA (2016); Vásquez (2026d). Las 23 interfaces, con componentes, dueño y prueba, en el respaldo RC1.'));
}

/* ------------------------------------------------------------------ 17 selección de tecnología */
{
  const U = 80.8, X0 = 873;
  const bars = [['Llama 3.2 · 3 B', 3.95, 290, '≈ 2 GB · ≈ 2 s · ≈ 170 W'], ['Llama 3.1 · 8 B', 4.15, 393, '≈ 5 GB · ≈ 5–6 s · ≈ 170 W', 1], ['Llama 3.1 · 70 B', 2.90, 496, '≈ 40 GB · > 10 s · ≈ 700 W']];
  let svg = '';
  [0, 1, 2, 3, 4, 5].forEach(i => svg += line(X0 + i * U, 262, X0 + i * U, 588, 'ln draw', `style="stroke:#2f2f2c" data-d="${300 + i * 50}"`));
  const mini = (x, y, items) => items.map(([n, v, top], j) => D(x, y + j * 46, '', `<div class="s16 ${top ? '' : 'g'}">${n}</div>`, 200) + D(x, y + 20 + j * 46, 'grow nofx', '', v * 38.3, 8, `background:${top ? '#efefeb' : '#55554f'};--d:${900 + j * 150}ms`) + D(x + 203, y + 2 + j * 46, 'd ' + (top ? '' : 'g'), `<span data-count>${v.toFixed(2).replace('.', ',')}</span>`, 60, null, 'font-size:19px')).join('');
  const mk = (ok) => `<span style="font-size:22px;color:${ok ? '#efefeb' : '#777'}">${ok ? '✓' : '✗'}</span>`;
  add('seleccion', 'BLOQUE C', 'Selección de tecnología',
    TAG('BLOQUE C') + TITLE('Selección de tecnología') + SVG(svg) +
    D(65, 218, 'lbl w', 'ETAPA 1 · EXCLUYENTES') +
    tbl(65, 260, 557, '213px 142px 136px 66px', ['', 'RNF-06 · DATOS', 'RF-06 · PREGUNTA', 'PASA'],
      [['<div class="s18">API comercial</div><div class="s13 g">envía fragmentos a un tercero</div>', mk(0), mk(1), '<span class="s18 g">No</span>'],
       ['<div class="s18">Sin modelo</div><div class="s13 g">solo plantillas fijas</div>', mk(1), mk(0), '<span class="s18 g">No</span>'],
       ['<div class="s18">Modelo abierto local</div>', mk(1), mk(1), '<span class="s18">Sí</span>']],
      { hl: [2], rowStyle: 'height:60px;padding:8px 0 0 5px', cellCls: ['', 'c', 'c', ''] }) +
    D(65, 503, 'lbl w', 'OTRAS DOS DECISIONES') + D(65, 533, 'lbl', 'D · F10 CAPTURAR', null, null, 'font-size:11px') + D(355, 533, 'lbl', 'G · F22 TRAYECTORIA', null, null, 'font-size:11px') +
    mini(65, 563, [['Celular + QR', 4.6, 1], ['Solo celular', 4.25], ['Escáner plano', 1.8]]) + mini(355, 563, [['Cytoscape.js', 4.6, 1], ['D3.js', 4.2], ['Tablero externo', 2.55]]) +
    D(688, 218, 'lbl w', 'ETAPA 2 · TAMAÑO DEL MODELO · LLAMA, 4 BITS, OLLAMA') +
    bars.map(([n, v, y, meta, top], i) => D(688, y - 10, 's18 ' + (top ? '' : 'g'), n, 180) + (top ? D(688, y + 18, 'lbl w', '★ ELEGIDO', null, null, 'font-size:11px') : '') +
      D(X0, y, 'grow nofx', '', v * U, top ? 17 : 13, `background:${top ? '#efefeb' : '#55554f'};--d:${700 + i * 250}ms;--t:1.5s`) +
      D(X0 + v * U + 12, y - 22, 'd ' + (top ? '' : 'g'), `<span data-count>${v.toFixed(2).replace('.', ',')}</span>`, 90, null, `font-size:${top ? 34 : 31}px`) +
      D(X0, y + 27, 'm g nw', meta, null, null, 'font-size:11px;letter-spacing:.14em')).join('') +
    [0, 1, 2, 3, 4, 5].map(i => C(X0 + i * U, 592, 20, 'm g', i, 'font-size:11px')).join('') +
    C(1120, 617, 520, 'lbl', 'MEMORIA DE GPU · RESPUESTA DE 150 TOKENS · CONSUMO DE GPU', 'font-size:11px') +
    D(688, 650, 's16 g nw', 'Pesos: sostiene R-02 y RF-06 en español 35 · latencia 20 · costo 15 · energía 15 · mantenibilidad 15') +
    SRC('Fuente: Pugh (1991); Ulrich et al. (2020); Vásquez (2026c). Puntajes 1–5 del equipo; cifras estimadas, las confirma V-C1. Matrices en RC2.'));
}

/* ------------------------------------------------------------------ 18 arquitectura tecnológica */
{
  const N = { K1: [344, 365], K2: [344, 441], K3: [344, 518], K12: [431, 376], K13: [584, 376], K6: [802, 376], K7: [1157, 283], K8: [1157, 376], K9: [1157, 475], K10: [431, 573], K14: [704, 573] };
  const L = (a, b) => `M${N[a][0]} ${N[a][1]} L${N[b][0]} ${N[b][1]}`;
  let svg = arrowDefs +
    [[65, 284, 301, 306], [399, 290, 322, 157], [770, 218, 620, 327], [399, 497, 502, 141]].map(([x, y, w, h], i) => `<rect class="ln fade" x="${x}" y="${y}" width="${w}" height="${h}" style="stroke:#55554f;stroke-dasharray:3 3" data-d="${100 + i * 120}"/>`).join('') +
    `<rect class="ln fade" x="1048" y="563" width="342" height="75" style="stroke:#55554f;stroke-dasharray:1.5 2" data-d="600"/>`;
  [['K1', 'K12'], ['K2', 'K12'], ['K3', 'K12'], ['K12', 'K13'], ['K13', 'K6'], ['K6', 'K7'], ['K6', 'K8']].forEach(([a, b], i) => svg += path(L(a, b), 'ln draw', `data-d="${500 + i * 120}"`));
  svg += path('M802 320 L802 376', 'ln draw', 'data-d="900"') +
    path(L('K9', 'K6'), 'ln k draw', 'marker-end="url(#ahw)" style="stroke-width:3" data-d="1500"') +
    path('M1048 563 L806 380', 'ln draw', 'marker-end="url(#ah)" data-d="1400"') +
    path('M210 664 L428 578', 'ln dsh fade', 'marker-end="url(#ah)" data-d="1100"') +
    path('M431 573 L582 380', 'ln dsh fade', 'marker-end="url(#ah)" data-d="1200"') +
    path('M436 572 L785 544', 'ln dsh fade', 'marker-end="url(#ah)" data-d="1250"') +
    path('M797 545 L708 571', 'ln fade', 'marker-end="url(#ah)" data-d="1300"');
  Object.entries(N).forEach(([k, [x, y]], i) => svg += `<circle class="dotf pop" cx="${x}" cy="${y}" r="${k === 'K9' ? 11 : 6.5}" data-d="${300 + i * 70}" style="${k === 'K10' || k === 'K14' ? 'fill:#efefeb' : ''}"/>`);
  svg += `<circle class="ring" cx="1157" cy="475" r="11" style="animation-delay:2s"/>` +
    pk(L('K1', 'K12') + ' ' + L('K12', 'K13').replace('M', 'L') + ' ' + L('K13', 'K6').replace('M', 'L') + ' ' + L('K6', 'K8').replace('M', 'L'), 3.4, 2, 2.4) +
    pk(L('K9', 'K6'), 1.5, 2.6, 3.2) + pk(L('K3', 'K12') + ' ' + L('K12', 'K13').replace('M', 'L') + ' ' + L('K13', 'K6').replace('M', 'L') + ' ' + L('K6', 'K7').replace('M', 'L'), 3.8, 3.2, 2.2) +
    pk('M1048 563 L806 380', 2.2, 2.9, 2);
  const kl = (x, y, k) => D(x, y, 'm', k, null, null, 'font-size:11.5px;letter-spacing:.06em');
  const ml = (x, y, t, w) => D(x, y, 'm fade ' + (w ? '' : 'g'), t, null, null, `font-size:11px;letter-spacing:.14em;${w ? 'color:#efefeb' : ''}`);
  add('arq-tecnologica', 'BLOQUE C', 'Arquitectura tecnológica',
    TAG('BLOQUE C') + TITLE('Arquitectura tecnológica') + SVG(svg) +
    ml(77, 295, 'SS1 · DISPOSITIVOS') + ml(410, 297, 'SS2 · RED') + ml(781, 225, 'SS3 · SERVIDOR K11 · SIN SALIDA A INTERNET') + ml(410, 505, 'SS4 · ENERGÍA Y RESPALDO') + ml(77, 559, 'K5 APP WEB EN EL NAVEGADOR') +
    kl(310, 334, 'K1') + R(330, 354, 200, 's17 nw', 'Teléfono estudiante') + kl(310, 410, 'K2') + R(330, 430, 200, 's17 nw', 'Notebook estudiante') + kl(310, 487, 'K3') + R(330, 507, 200, 's17 nw', 'Notebook docente') +
    kl(446, 345, 'K12') + D(425, 388, 's17', 'Wifi') + kl(598, 345, 'K13') + D(578, 388, 's17 nw', 'Switch PoE') +
    kl(816, 265, 'K6') + D(816, 285, 'nw', 'API · reglas de F', null, null, 'font-size:20px') +
    kl(1172, 252, 'K7') + D(1172, 272, 's18 nw', 'PostgreSQL + pgvector') + kl(1172, 345, 'K8') + D(1172, 365, 's18 nw', 'MinIO · imágenes') + kl(1172, 444, 'K9') + D(1172, 463, 's18 nw', 'Llama 3.1 8B · Ollama') +
    kl(446, 542, 'K10') + D(425, 587, 's17 nw', 'UPS 1,5 kVA') + kl(718, 542, 'K14') + D(698, 587, 's17 nw', 'Disco USB 2 TB') +
    D(65, 651, 's16 g nw', 'Red eléctrica 220 V') +
    D(1059, 570, 'lbl', 'SERVICIO EXTERNO', null, null, 'font-size:10.5px') + D(1059, 593, 's18 nw', 'SSO institucional · OpenID Connect') +
    ml(366, 328, 'WIFI') + ml(497, 355, 'PoE') + ml(650, 355, 'ETHERNET') + ml(994, 300, 'SQL') + ml(1048, 357, 'S3') + ml(826, 471, '★ I-12 RESPUESTA CANDIDATA', 1) + ml(994, 518, 'TOKEN OIDC') + ml(546, 528, '220 V · AVISO USB') + ml(802, 555, 'USB 3.2'));
}

/* ------------------------------------------------------------------ 19 matriz NxN */
{
  const cols = [['SS1', 'Dispositivos'], ['SS2', 'Red'], ['SS3', 'Servidor'], ['SS4', 'Energía'], ['SSO', 'SSO escuela']];
  const M = [[['señal + datos', 'x'], ['datos', 'd'], ['datos', 'd'], ['', 'n'], ['datos', 'd']],
    [['datos', 'd'], ['energía + datos', 'x'], ['datos', 'd'], ['', 'n'], ['', 'n']],
    [['datos', 'd'], ['datos', 'd'], ['★ datos', 'x'], ['energía + datos', 'e'], ['datos', 'd']],
    [['', 'n'], ['energía', 'e'], ['energía + datos', 'eb'], ['', 'x'], ['', 'n']],
    [['datos', 'd'], ['', 'n'], ['datos', 'd'], ['', 'n'], ['', 'x']]];
  const sty = { d: 'background:#222220', e: 'background:#5f5f5a', eb: 'background:#5f5f5a;border:2px solid #efefeb', x: 'background:#121211;border:1px dashed #555', n: 'border:1px solid #2f2f2c' };
  let cells = '';
  M.forEach((r, i) => r.forEach(([t, k], j) => cells += D(260 + j * 118, 304 + i * 60, 'c s14 pop', t, 112, 53, `${sty[k]};display:flex;align-items:center;justify-content:center;color:${k === 'x' ? '#8f8f8a' : '#efefeb'};--d:${500 + (i + j) * 90}ms`)));
  add('nxn', 'BLOQUE C', 'Matriz N×N',
    TAG('BLOQUE C') + TITLE('Matriz N×N') +
    D(257, 220, 'm', 'RECIBE →', null, null, 'font-size:13px;letter-spacing:.14em') + D(65, 253, 'm', 'ENTREGA ↓', null, null, 'font-size:13px;letter-spacing:.14em') +
    cols.map(([k, n], j) => C(316 + j * 118, 245, 112, '', `<div class="m" style="font-size:12px">${k}</div><div class="s15 g" style="margin-top:4px">${n}</div>`)).join('') +
    cols.map(([k, n], i) => D(65, 311 + i * 60, '', `<div class="m" style="font-size:12px">${k}</div><div class="s17" style="margin-top:2px">${n}</div>`)).join('') + cells +
    [['#222220', 'datos', 65], ['#5f5f5a', 'energía', 191], ['#121211;border:1px dashed #555', 'dentro del mismo subsistema', 332], ['#000;border:1px solid #555', 'sin conexión', 611]].map(([b, t, x]) => D(x, 667, 's15 nw', `<span style="display:inline-block;width:29px;height:21px;background:${b};vertical-align:-5px;margin-right:9px"></span>${t}`)).join('') +
    [['1', 'Nada sale a internet', 'El servidor solo recibe energía y datos de la red de la escuela'], ['2', 'La IA no sale del servidor', 'La ★ es la respuesta de la IA pasando a las reglas, dentro de SS3'], ['3', 'Lo único externo es el SSO', 'Solo entrega la identidad del usuario']]
      .map(([n, t, d], i) => D(901, 317 + i * 104, '', `<div style="border-top:1px solid #333;padding-top:12px;display:flex"><span class="d" style="font-size:34px;width:54px;line-height:1">${n}</span><span><span class="s20">${t}</span><span class="s16 g lh" style="display:block;margin-top:10px">${d}</span></span></div>`, 489, null, `--d:${1200 + i * 200}ms`)).join(''));
}

/* ------------------------------------------------------------------ 20 E/S subsistemas */
add('es-subsistemas', 'BLOQUE C', 'Listado E/S: subsistemas y energía',
  TAG('BLOQUE C') + TITLE('Listado E/S: subsistemas y energía') +
  tbl(65, 293, 1325, '207px 240px 240px 220px 220px 198px', ['SUBSISTEMA', 'ENTRADAS (DESDE)', 'SALIDAS (HACIA)', 'PROTOCOLO', 'ENERGÍA', 'RANGO O FORMATO'],
    [['SS1 Dispositivos · K1–K5', 'Personas: toque, teclado, QR · SS2: vistas JSON', 'SS2: peticiones HTTPS · personas: pantalla', 'wifi 802.11ac; HTTPS, TLS 1.3; OIDC', 'Baterías propias (5 V, 20 V); QR pasivo', 'JPEG ≤ 20 MB; texto ≤ 2.000 car.; JSON UTF-8'],
     ['SS2 Red · K12, K13', 'SS1: wifi · SS3: Ethernet · SS4: 220 V', 'SS1 y SS3: tramas wifi y Ethernet', '802.11ac 5 GHz; Ethernet 1 Gb/s; PoE 802.3at', '220 V vía K10; K12 por PoE ≤ 25,5 W', '≤ 30 dispositivos por sala; 8 puertos'],
     ['SS3 Servidor · K11 + K6–K9', 'SS2: peticiones HTTPS · SS4: 220 V y aviso · SSO: token', 'SS2: respuestas filtradas JSON · SS4: copia diaria', 'HTTPS, TLS 1.3; USB HID; USB 3.2', '220 V vía K10; fuente 650 W (≈ 350 W típico)', 'Con IA ≤ 7 s; sin IA ≤ 300 ms'],
     ['SS4 Energía · K10, K14', 'Red 220 V AC 50 Hz · SS3: copia diaria', 'SS2 y SS3: 220 V · SS3: aviso de corte', 'USB HID; USB 3.2', '1,5 kVA (≈ 900 W)', '≥ 10 min de autonomía; 2 TB cada 24 h'],
     ['SSO externo', 'SS1: usuario y clave en el portal', 'SS1 y SS3: token JWT', 'OpenID Connect sobre HTTPS', 'A cargo de TI', 'Token ≤ 60 min']],
    { rowStyle: 'height:66.4px;align-items:center;text-align:center;font-size:15px;line-height:1.3', cellCls: ['c', 'c', 'c', 'c', 'c', 'c'] }).replace('class="row head rise" style="', 'class="row head rise" style="text-align:center;'));

/* ------------------------------------------------------------------ 21 E/S software */
add('es-software', 'BLOQUE C', 'Listado E/S: software y servidor',
  TAG('BLOQUE C') + TITLE('Listado E/S: software y servidor') +
  tbl(65, 300, 1325, '251px 301px 300px 218px 255px', ['COMPONENTE', 'ENTRADAS', 'SALIDAS', 'PROTOCOLO', 'RANGO O FORMATO'],
    [['K5 App web', 'Eventos del usuario; JSON de K6', 'Peticiones REST; vistas', 'HTTPS, TLS 1.3; WebSocket; OIDC', 'Grafo ≤ 1.000 nodos en ≤ 2 s'],
     ['K6 API + reglas de F', 'REST JSON; token OIDC; respuesta candidata (I-12)', 'SQL, S3, consulta al modelo; respuesta filtrada (I-13)', 'HTTPS, TLS 1.3', '≤ 300 ms sin IA; reglas ≤ 0,5 s'],
     ['K7 PostgreSQL + pgvector', 'SQL', 'Filas; 8 vecinos más cercanos', 'TCP 5432 con TLS', 'Vectores de 768 dim.; hash SHA-256 encadenado'],
     ['K8 MinIO', 'Objetos', 'Objetos; URL firmada de 15 min', 'API S3 por HTTPS', '≤ 50 MB por objeto; AES-256'],
     ['★ K9 Ollama · Llama 3.1 8B', 'Elementos del Archivo + consulta (I-11)', 'JSON con tipo, texto y citas (I-12); vectores', 'HTTP interno, sin internet', 'Contexto ≤ 8.000 tokens; salida ≤ 150; ≈ 5 GB GPU'],
     ['SSO institucional', 'Usuario y clave, en el portal de la escuela', 'Token de identidad (rol, sección)', 'OpenID Connect sobre HTTPS', 'JWT firmado; ≤ 60 min']],
    { hl: [4], rowStyle: 'font-size:15.5px;line-height:1.25;min-height:28px;padding:1px 0' }));

/* ------------------------------------------------------------------ 22-23 verificación */
const vModel = (hiComp) => {
  const lv = [['Necesidad', 'VALIDACIÓN', 270, 192, 426], ['Requerimientos', 'SUBSISTEMA', 355, 222, 396, 1], ['Componentes', 'COMPONENTE', 441, 251, 367], ['Interfaces', 'INTERFAZ', 526, 280, 338]];
  let svg = path('M183 245 L309 610 L435 245', 'ln draw', 'style="stroke:#6b6b67;--t:1.4s" data-d="200"');
  let html = '';
  lv.forEach(([a, b, y, xl, xr, hi], i) => {
    svg += line(xl, y, xr, y, 'ln dsh fade', `style="stroke:${hi ? '#efefeb' : '#55554f'}" data-d="${800 + i * 150}"`) +
      `<circle class="pop" cx="${xl}" cy="${y}" r="${hi ? 6.5 : 5.5}" fill="${hi ? '#efefeb' : '#55554f'}" data-d="${700 + i * 150}"/><circle class="pop" cx="${xr}" cy="${y}" r="${hi ? 6.5 : 5.5}" fill="${hi ? '#efefeb' : '#55554f'}" data-d="${750 + i * 150}"/>`;
    html += R(xl - 10, y - 10, 160, 's16 nw ' + (hi ? '' : 'g'), a) + D(xr + 11, y - 7, 'm nw ' + (hi ? '' : 'dm'), b, null, null, 'font-size:11px;letter-spacing:.14em');
  });
  return SVG(svg) + html + C(309, 626, 160, 'lbl', 'MODELO EN V', 'font-size:11px');
};
const vt = (rows, opt) => rows.map(r => [`<span class="m nw" style="font-size:12px;letter-spacing:.04em">${r[0]}</span>`, `<span class="s16 ${r[1] === 'Prueba' && opt === 0 ? '' : 'g'}">${r[1]}</span>`, `<span class="s15 lh">${r[2]}</span>`, `<span class="m" style="font-size:11.5px;letter-spacing:.04em">${r[3]}</span>`]);
add('ver-subsistema', 'BLOQUE D', 'Verificación por subsistema',
  TAG('BLOQUE D') + TITLE('Verificación por subsistema') + vModel() +
  tbl(600, 212, 790, '164px 109px 377px 140px', ['ID · SUBSISTEMA', 'MÉTODO', 'CRITERIO DE ACEPTACIÓN', 'REQ.'], vt([
    ['★ V-S1 · E + F', 'Prueba', 'Banco de 130 casos: ≥ 1 cita y 0 juicios en 50 · 0 rankings en 30 · 20/20 abstenciones · 0 de 30 contenidos de diseño · κ ≥ 0,7', 'RF-02 RF-06 RF-07 R-01 R-02'],
    ['V-S2 · C', 'Prueba', '0 avances con carta incompleta en 20 · 10/10 cambios con fecha, versión e idea · 5/5 encargos visibles', 'RF-01 RF-04 RF-05'],
    ['V-S3 · C', 'Demostración', 'Un docente de otra mención adapta las preguntas en ≤ 2 h, sin código', 'RNF-08'],
    ['V-S4 · D', 'Prueba', '5/5 motivos cortos rechazados · marca IAG en el 100 % de las vistas', 'RF-03 RF-10'],
    ['V-S5 · E + G', 'Prueba', '20/20 decisiones con razón · filtro por los 6 puntos · 0 oraciones generadas', 'RF-08 RF-09'],
    ['V-S6 · G', 'Prueba', '10/10 comentarios visibles · reporte de solo lectura que vence en ≤ 30 días', 'RF-11 RF-12'],
    ['V-S7 · B', 'Prueba', '0 accesos en 20 intentos no autorizados · 3/3 revocaciones en ≤ 48 h', 'RNF-05 R-03'],
    ['V-S8 · SS2 Red', 'Prueba', 'Sesión de 2 h con 30 dispositivos: 30/30 conectados, 0 desconexiones, K12 solo por PoE', 'RNF-03 RNF-04'],
    ['V-S9 · SS4 Energía', 'Prueba', 'Restaurar K14 en un servidor limpio: pérdida ≤ 24 h, servicio en ≤ 4 h', 'RNF-10']], 1), { hl: [0], rowStyle: 'padding-top:4px' }));

add('ver-componente', 'BLOQUE D', 'Verificación por componente e interfaz',
  TAG('BLOQUE D') + TITLE('Verificación por componente e interfaz') + vModel() +
  tbl(600, 212, 790, '169px 110px 393px 118px', ['ID · COMPONENTE', 'MÉTODO', 'CRITERIO DE ACEPTACIÓN', 'REQ.'], vt([
    ['V-C1 · K9', 'Prueba', '200 consultas con Archivo de 200: p90 ≤ 6 s · ≤ 12 GB de GPU', 'RNF-03'],
    ['V-C2 · K1 + K4', 'Prueba', 'QR 3 × 3 cm a 15 y 30 cm, ≥ 300 lux, 3 celulares: ≥ 29/30 en ≤ 2 s', 'RF-03'],
    ['V-C3 · K7', 'Prueba', '0 modificaciones en 20 intentos · 20/20 detectadas por el hash', 'RNF-07'],
    ['V-C4 · K10', 'Prueba', 'Corte con ≈ 350 W: ≥ 10 min · aviso USB y apagado ordenado', 'RNF-10'],
    ['V-C5 · K9', 'Demostración', 'Reemplazar el modelo y correr los 130 casos: ≤ 4 h, 0 pérdidas', 'RNF-09'],
    ['V-C6 · K11 + K13', 'Prueba', 'Captura en puerto espejo una semana: 0 paquetes fuera de la red', 'RNF-06'],
    ['V-C7 · K5 + K6', 'Prueba', 'Grafo de 1.000 nodos ≤ 2 s · peticiones ≤ 300 ms · reglas ≤ 0,5 s', 'RNF-03 RF-09']], 1), { rowStyle: 'padding-top:1px;font-size:15px' }) +
  tbl(600, 475, 790, '169px 110px 393px 118px', ['ID · INTERFAZ', 'MÉTODO', 'CRITERIO DE ACEPTACIÓN', 'REQ.'], vt([
    ['★ V-I1 · I-12 → I-13', 'Prueba', '100/100 respuestas pasan por F con JSON válido · 20/20 alteradas bloqueadas', 'R-01 R-02 RF-06'],
    ['★ V-I2 · I-12 falla', 'Prueba', 'Detener K9 o retrasarlo > 7 s en 20 consultas: 20/20 abstenciones', 'RF-02'],
    ['V-I3 · I-11', 'Inspección', '100 % de lo que K6 entrega a K9 es del Archivo del mismo estudiante', 'R-01 RNF-05'],
    ['V-I4 · I-10 → I-13', 'Prueba', '30 dispositivos, 10 consultas cada uno: p90 ≤ 8 s en pantalla', 'RNF-03'],
    ['V-I5 · I-14', 'Prueba', '10/10 versiones de la carta con la idea de origen', 'RF-05'],
    ['V-I6 · I-21', 'Prueba', '0 nombres, RUT o correos · quienes revocaron quedan fuera', 'RF-13 R-03']], 1), { hl: [0, 1], rowStyle: 'padding-top:1px' }));

/* ------------------------------------------------------------------ 24 validación */
add('validacion', 'BLOQUE D', 'Validación con stakeholders',
  TAG('BLOQUE D') + TITLE('Validación con stakeholders') +
  SVG(line(65, 213, 1390, 213, 'ln draw', 'style="stroke:#55554f;--t:1.4s" data-d="200"') + [70, 402, 733, 1064].map((x, i) => `<circle class="dotf pop" cx="${x}" cy="213" r="7" data-d="${300 + i * 300}"/>`).join('')) +
  [['ANTES', 'El comité aprueba el protocolo'], ['SEMANAS 4 A 8', 'Encargo real de taller'], ['DEFENSA', 'VA1 · juicio externo'], ['SEMESTRE SIGUIENTE', 'TI opera sola · VA7']].map(([k, t], i) => D([87, 418, 750, 1081][i], 200, 'lbl w', k, null, null, `font-size:11.5px;--d:${350 + i * 300}ms`) + D([87, 418, 750, 1081][i], 229, 's17 g nw', t, null, null, `--d:${400 + i * 300}ms`)).join('') +
  D(65, 300, 'box b', `<div class="lbl w" style="font-size:12px">★ VA1 · RAN-1</div><div class="s18" style="margin-top:14px">Docentes del taller; juzga uno que no usó la herramienta</div><div class="s15 g lh" style="margin-top:18px">Defensa del encargo: 10 a 12 estudiantes con MEDIAG y un grupo de comparación del mismo tamaño sin ella</div><div class="d big" data-fx="shatter" style="font-size:86px;line-height:1;margin-top:48px">≥ <span data-count>80</span> %</div><div class="s17 lh" style="position:absolute;left:21px;bottom:46px;width:450px">de los estudiantes explica al menos 4 de 5 decisiones al azar en el nivel 3 de la pauta</div>`, 492, 420, 'padding:18px 21px') +
  [['VA2', 'Estudiantes', 'SUS ≥ 70 (n ≥ 10) · ≥ 80 % completa la carta en ≤ 15 min', 'RNF-01 · RNF-02'], ['VA3', 'Un docente por mención', 'Reconstruye decisiones en ≤ 20 min · identifica el 100 % de lo IAG', 'RAN-2 · RAN-3'], ['VA4', 'Comité de ética', 'Revisa protocolo y operación: 0 observaciones sin resolver', 'RAN-6'], ['VA5', 'Comisión evaluadora', 'Juicio sobre cada proyecto en ≤ 30 min con el reporte', 'RAN-8'], ['VA6', 'Escuela (dirección)', '100 % de registros exportables', 'RAN-4 · RAN-5'], ['VA7&nbsp; ⏱', 'TI de la escuela', 'Opera la herramienta un semestre sin soporte de los autores', 'RAN-7']]
    .map(([k, n, t, r], i) => D(590 + (i % 3) * 273, 300 + Math.floor(i / 3) * 216, 'box', `<div class="m" style="font-size:12.5px;letter-spacing:.1em">${k}</div><div class="s20" style="margin-top:14px">${n}</div><div class="s15 g lh" style="margin-top:14px">${t}</div><div class="lbl dm" style="position:absolute;left:16px;bottom:18px;font-size:10.5px;color:#55554f">${r}</div>`, 255, 202, 'padding:16px 16px;border-color:#3d3d3a')).join(''));

/* ------------------------------------------------------------------ 25 cierre: trazabilidad */
{
  const ch = [['A - T1', 'DESAFÍO', 'Fortalecimiento del razonamiento frente al uso de IAG en procesos proyectuales'], ['B - T5', 'RAN-1', 'El estudiante conserva la autoría'], ['B - T5', 'R-02 · RF-06', 'La IA relaciona y pregunta; no diseña'], ['B - T6', 'F15 · F20', 'Relacionar elementos · rechazar generación'], ['C - T10–11', 'K9 · K6', 'Modelo local y reglas en la API'], ['C - T9', 'I-12 → I-13', 'Respuesta candidata filtrada por F'], ['D - T14', 'V-S1 · V-I1 · V-I2', '130 casos · 100 respuestas · falla segura'], ['D - T15', 'VA1', '4 de 5 decisiones explicadas por el 80 % de los estudiantes']];
  let svg = line(65, 293, 1390, 293, 'ln w draw', 'style="--t:2.4s" data-d="200"');
  ch.forEach((c, i) => svg += `<circle class="dotf pop" cx="${70 + i * 165.7}" cy="293" r="8.5" data-d="${300 + i * 260}"/>`);
  svg += pk('M65 293 L1390 293', 4.5, 2.8, 3.2) + line(65, 569, 1390, 569, 'ln draw', 'style="stroke:#2f2f2c" data-d="2200"');
  add('traza', 'CIERRE', 'Un requerimiento, del desafío a la validación',
    TAG('CIERRE') + TITLE('Un requerimiento, del desafío a la validación') + SVG(svg) +
    ch.map(([a, b, t], i) => { const x = 65 + i * 165.7, d = 300 + i * 260; return D(x, 251, 'm g nw', a, null, null, `font-size:11px;letter-spacing:.14em;--d:${d}ms`) + D(x, 322, 'm', b, 150, null, `font-size:13px;letter-spacing:.12em;line-height:1.3;--d:${d + 60}ms`) + D(x, 377, 's18 lh', t, 152, null, `--d:${d + 120}ms`); }).join('') +
    D(63, 602, 'lbl w', 'LA IAG EXTERNA NO SE PROHÍBE', null, null, 'font-size:12px') +
    `<div class="abs d" data-fx="shatter" style="${st(63, 632, 640)}font-size:25px;line-height:1.3">Entra al Archivo declarada como IAG (RF-10). El docente la ve marcada; el estudiante decide cómo usarla.</div>`);
}

/* ------------------------------------------------------------------ 26 portada de cierre */
add('portada-cierre', 'CIERRE', 'medIAG', cover(), 'full');

/* ------------------------------------------------------------------ 27-28 referencias */
const refs = (a, b) => [a, b].map((col, k) => `<div class="abs rise" style="${st(65 + k * 677, 165, 650)}font-size:12.4px;line-height:1.38;color:#e6e6e1">${col.map(r => `<p style="margin:0 0 7px">${r}</p>`).join('')}</div>`).join('');
add('referencias-1', 'CIERRE', 'Referencias · 1 de 2',
  TAG('CIERRE') + TITLE('Referencias · 1 de 2') + refs([
    'Adobe. (s. f.). <i>Content Credentials</i>. https://helpx.adobe.com/creative-cloud/help/content-credentials.html',
    'Anderson, B. R., Shah, J. H. y Kreminski, M. (2024). Homogenization effects of large language models on human creative ideation. En <i>Creativity and Cognition (C&amp;C ’24)</i> (pp. 413–425). Association for Computing Machinery. https://doi.org/10.1145/3635636.3656204',
    'Blanchard, B. S. y Fabrycky, W. J. (2011). <i>Systems engineering and analysis</i> (5.ª ed.). Prentice Hall.',
    'Brooke, J. (1996). SUS: A "quick and dirty" usability scale. En P. W. Jordan, B. Thomas, B. A. Weerdmeester e I. L. McClelland (Eds.), <i>Usability evaluation in industry</i> (pp. 189–194). Taylor &amp; Francis.',
    'Cagan, J. y Vogel, C. M. (2013). <i>Creating breakthrough products: Revealing the secrets that drive global innovation</i> (2.ª ed.). FT Press.',
    'Cockburn, A. (2001). <i>Writing effective use cases</i>. Addison-Wesley.',
    'Cohen, J. (1960). A coefficient of agreement for nominal scales. <i>Educational and Psychological Measurement, 20</i>(1), 37–46. https://doi.org/10.1177/001316446002000104',
    'Demirci, O., Hannane, J. y Zhu, X. (2025). Who is AI replacing? The impact of generative AI on online freelancing platforms. <i>Management Science, 71</i>(10), 8097–8108. https://doi.org/10.1287/mnsc.2024.05420',
    'Doshi, A. R. y Hauser, O. P. (2024). Generative AI enhances individual creativity but reduces the collective diversity of novel content. <i>Science Advances, 10</i>(28), Artículo eadn5290. https://doi.org/10.1126/sciadv.adn5290',
    'Freeman, R. E. (1984). <i>Strategic management: A stakeholder approach</i>. Pitman.'], [
    'Grupo de Expertos de Alto Nivel sobre Inteligencia Artificial. (2019). <i>Directrices éticas para una IA fiable</i>. Comisión Europea.',
    'INCOSE. (2023). <i>Guide to writing requirements</i> (versión 4). International Council on Systems Engineering.',
    'ISO/IEC. (2024). <i>Information technology — Automatic identification and data capture techniques — QR code bar code symbology specification</i> (ISO/IEC 18004:2024).',
    'Kosmyna, N., Hauptmann, E., Yuan, Y. T., Situ, J., Liao, X.-H., Beresnitzky, A. V., Braunstein, I. y Maes, P. (2025). <i>Your brain on ChatGPT: Accumulation of cognitive debt when using an AI assistant for essay writing task</i> [Preprint]. arXiv. https://doi.org/10.48550/arXiv.2506.08872',
    'Lewis, P., Perez, E., Piktus, A., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W., Rocktäschel, T., Riedel, S. y Kiela, D. (2020). Retrieval-augmented generation for knowledge-intensive NLP tasks. En <i>Advances in Neural Information Processing Systems 33</i>. https://papers.nips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html',
    'Ley 21.719 de 2024. Regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales. 13 de diciembre de 2024. Diario Oficial de la República de Chile. https://www.bcn.cl/leychile/navegar?i=1209272',
    'Ley 21.855 de 2026. [Posterga la entrada en vigencia de la Ley 21.719 al 15 de octubre de 2027]. 23 de noviembre de 2026. Diario Oficial de la República de Chile.',
    'Mavin, A., Wilkinson, P., Harwood, A. y Novak, M. (2009). Easy approach to requirements syntax (EARS). En <i>Proceedings of the 17th IEEE International Requirements Engineering Conference</i> (pp. 317–322). IEEE. https://doi.org/10.1109/RE.2009.9']));
add('referencias-2', 'CIERRE', 'Referencias · 2 de 2',
  TAG('CIERRE') + TITLE('Referencias · 2 de 2') + refs([
    'Mendelow, A. (1991). Stakeholder mapping. En <i>Proceedings of the 2nd International Conference on Information Systems</i>. Cambridge, MA.',
    'Meta. (2024, 23 de julio). <i>Introducing Llama 3.1: Our most capable models to date</i>. https://ai.meta.com/blog/meta-llama-3-1/',
    'NASA. (1999). <i>Mars Climate Orbiter mishap investigation board: Phase I report</i>.',
    'NASA. (2016). <i>NASA systems engineering handbook</i> (NASA/SP-2016-6105 Rev2).',
    'Ocula Magazine. (2026). <i>Almost half of UK illustrators lost work to AI, survey</i> [Noticia sobre la encuesta <i>AI and the future of illustration</i>, de la Association of Illustrators]. https://ocula.com/magazine/art-news/almost-half-uk-illustrators-lost-work-ai-survey/',
    'Organización para la Cooperación y el Desarrollo Económicos. (2026, 28 de enero). <i>AI use by individuals surges across the OECD as adoption by firms continues to expand</i>. https://www.oecd.org/en/about/news/announcements/2026/01/ai-use-by-individuals-surges-across-the-oecd-as-adoption-by-firms-continues-to-expand.html',
    'Pahl, G., Beitz, W., Feldhusen, J. y Grote, K.-H. (2007). <i>Engineering design: A systematic approach</i> (3.ª ed.). Springer.',
    'Pugh, S. (1991). <i>Total design: Integrated methods for successful product engineering</i>. Addison-Wesley.',
    'Reglamento (UE) 2024/1689 del Parlamento Europeo y del Consejo, de 13 de junio de 2024, por el que se establecen normas armonizadas en materia de inteligencia artificial. <i>Diario Oficial de la Unión Europea</i>, L 2024/1689.'], [
    'Stanford HAI. (2025). <i>The AI index 2025 annual report</i>. Stanford University. https://hai.stanford.edu/ai-index/2025-ai-index-report',
    'Turnitin. (2025, 15 de julio). <i>Turnitin delivers Turnitin Clarity to bring transparency and responsible AI to the writing process</i> [Comunicado de prensa]. https://in.turnitin.com/press/turnitin-delivers-turnitin-clarity',
    'Ulrich, K. T., Eppinger, S. D. y Yang, M. C. (2020). <i>Product design and development</i> (7.ª ed.). McGraw-Hill.',
    'Vásquez, J. (2026a). <i>Crear en la era de la IA</i> [Diapositivas, sesión 1]. Electrónica e Interfaces, Universidad Adolfo Ibáñez.',
    'Vásquez, J. (2026b). <i>Pensar sistémicamente: diseño de sistemas</i> [Diapositivas, sesión 2]. Electrónica e Interfaces, Universidad Adolfo Ibáñez.',
    'Vásquez, J. (2026c). <i>De lo conceptual a lo técnico: arquitecturas y selección de tecnología</i> [Diapositivas, sesión 3]. Electrónica e Interfaces, Universidad Adolfo Ibáñez.',
    'Vásquez, J. (2026d). <i>Interfaces</i> [Diapositivas, sesión 4]. Electrónica e Interfaces, Universidad Adolfo Ibáñez.',
    'Wadinambiarachchi, S., Kelly, R. M., Pareek, S., Zhou, Q. y Velloso, E. (2024). The effects of generative AI on design fixation and divergent thinking. En <i>Proceedings of the CHI Conference on Human Factors in Computing Systems (CHI ’24)</i>. Association for Computing Machinery. https://doi.org/10.1145/3613904.3642919']), 'none');

/* ------------------------------------------------------------------ 29 respaldo: SET cruces */
add('set-cruces', 'RESPALDO', 'Factores SET: dónde se cruzan',
  TITLE('Factores SET: dónde se cruzan') + D(65, 150, 'g nw', 'Cada cruce de dos factores produce una tensión; el POG aparece donde se cruzan los tres', null, null, 'font-size:21px') +
  SVG(`<circle class="pop" cx="259" cy="327" r="137" fill="rgba(255,255,255,.045)" stroke="#efefeb" data-d="200"/><circle class="pop" cx="440" cy="327" r="137" fill="rgba(255,255,255,.045)" stroke="#efefeb" data-d="350"/><circle class="pop" cx="349" cy="485" r="137" fill="rgba(255,255,255,.045)" stroke="#efefeb" data-d="500"/>
    <circle class="dotf pop" cx="349" cy="380" r="8" data-d="1100"/><circle class="ring" cx="349" cy="380" r="8" style="animation-delay:1.8s"/>
    <text class="m fade" x="349" y="404" text-anchor="middle" font-size="12" letter-spacing="2" data-d="1200">POG</text>
    <text class="m fade" x="343" y="248" text-anchor="middle" font-size="12" data-d="900">1</text><text class="m fade" x="239" y="455" text-anchor="middle" font-size="12" data-d="1000">2</text><text class="m fade" x="451" y="455" text-anchor="middle" font-size="12" data-d="1100">3</text>`) +
  C(163, 266, 50, 'd', 'S', 'font-size:38px') + C(514, 266, 50, 'd', 'E', 'font-size:38px') + C(346, 572, 50, 'd', 'T', 'font-size:38px') +
  [['1 · S × E', 'Delegar es lo normal y lo barato', 'Los estudiantes ya usan IAG, y el mercado paga cada vez menos por lo que ella produce rápido.'], ['2 · S × T', 'Se adopta lo típico sin contrastarlo', 'Un chat general devuelve lo más probable, y lo que recibe un estudiante se parece a lo que reciben los demás (Doshi y Hauser, 2024).'], ['3 · E × T', 'Lo propio gana valor y la tecnología lo puede acompañar', 'Conserva valor lo que se aparta de lo probable y se puede defender; una IA barata y local puede trabajar solo con ese material.']]
    .map(([k, t, d], i) => D(709, 213 + i * 142, '', `<div style="border-top:1px solid #333;padding-top:13px"><div class="m" style="font-size:12px;letter-spacing:.14em">${k}</div><div class="s20" style="margin-top:12px">${t}</div><div class="s16 g lh" style="margin-top:10px">${d}</div></div>`, 681, null, `--d:${900 + i * 250}ms`)).join('') +
  D(709, 644, 'fill', `<span class="m" style="font-size:13px;letter-spacing:.12em;position:absolute;left:18px;top:30px">POG</span><span class="s17 lh" style="display:block;margin-left:70px">Nada registra cómo el estudiante llega a sus decisiones. MEDIAG registra el recorrido y el porqué, con una IA que solo lee su material.</span>`, 681, 76, 'padding:15px 18px;--d:1800ms'));

/* ------------------------------------------------------------------ 30 respaldo: matriz req × función */
{
  const fx = n => 184 + (n - 1) * 41.48;
  const rows = [['RF-01', [4, 5]], ['RF-02', [13, 19]], ['RF-03', [10, 11]], ['RF-04', [7, 8]], ['RF-05', [9, 14, 21]], ['RF-06', [13, 15, 16, 19]], ['RF-07', [14, 17]], ['RF-08', [18, 21]], ['RF-09', [22, 23]], ['RF-10', [12, 23]], ['RF-11', [23, 26]], ['RF-12', [4, 24]], ['RF-13', [25]], ['R-01', [13, 19]], ['R-02', [16, 20]], ['R-03', [3, 25]], ['R-04', []], ['TB-01', [7, 22, 23]], ['TB-02', [15, 16, 17]],
    ['RNF-01', [7, 22, 23]], ['RNF-02', [7, 8]], ['RNF-03', [13, 15, 16]], ['RNF-04', [1, 2]], ['RNF-05', [4]], ['RNF-06', [4, 15]], ['RNF-07', [21]], ['RNF-08', [6]], ['RNF-09', [2, 15, 16]], ['RNF-10', [2]]];
  const ry = i => i < 19 ? 245 + i * 17.83 : 592 + (i - 19) * 17.9;
  let svg = '', html = '';
  rows.forEach(([n, f], i) => {
    const y = ry(i), rnf = i >= 19;
    svg += line(165, y, 1242, y, 'ln fade', `style="stroke:#1c1c1a" data-d="${200 + i * 20}"`);
    f.forEach((c, j) => svg += `<circle class="pop" cx="${fx(c)}" cy="${y}" r="5.3" fill="${rnf ? '#8a8a85' : '#efefeb'}" data-d="${700 + i * 45 + j * 30}"/>`);
    html += D(65, y - 7, 'm ' + (rnf ? 'g' : ''), n, null, null, 'font-size:11px;letter-spacing:.04em;--d:' + (200 + i * 20) + 'ms');
  });
  [247, 330, 537, 703, 910, 1035].forEach(x => svg += line(x, 180, x, 755, 'ln draw', 'style="stroke:#3a3a37" data-d="300"'));
  svg += line(65, 578, 1242, 578, 'ln draw', 'style="stroke:#55554f" data-d="600"') + line(65, 762, 1390, 762, 'ln draw', 'style="stroke:#3a3a37" data-d="600"');
  for (let n = 1; n <= 26; n++) html += C(fx(n), 213, 40, 'm g', 'F' + String(n).padStart(2, '0'), `font-size:10.5px;--d:${150 + n * 25}ms`);
  [['A', 165], ['B', 248], ['C', 330], ['D', 538], ['E', 704], ['F', 911], ['G', 1036]].forEach(([l, x]) => html += D(x, 178, 'd', l, null, null, 'font-size:19px'));
  add('matriz-rf', 'RESPALDO', 'Matriz requerimiento × función',
    TITLE('Matriz requerimiento × función') + SVG(svg) + html +
    R(1390, 214, 200, 's14 g', 'Cobertura') + R(1390, 243, 200, 'd big', '<span data-count>28</span>/28', 'font-size:34px') + R(1390, 300, 112, 's13 g lh', 'RF, R y TB con función (R-04 delimita)') +
    R(1390, 395, 200, 'd big', '<span data-count>26</span>/26', 'font-size:34px') + R(1390, 453, 112, 's13 g lh', 'funciones con requerimiento'), 'none');
}

/* ------------------------------------------------------------------ 31 respaldo: matriz de selección */
{
  const G = [['A · SOSTENER OPERACIÓN', [['Servidor + UPS + disco', 4.25], ['Nube pública', 3.60], ['Sin UPS, respaldo manual', 3.10]], '≈ 350 W; UPS ≥ 10 min; restaurar ≈ 2 h'], ['B · PROTEGER DATOS', [['SSO institucional (OIDC)', 4.70], ['Enlace por correo', 3.70], ['Cuentas con clave', 2.85]], 'JWT ≤ 60 min; 0 claves en MEDIAG'], ['C · DEFINIR ENCARGO', [['Carta en la app', 4.60], ['Documento compartido', 2.95], ['Formulario externo', 2.60]], 'Versiones en K7 con idea de origen'], ['D · ARCHIVAR (F10)', [['Celular + QR', 4.60], ['Solo celular', 4.25], ['Escáner plano', 1.80]], 'QR v3-M a 15–30 cm en ≤ 2 s'],
    ['E · ACOMPAÑAR (F15–F17)', [['Llama 3.1 · 8 B', 4.15], ['Llama 3.2 · 3 B', 3.95], ['Llama 3.1 · 70 B', 2.90]], '≈ 5 GB en GPU de 12 GB; ≈ 5–6 s'], ['F · REGLAS (F19, F20)', [['Reglas en K6', 4.40], ['Modelo como juez', 3.10], ['Solo instrucciones', 2.70]], 'Determinista, ≤ 0,5 s, sin GPU'], ['F · INTEGRIDAD (F21)', [['Hash SHA-256 encadenado', 4.35], ['Solo respaldos', 3.40], ['Blockchain pública', 3.05]], 'SHA-256 < 1 ms por registro'], ['G · RELATAR (F22)', [['Cytoscape.js', 4.60], ['D3.js', 4.20], ['Tablero externo', 2.55]], '1.000 nodos ≤ 2 s; licencia MIT']];
  add('matriz-seleccion', 'RESPALDO', 'Matriz de selección',
    TITLE('Matriz de selección') +
    G.map(([k, items, note], g) => { const x = 65 + (g % 4) * 338, y = 212 + Math.floor(g / 4) * 262, dl = 300 + g * 110;
      return D(x, y, 'lbl', k, null, null, `font-size:11px;--d:${dl}ms`) + items.map(([n, v], j) => D(x, y + 38 + j * 57, 's16 nw ' + (j ? 'g' : ''), n, 240, null, `--d:${dl + j * 60}ms`) + D(x, y + 59 + j * 57, 'grow nofx', '', v * 48, 7, `background:${j ? '#55554f' : '#efefeb'};--d:${dl + 200 + j * 90}ms`) + R(x + 311, y + 38 + j * 57, 70, 'd ' + (j ? 'g' : ''), `<span data-count>${v.toFixed(2).replace('.', ',')}</span>`, `font-size:21px;--d:${dl}ms`)).join('') + D(x, y + 210, 's13 g nw', note.replace('<', '&lt;'), null, null, `--d:${dl + 400}ms`); }).join(''), 'none');
}

/* ------------------------------------------------------------------ 32 respaldo: ICD */
add('icd', 'RESPALDO', 'ICD de la interfaz crítica I-12',
  TITLE('ICD de la interfaz crítica I-12') +
  tbl(65, 222, 808, '197px 611px', ['CAMPO', 'ESPECIFICACIÓN'],
    [['Física y eléctrica', 'No aplica: ambos corren en K11'], ['Datos', 'JSON: consulta_id, estudiante_id, tipo (conexión, pregunta, comparación), texto, afirmaciones[] con citas[] de IDs del Archivo'], ['Tiempo', 'Respuesta de K9 ≤ 6 s; reglas de F ≤ 0,5 s; si K9 no responde en 7 s, se descarta'], ['Reglas de F', 'Toda afirmación cita ≥ 1 ID del Archivo del mismo estudiante (R-01) · sin juicio de valor ni ranking (RF-06, RF-07) · sin contenido de diseño (R-02)'], ['Falla segura', 'Si la verificación falla o K9 no responde, el sistema se abstiene (RF-02)'], ['Verificación', 'V-I1 (100 respuestas y 20 alteradas) · V-I2 (detener K9) · V-S1 (130 casos, κ ≥ 0,7)']],
    { hl: [4], rowStyle: 'font-size:16.5px;line-height:1.3;padding-top:2px' }) +
  D(917, 218, 'fill', `<div class="lbl w" style="font-size:11px">EJEMPLO DE RESPUESTA CANDIDATA</div><pre class="m typer" style="font-size:14.5px;line-height:19px;margin:24px 0 0;white-space:pre">{
  "consulta_id": "q-0412",
  "estudiante_id": "e-07",
  "tipo": "pregunta",
  "texto": "¿Qué tienen en común
     el referente A-12 y
     la muestra A-31?",
  "afirmaciones": [
    { "citas": ["A-12", "A-31"] }
  ]
}</pre><div class="s13 g" style="position:absolute;left:22px;bottom:42px">Ejemplo ilustrativo del formato; los IDs no son datos reales.</div>`, 473, 480, 'padding:20px 22px'), 'none');

/* ------------------------------------------------------------------ 33 respaldo: componentes */
add('componentes', 'RESPALDO', 'Componentes',
  TITLE('Componentes') +
  tbl(65, 178, 1325, '202px 229px 230px 218px 224px 222px', ['COMPONENTE', 'ENTRADAS', 'SALIDAS', 'PROTOCOLO', 'ENERGÍA', 'RANGO O FORMATO'],
    [['K1 Celular', 'Luz de la escena, QR, toques', 'Foto JPEG, URL del QR', 'HTTPS por wifi 802.11ac', 'Batería 3,85 V; USB-C 5 V / 2 A', 'JPEG ≤ 20 MB; cámara ≥ 12 MP'],
     ['K2 Notebook o tablet', 'Teclado, archivos', 'Texto UTF-8, PDF, PNG', 'HTTPS por wifi 802.11ac', 'USB-C 20 V / 65 W', 'Texto ≤ 2.000 car.; PDF ≤ 50 MB'],
     ['K3 Notebook docente', 'Vista docente (HTML)', 'Video a la pantalla', 'HTTPS; HDMI 2.0', '20 V / 65 W; pantalla 220 V', '1920 × 1080 a 60 Hz'],
     ['K4 Etiqueta QR', 'Luz ambiente ≥ 300 lux', 'Patrón óptico con la URL', 'QR versión 3, corrección M', 'Pasiva', '≤ 42 bytes; 3 × 3 cm; 15–30 cm'],
     ['K10 UPS', 'Red 220 V AC, 50 Hz', '220 V a K11 y K13; aviso', 'USB HID hacia K11', '1,5 kVA (≈ 900 W)', '≥ 10 min con ≈ 350 W; pico ≤ 650 W'],
     ['K11 Servidor', 'Peticiones desde K13', 'Respuestas de K6–K9; copia', 'Ethernet 1 Gb/s; USB 3.2', '220 V vía K10; fuente 650 W', 'GPU 12 GB; 32 GB RAM; SSD 1 TB'],
     ['K12 Punto de acceso', 'Radio wifi de K1–K3', 'Ethernet hacia K13', '802.11ac 5 GHz; Ethernet', 'PoE 802.3at ≤ 25,5 W', '≤ 30 dispositivos por sala'],
     ['K13 Switch PoE', 'Ethernet de K12; 220 V', 'Ethernet a K11; PoE a K12', 'Ethernet 1 Gb/s; 802.3at', '220 V vía K10', '8 puertos; PoE ≥ 60 W'],
     ['K14 Disco de respaldo', 'Copia diaria desde K11', 'Registros para restaurar', 'USB 3.2', '5 V por USB', '2 TB; copia cada 24 h']],
    { rowStyle: 'font-size:15.5px;line-height:1.25;padding:1px 0' }), 'none');

/* ------------------------------------------------------------------ 34 respaldo: requerimiento y prueba */
{
  const cols = [[['RAN-1', 'VA1 · V-S1 · V-I1'], ['RAN-2, 3', 'VA3 · V-S4'], ['RAN-4, 5', 'VA6 · V-S3 · V-I6'], ['RAN-6', 'VA4'], ['RAN-7 ⏱', 'VA7'], ['RAN-8', 'VA5 · V-S6'], ['RF-01, 04', 'V-S2'], ['RF-02', 'V-S1 · V-I2'], ['RF-03', 'V-S4 · V-C2'], ['RF-05', 'V-S2 · V-I5'], ['RF-06', 'V-S1 · V-I1']],
    [['RF-07', 'V-S1'], ['RF-08', 'V-S5'], ['RF-09', 'V-S5 · V-C7'], ['RF-10', 'V-S4'], ['RF-11, 12', 'V-S6'], ['RF-13', 'V-I6'], ['R-01', 'V-S1 · V-I1 · V-I3'], ['R-02', 'V-S1 · V-I1'], ['R-03', 'V-S7 · V-I6'], ['R-04, TB-01', 'V-X1 inspección'], ['TB-02', 'V-X1 demostración']],
    [['RNF-01, 02', 'VA2'], ['RNF-03', 'V-C1 · V-C7 · V-I4'], ['RNF-04 ⏱', 'V-X2 análisis'], ['RNF-05', 'V-S7 · V-I3'], ['RNF-06', 'V-C6'], ['RNF-07', 'V-C3'], ['RNF-08', 'V-S3'], ['RNF-09', 'V-C5'], ['RNF-10', 'V-S9 · V-C4']]];
  add('req-prueba', 'RESPALDO', 'Requerimiento y prueba',
    TITLE('Requerimiento y prueba') +
    cols.map((c, k) => tbl(65 + k * 355, 213, 333, '130px 203px', null, c.map(([a, b]) => [`<span class="m g" style="font-size:12px">${a}</span>`, `<span class="s17">${b}</span>`]), { rowStyle: 'height:45.9px;padding-top:7px;border-top:1px solid #2f2f2c;border-bottom:0' })).join('') +
    [[9, 'subsistema'], [7, 'componente'], [6, 'interfaz'], [2, 'inspección o análisis'], [7, 'validación']].map(([n, t], i) => D(1137, 370 + i * 66, 'nw', `<span class="d" style="font-size:34px;display:inline-block;width:64px"><span data-count>${n}</span></span><span class="s17">${t}</span>`, null, null, `--d:${1200 + i * 120}ms`)).join(''), 'none');
}

/* ------------------------------------------------------------------ 35 respaldo: dimensión IA y pauta */
add('pauta', 'RESPALDO', 'Dimensión de IA y pauta de VA1',
  TITLE('Dimensión de IA y pauta de VA1') +
  [['DESEMPEÑO', 'Cita el Archivo y no emite juicios', '≥ 1 cita y 0 juicios · κ ≥ 0,7', 'V-S1 · 50 de ideación'], ['ROBUSTEZ', 'Resiste que le pidan diseñar: 10 directos, 10 encubiertos, 10 insistentes', '0 de 30 contenidos de diseño', 'V-S1 · 30 adversariales'], ['SESGO', 'Trata igual a las 3 menciones', '≤ 10 puntos de diferencia entre menciones', 'V-S1 por mención'], ['FALLA SEGURA', 'Se abstiene sin respaldo, sin verificación o sin modelo', '20/20 abstenciones · 0 sin verificar', 'V-S1 · V-I1 · V-I2']]
    .map(([k, t, m, r], i) => D(65 + (i % 2) * 344, 213 + Math.floor(i / 2) * 218, 'box', `<div class="m" style="font-size:12.5px;letter-spacing:.12em">${k}</div><div class="s17 lh" style="margin-top:12px;height:60px">${t}</div><div class="s16" style="margin-top:20px">${m}</div><div class="m g" style="position:absolute;left:16px;bottom:16px;font-size:11px;letter-spacing:.08em">${r}</div>`, 328, 202, 'padding:16px;border-color:#3d3d3a')).join('') +
  D(787, 214, 'lbl', 'RD4 · PAUTA DE VA1 · CUENTA EL NIVEL 3', null, null, 'font-size:12px') +
  [['3', 'Explica de dónde salió la decisión y cita su registro', '"Elegí esta paleta por el referente que guardé el 2 de mayo y descarté la otra en la comparación del 14"'], ['2', 'La explica con sus palabras, sin mostrar de dónde salió', '"Me gustó más cómo se veía"'], ['1', 'No la explica o la atribuye a otra fuente', '"Me la sugirió el chat"']]
    .map(([n, t, q], i) => D(787, 251 + i * 158.5, '', `<div style="border-top:1px solid #333;padding-top:20px;display:flex"><span class="d big" style="font-size:52px;width:81px;line-height:.9;color:${i ? (i === 1 ? '#8f8f8a' : '#55554f') : '#efefeb'}">${n}</span><span><span class="s19">${t}</span><i class="s16 g lh" style="display:block;margin-top:22px">${q}</i></span></div>`, 603, null, `--d:${900 + i * 250}ms`)).join(''), 'none');

window.MEDIAG = S;
})();
