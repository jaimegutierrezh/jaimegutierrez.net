/* ================================================
   CURSO · Ruta opcional de cartografía (clase 4)
   Diez piezas con las viviendas turísticas del INE.
   Cada pieza carga su JSON (datos/*.json) al acercarse a la pantalla.
   Requiere rutas.js (RUTAS.piezas, RUTAS.svg, RUTAS.reducir).
   ================================================ */

(function () {
  'use strict';

  window.RUTAS = window.RUTAS || { piezas: {} };
  const P = window.RUTAS.piezas;
  const svg = (t, a, p) => window.RUTAS.svg(t, a, p);
  const reducir = () => window.RUTAS.reducir?.() ?? false;
  const fmt = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
  const fmt1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
  const fmt4 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 });
  const fmt2 = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Rampa secuencial (de poco a mucho) y gris de «sin dato»
  const RAMPA = ['#FBEFD9', '#F6D9AF', '#F0BE86', '#E8A064', '#DC804A', '#C96236', '#AC4629', '#8A2F1F', '#651D15'];
  const rampa = n => Array.from({ length: n }, (_, i) => RAMPA[Math.round(i * (RAMPA.length - 1) / (n - 1))]);
  const GRIS = '#8F897E';

  // ---- CARGA PEREZOSA DE DATOS ----
  const cache = {};
  const cargar = nombre => (cache[nombre] = cache[nombre] || fetch(`datos/${nombre}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }));
  // Ejecuta fn(datos) cuando el elemento está a menos de una pantalla y media
  function alAcercarse(el, nombre, fn) {
    const lanzar = () => cargar(nombre).then(d => { fn(d); el.classList.add('is-cargado'); }).catch(err => {
      console.error(`Cartografía (${nombre}):`, err);
      const aviso = el.querySelector('.carto__cargando'); if (aviso) aviso.textContent = 'No se han podido cargar los datos del mapa.';
    });
    if (!('IntersectionObserver' in window)) return lanzar();
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { obs.disconnect(); lanzar(); } }, { rootMargin: '150% 0px' });
    obs.observe(el);
  }
  const lectura = (el, nombre) => (nombre ? document.querySelector(`[data-lectura="${nombre}"]`) : el.closest('.carto')?.querySelector('[data-lectura]'));

  // Anillos de enteros (lon×100, lat×100) a listas de [lon, lat]
  const anillo = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 100, r[i + 1] / 100]); return o; };
  // Punto en polígono (rayo)
  const dentro = (pt, an) => { let c = false; for (let i = 0, j = an.length - 1; i < an.length; j = i++) { const [xi, yi] = an[i], [xj, yj] = an[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const caja = d => { // caja de un path SVG con coordenadas absolutas
    const n = d.match(/-?\d+(\.\d+)?/g); if (!n) return null; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  };
  // Tooltip dentro del mapa
  function info(el) {
    const caja = el.querySelector('.carto__info');
    return {
      mostrar(html, x, y) { if (!caja) return; caja.innerHTML = html; caja.hidden = false; const r = el.getBoundingClientRect(); caja.style.left = `${Math.min(x, r.width - caja.offsetWidth - 6)}px`; caja.style.top = `${Math.max(4, y - caja.offsetHeight - 12)}px`; },
      ocultar() { if (caja) caja.hidden = true; },
    };
  }

  // ---- PORTADA: RETÍCULA EN EQUAL EARTH ----
  // Fórmulas de la proyección Equal Earth (Šavrič, Patterson y Jenny, 2018)
  const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
  function equalEarth(lon, lat) {
    const l = lon * Math.PI / 180, t = Math.asin(M * Math.sin(lat * Math.PI / 180)), t2 = t * t, t6 = t2 * t2 * t2;
    return [l * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
  }
  function equalEarthInv(x, y) {
    let t = y; for (let i = 0; i < 12; i++) { const t2 = t * t, t6 = t2 * t2 * t2; const f = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - y; const fp = A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2); t -= f / fp; }
    const t2 = t * t, t6 = t2 * t2 * t2;
    const lon = M * x * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)) / Math.cos(t);
    return [lon * 180 / Math.PI, Math.asin(Math.sin(t) / M) * 180 / Math.PI];
  }
  const mercator = (lon, lat) => { const f = Math.max(-85, Math.min(85, lat)) * Math.PI / 180; return [lon * Math.PI / 180, Math.log(Math.tan(Math.PI / 4 + f / 2))]; };
  const mercatorInv = (x, y) => [x * 180 / Math.PI, (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI];

  document.addEventListener('DOMContentLoaded', () => {
    const ret = document.querySelector('.reticula');
    if (!ret) return;
    const k = 120, cx = 560, cy = 230;
    const pt = (lon, lat) => { const [x, y] = equalEarth(lon, lat); return `${(cx + x * k).toFixed(1)},${(cy - y * k).toFixed(1)}`; };
    let d = '';
    for (let lon = -180; lon <= 180; lon += 15) { d += 'M'; for (let lat = -80; lat <= 80; lat += 4) d += (lat > -80 ? 'L' : '') + pt(lon, lat); }
    for (let lat = -75; lat <= 75; lat += 15) { d += 'M'; for (let lon = -180; lon <= 180; lon += 4) d += (lon > -180 ? 'L' : '') + pt(lon, lat); }
    svg('path', { d, class: 'reticula__lineas' }, ret);
    const [mx, my] = pt(-4.885, 36.51).split(',');
    svg('circle', { cx: mx, cy: my, r: 5, class: 'reticula__punto' }, ret);
    svg('circle', { cx: mx, cy: my, r: 5, class: 'reticula__onda' }, ret);
  });

  // ---- 01 · COORDENADAS ----
  // El mapa se dibuja en grados (x = lon·cos 40°, y = −lat) y se mueve con el viewBox
  P.coordenadas = el => {
    const s = el.querySelector('svg'), form = document.querySelector('[data-coords]'), salida = lectura(el);
    const COS = Math.cos(40 * Math.PI / 180);
    const X = lon => lon * COS, Y = lat => -lat;
    const PAISES = { 724: 'España', 834: 'Tanzania', 404: 'Kenia', 504: 'Marruecos', '012': 'Argelia', 620: 'Portugal', 250: 'Francia', 706: 'Somalia', 231: 'Etiopía', 788: 'Túnez', 380: 'Italia' };
    let mundo, punto, vista = [X(-12), Y(46), X(8) - X(-12), 12], animar = 0;
    const ponerVista = v => { vista = v; s.setAttribute('viewBox', v.map(n => n.toFixed(3)).join(' ')); if (punto) actualizarPunto(); };
    function irA(destino) {
      cancelAnimationFrame(animar);
      const ini = vista.slice(), t0 = performance.now(), dur = reducir() ? 0 : 900;
      const paso = t => { const p = dur ? Math.min((t - t0) / dur, 1) : 1, e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2; ponerVista(ini.map((v, i) => v + (destino[i] - v) * e)); if (p < 1) animar = requestAnimationFrame(paso); };
      animar = requestAnimationFrame(paso);
    }
    let ultimo = null;
    const actualizarPunto = () => { if (!ultimo) return; const r = vista[2] / 70; punto.setAttribute('r', r); punto.setAttribute('stroke-width', r / 2.5); halo.setAttribute('r', r * 2.6); };
    let halo;
    function parsear(t) {
      t = t.trim();
      const g = t.match(/^(-?\d+(?:[.,]\d+)?)\s*°\s*(?:(\d+(?:[.,]\d+)?)\s*['′])?\s*(?:(\d+(?:[.,]\d+)?)\s*["″])?\s*([NSEOW])?$/i);
      if (g && t.includes('°')) {
        const n = s => (s ? parseFloat(s.replace(',', '.')) : 0);
        let v = n(g[1]) + n(g[2]) / 60 + n(g[3]) / 3600; if (/[SOW]/i.test(g[4] || '')) v = -v;
        return { v, gms: `${g[1]} + ${g[2] || 0}/60 + ${g[3] || 0}/3600 = ${fmt4.format(Math.abs(v))}${v < 0 ? ' (con signo menos, porque es oeste)' : ''}.` };
      }
      if (/^-?\d+,\d+$/.test(t)) return { v: parseFloat(t.replace(',', '')), coma: true };
      const v = Number(t); return Number.isFinite(v) && t !== '' ? { v } : null;
    }
    function situar() {
      const a = parsear(form.lat.value), b = parsear(form.lon.value);
      if (!a || !b) { salida.textContent = 'Escribid dos números: la latitud y la longitud.'; return; }
      let lat = a.v, lon = b.v;
      if (a.coma || b.coma) {
        salida.innerHTML = `<strong>Fuera del planeta.</strong> Con coma decimal, muchos programas (y Datawrapper con la configuración en inglés) ignoran la coma y leen <strong>${fmt.format(lat)}</strong> y <strong>${fmt.format(lon)}</strong>. La latitud solo va de −90 a 90. Usad punto decimal, o revisad la configuración regional de la hoja de cálculo.`;
        punto.style.display = halo.style.display = 'none'; return;
      }
      if (Math.abs(lat) > 90 || Math.abs(lon) > 180) { salida.innerHTML = '<strong>No existe ese punto.</strong> La latitud va de −90 a 90 y la longitud, de −180 a 180.'; punto.style.display = halo.style.display = 'none'; return; }
      ultimo = [lon, lat];
      punto.style.display = halo.style.display = '';
      [punto, halo].forEach(c => { c.setAttribute('cx', X(lon)); c.setAttribute('cy', Y(lat)); });
      // ¿Dónde ha caído?
      let pais = null;
      for (const p of paises) if (p.r.some(r => dentro([lon, lat], r))) { pais = p.id; break; }
      if (espana.some(r => dentro([lon, lat], r))) pais = '724';
      const marbella = Math.hypot((lon + 4.8851) * COS, lat - 36.5105) * 111;
      // Vista: España y el punto, con margen
      const x0 = Math.min(X(-10.5), X(lon)) - 2, x1 = Math.max(X(5), X(lon)) + 2, y0 = Math.min(Y(44.5), Y(lat)) - 2, y1 = Math.max(Y(35), Y(lat)) + 2;
      let w = x1 - x0, h = y1 - y0; const asp = 640 / 420;
      if (w / h > asp) h = w / asp; else w = h * asp;
      irA([(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h]);
      const donde = pais === '724' ? 'en España' : pais ? `en ${PAISES[+pais] || PAISES[pais] || 'otro país'}` : 'en el mar';
      const extra = a.gms ? ` Conversión de grados, minutos y segundos: ${a.gms}` : '';
      if (marbella < 1) salida.innerHTML = `<strong>Bien:</strong> el ayuntamiento de Marbella. Latitud ${fmt4.format(lat)}, longitud ${fmt4.format(lon)}.${extra}`;
      else salida.innerHTML = `El punto cae <strong>${donde}</strong>, a ${fmt.format(Math.round(marbella / 10) * 10)} km de Marbella.${lat < 0 ? ' La latitud es negativa: está al sur del ecuador.' : ''}${lon > 0 && Math.abs(lat - 36.5) < 1 ? ' La longitud es positiva: está al este de Greenwich.' : ''}${extra}`;
    }
    let paises, espana;
    alAcercarse(el, 'mundo', d => {
      mundo = d;
      paises = d.p110.map(p => ({ id: p.id, r: p.r.map(anillo) })); espana = d.espana.map(anillo);
      const g = svg('g', { class: 'coords__tierra' }, s);
      const path = rs => rs.map(r => 'M' + anillo(r).map(([lon, lat]) => `${X(lon).toFixed(2)},${Y(lat).toFixed(2)}`).join('L') + 'Z').join('');
      d.p110.filter(p => p.id !== '724').forEach(p => svg('path', { d: path(p.r) }, g));
      svg('path', { d: path(d.espana), class: 'coords__espana' }, g);
      // Ecuador y Greenwich
      svg('path', { d: `M${X(-180)},0H${X(180)}M0,${Y(-80)}V${Y(80)}`, class: 'coords__ejes' }, s);
      svg('text', { x: X(14), y: -0.4, class: 'coords__eje-texto' }, s).textContent = 'Ecuador · latitud 0';
      svg('text', { x: 0.3, y: Y(48), class: 'coords__eje-texto' }, s).textContent = 'Greenwich · longitud 0';
      halo = svg('circle', { class: 'coords__halo', r: 0.5 }, s);
      punto = svg('circle', { class: 'coords__punto', r: 0.2 }, s);
      s.querySelectorAll('.coords__eje-texto').forEach(t => t.setAttribute('font-size', '0.5'));
      ponerVista(vista);
      situar();
    });
    form.addEventListener('submit', e => { e.preventDefault(); if (mundo) situar(); });
    document.querySelectorAll('[data-ejemplo]').forEach(b => b.addEventListener('click', () => {
      const [la, lo] = b.dataset.ejemplo.split('|'); form.lat.value = la; form.lon.value = lo; if (mundo) situar();
    }));
    // El texto de los ejes escala con la vista
    const obs = new MutationObserver(() => s.querySelectorAll('.coords__eje-texto').forEach(t => t.setAttribute('font-size', (vista[2] / 45).toFixed(3))));
    obs.observe(s, { attributes: true, attributeFilter: ['viewBox'] });
    return {};
  };

  // ---- 02 · PROYECCIONES: EL TAMAÑO REAL ----
  // La silueta de España se mueve por la esfera (rotación 3D), no por el plano:
  // conserva su superficie real y es la proyección la que la deforma.
  const aVec = ([lon, lat]) => { const l = lon * Math.PI / 180, f = lat * Math.PI / 180; return [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)]; };
  const aGeo = ([x, y, z]) => [Math.atan2(y, x) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI];
  function rotador(desde, hasta) { // rotación que lleva el punto «desde» al punto «hasta»
    const a = aVec(desde), b = aVec(hasta);
    const k = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const s = Math.hypot(...k), c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (s < 1e-9) return v => v;
    const u = k.map(n => n / s);
    return v => { // fórmula de Rodrigues
      const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      return [0, 1, 2].map(i => v[i] * c + x[i] * s + u[i] * d * (1 - c));
    };
  }
  P.proyecciones = el => {
    const s = el.querySelector('svg'), salida = lectura(el, 'proyecciones');
    const W = 800, H = 480;
    let modo = el.dataset.estado || 'mercator', mundo, peninsula, centro = [-3.7, 40.2], sitio = [-3.7, 40.2];
    const conf = {
      mercator: { f: mercator, inv: mercatorInv, k: W / (2 * Math.PI), cy: H / 2 + 60 },
      equalearth: { f: equalEarth, inv: equalEarthInv, k: W / (2 * 2.7064), cy: H / 2 },
    };
    const xy = (lon, lat) => { const c = conf[modo], [x, y] = c.f(lon, lat); return [W / 2 + x * c.k, c.cy - y * c.k]; };
    const inv = (px, py) => { const c = conf[modo]; return c.inv((px - W / 2) / c.k, (c.cy - py) / c.k); };
    const camino = an => {
      let lo = Infinity, hi = -Infinity; an.forEach(([l]) => { if (l < lo) lo = l; if (l > hi) hi = l; });
      const cruza = hi - lo > 180;
      return 'M' + an.map(([lon, lat]) => xy(cruza && lon < 0 ? lon + 360 : lon, lat).map(n => n.toFixed(1)).join(',')).join('L') + 'Z';
    };
    let gMundo, silueta, original, recorte;
    function dibujarMundo() {
      gMundo.replaceChildren();
      // Contorno del mundo: la esfera en Equal Earth, el rectángulo en Mercator. Recorta lo que pase del antimeridiano.
      let borde;
      if (modo === 'equalearth') { borde = 'M'; for (let lat = -90; lat <= 90; lat += 2) borde += (lat > -90 ? 'L' : '') + xy(-180, lat).join(','); for (let lat = 90; lat >= -90; lat -= 2) borde += 'L' + xy(180, lat).join(','); borde += 'Z'; svg('path', { d: borde, class: 'proy__esfera' }, gMundo); }
      else borde = `M${xy(-180, 85).join(',')}H${xy(180, 85)[0]}V${xy(180, -85)[1]}H${xy(-180, 85)[0]}Z`;
      recorte.setAttribute('d', borde);
      mundo.p110.forEach(p => svg('path', { d: p.r.map(r => camino(anillo(r))).join(''), class: p.id === '304' ? 'proy__pais proy__pais--groenlandia' : 'proy__pais' }, gMundo));
      const g = xy(-42, 74); svg('text', { x: g[0], y: g[1], class: 'proy__nombre' }, gMundo).textContent = 'Groenlandia';
      const a = xy(20, 5); svg('text', { x: a[0], y: a[1], class: 'proy__nombre' }, gMundo).textContent = 'África';
      // España en su sitio, como referencia
      const fija = svg('path', { d: original.map(an => camino(an)).join(''), class: 'proy__sitio' }, gMundo);
      fija.setAttribute('aria-hidden', 'true');
    }
    function moverA(destino) {
      centro = [Math.max(-179, Math.min(179, destino[0])), Math.max(-78, Math.min(80, destino[1]))];
      const rot = rotador(sitio, centro);
      const movida = original.map(an => an.map(p => aGeo(rot(aVec(p)))));
      silueta.setAttribute('d', movida.map(an => camino(an)).join(''));
      const f = modo === 'mercator' ? (Math.cos(sitio[1] * Math.PI / 180) / Math.cos(centro[1] * Math.PI / 180)) ** 2 : 1;
      const lat = Math.round(centro[1]);
      salida.innerHTML = modo === 'mercator'
        ? (Math.abs(f - 1) < 0.08
          ? `Latitud ${lat}°: España en su sitio, con el tamaño que le da Mercator a esa latitud. Arrastradla hacia el norte o hacia el ecuador. Groenlandia parece tan grande como África, y es 14 veces más pequeña.`
          : `Latitud ${lat}°. En Mercator, España parece <strong>${f >= 1 ? fmt1.format(f) + ' veces más grande' : fmt1.format(1 / f) + ' veces más pequeña'}</strong> que en su sitio${f > 1.5 ? ', y no ha crecido ni un kilómetro' : ''}. Groenlandia parece tan grande como África, y es 14 veces más pequeña.`)
        : `Latitud ${lat}°. En Equal Earth, España ocupa <strong>la misma superficie</strong> en cualquier sitio. Cambia la forma (se inclina y se estira), pero no el tamaño. Groenlandia vuelve a su tamaño real.`;
    }
    alAcercarse(el, 'mundo', d => {
      mundo = d;
      // Silueta: península y Baleares (sin Canarias, Ceuta ni Melilla)
      original = d.espana.map(anillo).filter(an => an[0][1] > 35.5 && an.length > 6);
      const cp = svg('clipPath', { id: 'proy-recorte' }, svg('defs', {}, s)); recorte = svg('path', {}, cp);
      gMundo = svg('g', { 'clip-path': 'url(#proy-recorte)' }, s);
      silueta = svg('path', { class: 'proy__espana', tabindex: 0, role: 'slider', 'aria-label': 'Silueta de España. Usad las flechas para moverla', 'aria-valuetext': 'En su sitio' }, s);
      dibujarMundo(); moverA(centro);
      // Arrastrar
      let arrastre = null;
      const aSvg = e => { const r = s.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      silueta.addEventListener('pointerdown', e => { e.preventDefault(); silueta.setPointerCapture(e.pointerId); const [px, py] = aSvg(e), c = xy(...centro); arrastre = [c[0] - px, c[1] - py]; el.classList.add('is-arrastrando'); });
      silueta.addEventListener('pointermove', e => { if (!arrastre) return; const [px, py] = aSvg(e); moverA(inv(px + arrastre[0], py + arrastre[1])); });
      const soltar = () => { arrastre = null; el.classList.remove('is-arrastrando'); };
      silueta.addEventListener('pointerup', soltar); silueta.addEventListener('pointercancel', soltar);
      silueta.addEventListener('keydown', e => {
        const d = { ArrowUp: [0, 4], ArrowDown: [0, -4], ArrowLeft: [-6, 0], ArrowRight: [6, 0] }[e.key];
        if (!d) return; e.preventDefault(); moverA([centro[0] + d[0], centro[1] + d[1]]); silueta.setAttribute('aria-valuetext', `Latitud ${Math.round(centro[1])}`);
      });
    });
    document.querySelectorAll('[data-llevar]').forEach(b => b.addEventListener('click', () => {
      if (!mundo) return; const [lat, lon] = b.dataset.llevar.split('|').map(Number);
      const ini = centro.slice(), t0 = performance.now(), dur = reducir() ? 0 : 900;
      const paso = t => { const p = dur ? Math.min((t - t0) / dur, 1) : 1, e = 1 - (1 - p) ** 3; moverA([ini[0] + (lon - ini[0]) * e, ini[1] + (lat - ini[1]) * e]); if (p < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    }));
    return { estado(v) { modo = v; if (mundo) { dibujarMundo(); moverA(centro); } } };
  };

  // ---- 02b · CANARIAS: EN SU SITIO O EN EL RECUADRO ----
  P.canarias = el => {
    const s = el.querySelector('svg');
    let gCan, marco, listo = false;
    const COS = Math.cos(36 * Math.PI / 180);
    // Encaje: de lon −18,5 a 4,6 y de lat 27,4 a 44
    const k = 560 / ((4.6 + 18.5) * COS), X = lon => (lon + 18.5) * COS * k, Y = lat => (44 - lat) * k;
    // Desplazamiento al recuadro: las islas suben junto a la costa de Huelva, como en los mapas de España
    const DX = X(-11.6) - X(-18.3), DY = Y(36.3) - Y(29.5);
    function estado(v) {
      if (!listo) return;
      el.classList.toggle('is-recuadro', v === 'recuadro');
      gCan.style.transform = v === 'recuadro' ? `translate(${DX}px, ${DY}px)` : 'translate(0, 0)';
      const alto = v === 'recuadro' ? Y(34.1) + 10 : Y(27.4) + 8;
      s.setAttribute('viewBox', `0 0 560 ${alto.toFixed(0)}`);
    }
    alAcercarse(el, 'mundo', d => {
      const ans = d.espana.map(anillo);
      const path = list => list.map(an => 'M' + an.map(([lon, lat]) => `${X(lon).toFixed(1)},${Y(lat).toFixed(1)}`).join('L') + 'Z').join('');
      svg('path', { d: path(ans.filter(a => a[0][1] > 34)), class: 'can__tierra' }, s);
      gCan = svg('g', { class: 'can__islas' }, s);
      svg('path', { d: path(ans.filter(a => a[0][1] <= 30)), class: 'can__tierra can__tierra--canarias' }, gCan);
      marco = svg('rect', { x: X(-18.4) - 6, y: Y(29.5) - 8, width: X(-13.3) - X(-18.4) + 14, height: Y(27.6) - Y(29.5) + 16, class: 'can__marco' }, gCan);
      svg('text', { x: X(-13.3) + 14, y: Y(28.6), class: 'can__nombre' }, gCan).textContent = 'Canarias';
      listo = true; estado(el.dataset.estado);
    });
    return { estado };
  };

  // ---- 03 · VECTOR Y RÁSTER ----
  P.vectorraster = el => {
    const s = el.querySelector('svg'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
    const zoom = document.querySelector('[data-zoom]'), celda = document.querySelector('[data-celda]'), salida = lectura(el, 'vectorraster');
    let datos, modo = el.dataset.estado || 'vector', alt;
    const FACT = [1, 2, 4, 8, 16];
    let centro = [320, 300];
    function vista() {
      const z = +zoom.value, w = 640 / z, h = 400 / z;
      const x = Math.max(0, Math.min(640 - w, centro[0] - w / 2)), y = Math.max(0, Math.min(400 - h, centro[1] - h / 2));
      return [x, y, w, h, z];
    }
    function pintar() {
      if (!datos) return;
      const [x, y, w, h, z] = vista();
      s.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
      s.style.setProperty('--z', z);
      el.dataset.modo = modo;
      document.querySelectorAll('[data-solo="raster"]').forEach(n => { n.hidden = modo !== 'raster'; });
      const m = datos.kmPx * 640 / datos.raster.nx * FACT[+celda.value] * 1000;
      if (modo === 'raster') {
        // Ráster: cada celda, un color según la altura; se dibuja a 2× para que se vean bien los bordes
        const f = FACT[+celda.value], nx = Math.ceil(datos.raster.nx / f), ny = Math.ceil(datos.raster.ny / f);
        const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = 640 * dpr; cv.height = 400 * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, 640, 400);
        const cw = 640 / datos.raster.nx * f, ch = 400 / datos.raster.ny * f;
        ctx.save(); ctx.scale(z, z); ctx.translate(-x, -y);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const v = alt[Math.min(j * f, datos.raster.ny - 1) * datos.raster.nx + Math.min(i * f, datos.raster.nx - 1)] * 10;
          ctx.fillStyle = v <= 0 ? '#BFD4DC' : colorAltura(v);
          ctx.fillRect(i * cw, j * ch, cw + 0.4 / z, ch + 0.4 / z);
        }
        if (z >= 2.5 || f >= 4) { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 0.6 / z; for (let i = 0; i <= nx; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, 400); ctx.stroke(); } for (let j = 0; j <= ny; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(640, j * ch); ctx.stroke(); } }
        ctx.restore();
        salida.innerHTML = `Cada celda mide unos <strong>${fmt.format(Math.round(m / 10) * 10)} metros</strong> de lado y guarda un solo número: la altura media. El punto más alto del recorte, ${fmt.format(datos.raster.max)} m, está en la sierra de Tejeda. ${z > 3 ? 'Con este zoom ya se ven los cuadros: el ráster no sabe nada más pequeño que su celda.' : 'Acercaos para ver las celdas.'}`;
      } else {
        salida.innerHTML = `103 polígonos (municipios), una línea (la costa) y 12 puntos (ayuntamientos). Cada uno lleva sus datos: el municipio, su porcentaje de viviendas turísticas. ${z > 3 ? 'Con este zoom las líneas siguen nítidas: el vector se recalcula a cualquier escala.' : 'Acercaos: las líneas no se pixelan.'}`;
      }
    }
    function colorAltura(m) { // de verde bajo a marrón y blanco en las cumbres
      const p = [[0, [196, 214, 160]], [300, [170, 190, 130]], [700, [205, 185, 135]], [1200, [170, 130, 95]], [1700, [140, 110, 90]], [2100, [245, 240, 232]]];
      for (let i = 1; i < p.length; i++) if (m <= p[i][0]) { const t = (m - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return `rgb(${p[i - 1][1].map((c, k) => Math.round(c + (p[i][1][k] - c) * t)).join(',')})`; }
      return 'rgb(245,240,232)';
    }
    alAcercarse(el, 'costa', d => {
      datos = d; alt = Uint8Array.from(atob(d.raster.b64), c => c.charCodeAt(0));
      const mb = d.aytos.find(a => a[0] === 'Marbella'); if (mb) centro = [mb[1], mb[2]];
      const cortes = [0.5, 1, 2, 5, 10], col = rampa(6);
      const clase = v => v == null ? GRIS : col[cortes.filter(c => v >= c).length];
      const gm = svg('g', { class: 'vr__municipios' }, s);
      d.m.forEach(([, path, pct]) => svg('path', { d: path, fill: clase(pct) }, gm));
      svg('path', { d: d.costa, class: 'vr__costa' }, s);
      const gp = svg('g', { class: 'vr__puntos' }, s);
      d.aytos.forEach(([n, x, y]) => { svg('circle', { cx: x, cy: y, r: 3.2 }, gp); const izq = n === 'Mijas'; svg('text', { x: x + (izq ? -5 : 5), y: y - 4, 'text-anchor': izq ? 'end' : 'start' }, gp).textContent = n; });
      pintar();
    });
    zoom.addEventListener('input', pintar); celda.addEventListener('input', pintar);
    return { estado(v) { modo = v; pintar(); } };
  };

  // ---- 04 · GEOJSON EDITABLE ----
  P.geojson = el => {
    const s = el.querySelector('svg'), area = document.getElementById('geojson-texto'), salida = lectura(el, 'geojson');
    const ORIGINAL = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { municipio: 'Madrid', viviendas: 10836 }, geometry: { type: 'Point', coordinates: [-3.7036, 40.4154] } },
        { type: 'Feature', properties: { municipio: 'Málaga', viviendas: 8288 }, geometry: { type: 'Point', coordinates: [-4.415, 36.7203] } },
        { type: 'Feature', properties: { municipio: 'Barcelona', viviendas: 8231 }, geometry: { type: 'Point', coordinates: [2.1768, 41.3826] } },
      ],
    };
    const bonito = o => JSON.stringify(o, null, 2).replace(/\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]/g, '[$1, $2]');
    area.value = bonito(ORIGINAL);
    const COS = Math.cos(40 * Math.PI / 180), k = 400 / (14.5 * COS);
    const X = lon => (lon + 10.2) * COS * k, Y = lat => (44.2 - lat) * k;
    let gPuntos, listo = false;
    function dibujar() {
      if (!listo) return;
      gPuntos.replaceChildren();
      let o;
      try { o = JSON.parse(area.value); } catch (e) {
        const pos = +(e.message.match(/position (\d+)/) || [])[1];
        const linea = Number.isFinite(pos) ? area.value.slice(0, pos).split('\n').length : null;
        salida.innerHTML = `<strong>El archivo está roto</strong>${linea ? ` cerca de la línea ${linea}` : ''}: falta o sobra una coma, unas comillas o un corchete. Un mapa web en blanco suele ser esto.`;
        el.classList.add('is-error'); return;
      }
      el.classList.remove('is-error');
      const fs = (o && o.features) || [];
      let fuera = [], bien = 0;
      fs.forEach(f => {
        const c = f && f.geometry && f.geometry.coordinates;
        if (!Array.isArray(c) || c.length < 2) return;
        const [lon, lat] = c, n = (f.properties && f.properties.municipio) || '¿?', v = +(f.properties && f.properties.viviendas) || 1000;
        if (lon < -10.2 || lon > 4.6 || lat < 35.6 || lat > 44.2) { fuera.push(n); return; }
        bien++;
        svg('circle', { cx: X(lon), cy: Y(lat), r: Math.max(3, Math.sqrt(v) / 6) }, gPuntos);
        const r = Math.max(3, Math.sqrt(v) / 6), izq = X(lon) > 300;
        svg('text', { x: X(lon) + (izq ? -r - 3 : r + 3), y: Y(lat) + 4, 'text-anchor': izq ? 'end' : 'start' }, gPuntos).textContent = n;
      });
      if (!fs.length) salida.textContent = 'El archivo es válido, pero no tiene ningún elemento en «features».';
      else if (fuera.length) salida.innerHTML = `<strong>${fuera.join(', ')}</strong> ${fuera.length > 1 ? 'caen' : 'cae'} fuera del mapa. ¿Habéis puesto la latitud primero? En GeoJSON el orden es <code>[longitud, latitud]</code>.`;
      else salida.innerHTML = `${bien} ${bien === 1 ? 'punto' : 'puntos'} en el mapa. El tamaño del círculo sale de la propiedad <code>viviendas</code>.`;
    }
    alAcercarse(el, 'mundo', d => {
      const path = rs => rs.map(r => 'M' + anillo(r).map(([lon, lat]) => `${X(lon).toFixed(1)},${Y(lat).toFixed(1)}`).join('L') + 'Z').join('');
      d.p110.filter(p => ['620', '250', '504', '012', '020'].includes(p.id)).forEach(p => svg('path', { d: path(p.r), class: 'gj__vecino' }, s));
      svg('path', { d: path(d.espana.filter(r => r[1] > 3500)), class: 'gj__espana' }, s);
      gPuntos = svg('g', { class: 'gj__puntos' }, s);
      listo = true; dibujar();
    });
    area.addEventListener('input', dibujar);
    document.querySelectorAll('[data-geojson]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.geojson === 'restaurar') area.value = bonito(ORIGINAL);
      else { const o = JSON.parse(JSON.stringify(ORIGINAL)); o.features.forEach(f => f.geometry.coordinates.reverse()); area.value = bonito(o); }
      dibujar();
    }));
    return {};
  };

  // ---- 05 · UNIR POR CÓDIGO ----
  P.unir = el => {
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), salida = lectura(el, 'unir'), tip = info(el);
    let datos, formas, modo = el.dataset.estado || 'nombre', estado = [];
    const cortes = [0.5, 1, 2, 5, 10], col = rampa(6);
    const clase = v => col[cortes.filter(c => v >= c).length];
    const MOTIVO = { nombre: 'El nombre no coincide', numero: 'El código ha perdido el cero', texto: 'Territorio compartido: no es municipio y no tiene dato' };
    function unir() {
      // La unión se calcula de verdad, como la haría una hoja de cálculo
      const d = datos.d;
      if (modo === 'texto') estado = formas.map(f => d[f.id] || null);
      else if (modo === 'numero') { const t = {}; Object.keys(d).forEach(c => { t[String(Number(c))] = d[c]; }); estado = formas.map(f => t[f.id] || null); }
      else { const t = {}; Object.values(d).forEach(v => { t[v[0]] = v; }); estado = formas.map(f => t[f.nombre] || null); }
    }
    function pintar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = datos.w * dpr; cv.height = datos.h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, datos.w, datos.h);
      ctx.lineWidth = 0.25; ctx.strokeStyle = 'rgba(14,20,24,.35)';
      formas.forEach((f, i) => { const v = estado[i]; ctx.fillStyle = v ? (v[1] == null ? GRIS : clase(v[1])) : GRIS; ctx.fill(f.p); });
      ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(14,20,24,.7)'; ctx.stroke(datos.pProv);
      ctx.strokeStyle = 'rgba(245,240,232,.55)'; ctx.lineWidth = 1; ctx.stroke(datos.pCan);
      const unidos = estado.filter(Boolean).length, grises = formas.length - unidos;
      el.parentElement.querySelector('[data-unidos]').textContent = fmt.format(unidos);
      el.parentElement.querySelector('[data-grises]').textContent = fmt.format(grises);
      const ej = formas.map((f, i) => [f, estado[i]]).filter(([, v]) => !v);
      const muestra = modo === 'nombre' ? ej.filter(([f]) => datos.d[f.id]).slice(0, 400) : ej;
      if (modo === 'nombre') {
        const ejemplos = muestra.filter(([f]) => /^(El|La|Los|Las) /.test(f.nombre)).slice(0, 2).concat(muestra.filter(([f]) => !/^(El|La|Los|Las) /.test(f.nombre)).slice(0, 2));
        salida.innerHTML = `Por nombre se quedan sin dato ${fmt.format(grises)} polígonos. El INE escribe ${ejemplos.map(([f]) => `«${datos.d[f.id][0]}»`).join(', ')} y el mapa del IGN, ${ejemplos.map(([f]) => `«${f.nombre}»`).join(', ')}. Además hay municipios con el mismo nombre en provincias distintas: el dato puede ir a parar al equivocado.`;
      } else if (modo === 'numero') {
        salida.innerHTML = `Al leer el código como número, <code>08019</code> (Barcelona) pasa a ser <code>8019</code> y ya no coincide con el del mapa. Se pierden <strong>todas las provincias del 01 al 09</strong>: Álava, Albacete, Alicante, Almería, Ávila, Badajoz, Baleares, Barcelona y Burgos.`;
      } else {
        salida.innerHTML = `Por código y como texto cruzan todos los municipios. Los ${fmt.format(grises)} grises que quedan son territorios compartidos entre varios pueblos (montes y pastos comunales, sobre todo en Burgos y Navarra): no son municipios y el INE no les da dato. <strong>Ese gris es correcto.</strong>`;
      }
    }
    alAcercarse(el, 'municipios', d => {
      datos = d;
      formas = d.m.map(([id, nombre, p]) => ({ id, nombre, p: new Path2D(p), c: caja(p) }));
      d.pProv = new Path2D(d.prov); d.pCan = new Path2D(d.canarias);
      const ley = document.querySelector('[data-leyenda="unir"]');
      ['Menos del 0,5 %', '0,5 – 1 %', '1 – 2 %', '2 – 5 %', '5 – 10 %', '10 % o más'].forEach((t, i) => { const li = document.createElement('li'); li.innerHTML = `<span style="background:${col[i]}"></span>${t}`; ley.append(li); });
      const li = document.createElement('li'); li.innerHTML = `<span style="background:${GRIS}"></span>Sin dato (no cruza)`; ley.append(li);
      unir(); pintar();
      // Información al pasar el ratón
      cv.addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * d.w / r.width, y = (e.clientY - r.top) * d.h / r.height;
        const dpr = cv.width / d.w;
        const i = formas.findIndex(f => f.c && x >= f.c[0] && x <= f.c[2] && y >= f.c[1] && y <= f.c[3] && ctx.isPointInPath(f.p, x * dpr, y * dpr));
        if (i < 0) return tip.ocultar();
        const f = formas[i], v = estado[i];
        tip.mostrar(v ? `<strong>${f.nombre}</strong>${v[1] == null ? 'Sin dato' : `${fmt2.format(v[1])} % de viviendas turísticas`}` : `<strong>${f.nombre}</strong>${MOTIVO[modo]}`, e.clientX - r.left, e.clientY - r.top);
      });
      cv.addEventListener('pointerleave', () => tip.ocultar());
    });
    return { estado(v) { modo = v; if (datos) { unir(); pintar(); } } };
  };

  // ---- 06 · SIMPLIFICAR ----
  P.simplificar = el => {
    const s = el.querySelector('svg'), rango = document.querySelector('[data-simp]'), salida = lectura(el, 'simplificar');
    let datos, modo = el.dataset.estado || 'con', g;
    const NOMBRES = ['100 %', '30 %', '10 %', '3 %', '1 %', '0,3 %'];
    function pintar() {
      if (!datos) return;
      const n = datos.niveles[+rango.value], v = n[modo] || n.con;
      g.replaceChildren();
      v.m.forEach(([, nombre, d]) => { if (d) svg('path', { d }, g); });
      document.querySelector('[data-nivel]').textContent = NOMBRES[+rango.value];
      rango.setAttribute('aria-valuetext', NOMBRES[+rango.value]);
      document.querySelector('[data-kb]').textContent = fmt.format(v.kb);
      document.querySelector('[data-puntos]').textContent = fmt.format(v.puntos);
      const perdidos = v.m.filter(m => !m[2]).map(m => m[1]);
      const i = +rango.value;
      let t;
      if (i === 0) t = 'El original: cada entrante de la costa, cada islote. En una pantalla de móvil, la mayoría de estos puntos caen en el mismo píxel.';
      else if (i <= 2) t = `Con el ${NOMBRES[i]} de los puntos, el mapa pesa ${Math.round(datos.niveles[0].con.kb / v.kb)} veces menos y en pantalla apenas cambia.`;
      else if (i === 3) t = 'Al 3 %, la costa se vuelve más lisa, pero las rías se reconocen. Para un mapa web de este tamaño, es suficiente.';
      else t = 'Demasiado: las rías se convierten en picos y las islas pequeñas en triángulos.';
      if (modo === 'sin' && i >= 2) t += ' Sin topología, cada municipio se simplifica por su cuenta y las fronteras dejan de coincidir: mirad los huecos y los solapes entre vecinos.';
      if (perdidos.length) t += ` <strong>${perdidos.join(', ')} ha desaparecido del mapa.</strong>`;
      salida.innerHTML = t;
      el.classList.toggle('is-sin', modo === 'sin');
    }
    alAcercarse(el, 'rias', d => {
      datos = d; g = svg('g', { class: 'simp__municipios' }, s);
      const ge = svg('g', { class: 'simp__etiquetas' }, s);
      d.etiquetas.forEach(([n, x, y]) => { if (['Sanxenxo', 'O Grove', 'Cambados', 'Poio', 'Vilagarcía de Arousa', 'A Illa de Arousa', 'Pontevedra'].includes(n)) svg('text', { x, y }, ge).textContent = n; });
      pintar();
    });
    rango.addEventListener('input', pintar);
    return { estado(v) { modo = v; pintar(); } };
  };

  // ---- 07 · CLASIFICAR ----
  // Cortes naturales de Jenks (algoritmo de Fisher, programación dinámica)
  function jenks(datos, k) {
    const x = datos.slice().sort((a, b) => a - b), n = x.length;
    if (n <= k) return x.slice(1);
    const inferior = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0));
    const varianza = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0));
    for (let j = 1; j <= k; j++) { inferior[1][j] = 1; for (let l = 2; l <= n; l++) varianza[l][j] = Infinity; }
    for (let l = 2; l <= n; l++) {
      let suma = 0, suma2 = 0, w = 0, v = 0;
      for (let m = 1; m <= l; m++) {
        const limite = l - m + 1, val = x[limite - 1];
        w++; suma += val; suma2 += val * val; v = suma2 - (suma * suma) / w;
        const i4 = limite - 1;
        if (i4 !== 0) for (let j = 2; j <= k; j++) if (varianza[l][j] >= v + varianza[i4][j - 1]) { inferior[l][j] = limite; varianza[l][j] = v + varianza[i4][j - 1]; }
      }
      inferior[l][1] = 1; varianza[l][1] = v;
    }
    // Primer valor de cada clase, de la 2 a la k
    const cortes = []; let fin = n;
    for (let j = k; j >= 2; j--) { cortes.unshift(x[inferior[fin][j] - 1]); fin = inferior[fin][j] - 1; }
    return cortes;
  }
  window.CARTOGRAFIA = { jenks }; // para las pruebas
  const REDONDOS = [0.1, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 8, 10];
  function cortesPara(metodo, v, k) {
    const x = v.slice().sort((a, b) => a - b), min = x[0], max = x[x.length - 1];
    if (metodo === 'iguales') return Array.from({ length: k - 1 }, (_, i) => min + (max - min) * (i + 1) / k);
    if (metodo === 'cuantiles') return Array.from({ length: k - 1 }, (_, i) => x[Math.floor(x.length * (i + 1) / k)]);
    if (metodo === 'jenks') return jenks(x, k);
    // Redondos: los cortes «bonitos» más cercanos a los cuantiles, sin repetir
    const q = cortesPara('cuantiles', v, k), out = [];
    q.forEach(c => { const r = REDONDOS.reduce((a, b) => (Math.abs(b - c) < Math.abs(a - c) ? b : a)); if (!out.includes(r) && r > min) out.push(r); });
    return out.sort((a, b) => a - b);
  }
  P.clasificar = el => {
    const s = el.querySelector('svg'), panel = el.parentElement, rango = panel.querySelector('[data-clases]'), peq = panel.querySelector('[data-pequenos]');
    const histo = panel.querySelector('.clasif__histo'), ley = panel.querySelector('[data-leyenda="clasificar"]'), salida = lectura(el, 'clasificar'), tip = info(el);
    let datos, metodo = el.dataset.estado || 'jenks', paths = [];
    function pintar() {
      if (!datos) return;
      const k = +rango.value; panel.querySelector('[data-nclases]').textContent = k;
      const validos = datos.m.filter(m => m[3] != null && !(peq.checked && (m[5] == null || m[5] < 500)));
      const v = validos.map(m => m[3]);
      const c = cortesPara(metodo, v, k), col = rampa(c.length + 1);
      const clase = x => c.filter(b => x >= b).length;
      const cuenta = new Array(c.length + 1).fill(0);
      paths.forEach(({ p, m }) => {
        const fuera = m[3] == null || (peq.checked && (m[5] == null || m[5] < 500));
        if (fuera) { p.setAttribute('fill', GRIS); p.classList.add('is-fuera'); return; }
        p.classList.remove('is-fuera'); const i = clase(m[3]); cuenta[i]++; p.setAttribute('fill', col[i]);
      });
      // Leyenda
      const max = Math.max(...v), min = Math.min(...v);
      const lim = [min, ...c, max];
      ley.replaceChildren(...col.map((cl, i) => { const li = document.createElement('li'); li.innerHTML = `<span style="background:${cl}"></span>${fmt2.format(lim[i])} – ${fmt2.format(lim[i + 1])} %<em>${fmt.format(cuenta[i])}</em>`; return li; }));
      // Histograma con los cortes
      histo.replaceChildren();
      const W = 360, H = 150, mx = 10, my = 18, bins = 46, ancho = (max - min) / bins || 1;
      const hb = new Array(bins).fill(0); v.forEach(x => { hb[Math.min(bins - 1, Math.floor((x - min) / ancho))]++; });
      const hmax = Math.max(...hb), X = x => mx + (x - min) / (max - min || 1) * (W - 2 * mx);
      hb.forEach((n, i) => { const x0 = min + i * ancho; svg('rect', { x: X(x0) + 0.4, y: H - my - (n / hmax) * (H - 2 * my), width: Math.max(0.5, X(x0 + ancho) - X(x0) - 0.8), height: (n / hmax) * (H - 2 * my), fill: col[clase(x0 + ancho / 2)] }, histo); });
      c.forEach(b => svg('line', { x1: X(b), x2: X(b), y1: 4, y2: H - my, class: 'clasif__corte' }, histo));
      svg('text', { x: mx, y: H - 3, class: 'clasif__eje' }, histo).textContent = `${fmt1.format(min)} %`;
      svg('text', { x: W - mx, y: H - 3, class: 'clasif__eje', 'text-anchor': 'end' }, histo).textContent = `${fmt1.format(max)} %`;
      svg('text', { x: W - mx, y: 12, class: 'clasif__eje', 'text-anchor': 'end' }, histo).textContent = `${fmt.format(v.length)} municipios`;
      const ultima = cuenta[cuenta.length - 1], primera = cuenta[0];
      const txt = {
        iguales: `Intervalos iguales: cada tramo mide lo mismo, ${fmt2.format((max - min) / k)} puntos. Como casi todos los municipios tienen poco, <strong>${fmt.format(primera)} de ${fmt.format(v.length)}</strong> caen en el primer color y el mapa parece vacío salvo en la costa.`,
        cuantiles: `Cuantiles: cada color tiene el mismo número de municipios, unos ${fmt.format(Math.round(v.length / k))}. El mapa se llena de color, pero el tramo más oscuro mezcla municipios del ${fmt2.format(c[c.length - 1])} % con Calp, que tiene el ${fmt2.format(max)} %.`,
        jenks: `Cortes naturales: los límites caen donde la distribución da un salto. Se distinguen ${fmt.format(ultima)} municipios en el color más oscuro, casi todos de la costa de Alicante y Castellón. Los cortes no son números redondos, y eso dificulta leer la leyenda.`,
        redondos: `Cortes redondos: los más fáciles de leer en la leyenda. Aquí se eligen cerca de los cuantiles, por eso salen ${c.length + 1} clases${c.length + 1 < k ? `, no ${k}: algunos cortes coincidían al redondear` : ''}.`,
      }[metodo];
      salida.innerHTML = txt + (peq.checked ? ' Sin los municipios pequeños, la escala se mueve: los extremos de pueblos con pocas viviendas dejan de mandar.' : '');
    }
    alAcercarse(el, 'valencia', d => {
      datos = d;
      paths = d.m.map(m => ({ m, p: svg('path', { d: m[2], tabindex: -1 }, s) }));
      svg('path', { d: d.prov, class: 'clasif__prov' }, s);
      s.addEventListener('pointermove', e => {
        const t = e.target.closest('path'); const it = paths.find(x => x.p === t);
        if (!it) return tip.ocultar();
        const r = el.getBoundingClientRect(), m = it.m;
        tip.mostrar(`<strong>${m[1]}</strong>${m[3] == null ? 'Sin dato' : `${fmt2.format(m[3])} % · ${fmt.format(m[4])} viviendas turísticas${m[5] != null && m[5] < 500 ? ' · municipio pequeño' : ''}`}`, e.clientX - r.left, e.clientY - r.top);
      });
      s.addEventListener('pointerleave', () => tip.ocultar());
      pintar();
    });
    rango.addEventListener('input', pintar); peq.addEventListener('change', pintar);
    return { estado(v) { metodo = v; pintar(); } };
  };

  // ---- 08 · EL ÁREA ENGAÑA ----
  P.area = el => {
    const s = el.querySelector('svg'), salida = lectura(el, 'area'), tip = info(el);
    let datos, modo = el.dataset.estado || 'coropletas', provs = [], circulos = [];
    const cortes = [2000, 5000, 10000, 20000], col = rampa(5);
    const clase = v => col[cortes.filter(c => v >= c).length];
    const CORTO = { 29: 'Málaga', '03': 'Alicante', 35: 'Las Palmas', 38: 'Tenerife', '07': 'Baleares', '08': 'Barcelona', 28: 'Madrid', 17: 'Girona', 43: 'Tarragona', 46: 'Valencia', 11: 'Cádiz', 41: 'Sevilla', 30: 'Murcia', 12: 'Castellón', 18: 'Granada', '04': 'Almería', 36: 'Pontevedra', 33: 'Asturias', 39: 'Cantabria' };
    const TXT = {
      coropletas: 'Con números absolutos en coropletas, Teruel (760 viviendas turísticas) ocupa casi el doble de mapa que Madrid (13.431), y Badajoz parece más importante que las Baleares. El ojo mide superficie, no color.',
      simbolos: 'Cada círculo es proporcional al número de viviendas turísticas (su área, no su radio). Málaga, Alicante y las dos provincias canarias destacan; el interior casi desaparece, como en el dato.',
      dorling: 'El cartograma quita el territorio: cada provincia es solo su círculo, apartado lo justo para no tapar a los vecinos. Se pierde la forma de España, pero nada distrae del dato.',
    };
    function estado(v) {
      modo = v; if (!datos) return;
      el.dataset.modo = v;
      provs.forEach(({ p, d }) => p.setAttribute('fill', v === 'coropletas' ? clase(d.v) : 'var(--k-tierra-noche)'));
      circulos.forEach(({ c, t, d }) => {
        const x = v === 'dorling' ? d.dx : d.cx, y = v === 'dorling' ? d.dy : d.cy;
        c.style.transform = `translate(${x}px, ${y}px)`; if (t) t.style.transform = `translate(${x}px, ${y}px)`;
      });
      salida.textContent = TXT[v];
    }
    alAcercarse(el, 'provincias', d => {
      datos = d;
      const gp = svg('g', { class: 'area__provincias' }, s);
      provs = d.p.map(x => ({ d: x, p: svg('path', { d: x.d }, gp) }));
      svg('path', { d: d.canarias, class: 'area__canarias' }, s);
      const gc = svg('g', { class: 'area__circulos' }, s);
      circulos = d.p.slice().sort((a, b) => b.r - a.r).map(x => {
        const c = svg('circle', { r: Math.max(x.r, 1.5), cx: 0, cy: 0 }, gc);
        let t = null;
        if (x.r > 19 && CORTO[x.id]) { t = svg('text', { x: 0, y: 4, class: 'area__sigla' }, gc); t.textContent = CORTO[x.id]; }
        return { c, t, d: x };
      });
      // Leyenda de las coropletas
      const ley = svg('g', { class: 'area__leyenda', transform: 'translate(470,430)' }, s);
      ['< 2.000', '2.000 – 5.000', '5.000 – 10.000', '10.000 – 20.000', '≥ 20.000'].forEach((t, i) => { svg('rect', { x: 0, y: i * 15, width: 12, height: 11, fill: col[i] }, ley); svg('text', { x: 18, y: i * 15 + 10 }, ley).textContent = t; });
      s.addEventListener('pointermove', e => {
        const t = e.target; const it = provs.find(x => x.p === t) || circulos.find(x => x.c === t);
        if (!it) return tip.ocultar();
        const r = el.getBoundingClientRect();
        tip.mostrar(`<strong>${it.d.n}</strong>${fmt.format(it.d.v)} viviendas turísticas`, e.clientX - r.left, e.clientY - r.top);
      });
      s.addEventListener('pointerleave', () => tip.ocultar());
      estado(modo);
      requestAnimationFrame(() => el.classList.add('is-listo'));
    });
    return { estado };
  };

  // ---- 09 · REFERENCIAS ----
  P.referencias = el => {
    const s = el.querySelector('svg'), salida = lectura(el, 'referencias');
    const cajas = [...document.querySelectorAll('[data-capa]')];
    const PRE = {
      nada: [],
      todo: ['mar', 'vecinos', 'limites', 'nombres', 'ciudades', 'escala', 'situacion', 'leyenda'],
      web: ['mar', 'vecinos', 'limites', 'ciudades', 'escala', 'situacion', 'leyenda'],
      movil: ['mar', 'ciudades', 'leyenda'],
    };
    const TXT = {
      nada: 'Sin referencias, es una mancha de colores: ni se sabe dónde está el mar ni qué municipio es cada uno.',
      todo: 'Con todo encendido, los 103 nombres tapan el dato. El ojo no sabe dónde mirar.',
      web: 'Para la web: mar, vecinos en gris, límites finos, cinco ciudades, escala y mapa de situación. Los demás nombres, al pasar el ratón.',
      movil: 'Para el móvil: el mar, tres ciudades en letra grande y la leyenda. Todo lo demás estorba a 360 píxeles de ancho.',
    };
    function aplicar() {
      cajas.forEach(c => s.classList.toggle(`sin-${c.dataset.capa}`, !c.checked));
    }
    document.querySelectorAll('[data-preajuste]').forEach(b => b.addEventListener('click', () => {
      const p = PRE[b.dataset.preajuste];
      cajas.forEach(c => { c.checked = p.includes(c.dataset.capa); });
      s.classList.toggle('es-movil', b.dataset.preajuste === 'movil');
      el.closest('.ref').classList.toggle('es-movil', b.dataset.preajuste === 'movil');
      aplicar(); salida.textContent = TXT[b.dataset.preajuste];
    }));
    cajas.forEach(c => c.addEventListener('change', () => { s.classList.remove('es-movil'); el.closest('.ref').classList.remove('es-movil'); aplicar(); salida.textContent = ''; }));
    alAcercarse(el, 'costa', d => {
      const cortes = [0.5, 1, 2, 5, 10], col = rampa(6);
      const clase = v => v == null ? GRIS : col[cortes.filter(c => v >= c).length];
      svg('rect', { x: 0, y: 0, width: 640, height: 400, class: 'capa-mar' }, s);
      svg('path', { d: d.vecinos, class: 'capa-vecinos' }, s);
      const gm = svg('g', { class: 'capa-datos' }, s);
      d.m.forEach(([, path, pct]) => svg('path', { d: path, fill: clase(pct) }, gm));
      const gl = svg('g', { class: 'capa-limites' }, s);
      d.m.forEach(([, path]) => svg('path', { d: path }, gl));
      svg('path', { d: d.prov, class: 'capa-provincia' }, s);
      const gn = svg('g', { class: 'capa-nombres' }, s);
      d.etiquetas.forEach(([, n, x, y]) => svg('text', { x, y }, gn).textContent = n);
      const gc = svg('g', { class: 'capa-ciudades' }, s);
      const WEB = ['Málaga', 'Marbella', 'Estepona', 'Ronda', 'Antequera', 'Nerja', 'Fuengirola', 'Vélez-Málaga'], MOVIL = ['Málaga', 'Marbella', 'Ronda'];
      d.aytos.filter(([n]) => WEB.includes(n)).forEach(([n, x, y]) => {
        const g = svg('g', { class: MOVIL.includes(n) ? 'ciudad ciudad--movil' : 'ciudad' }, gc);
        svg('circle', { cx: x, cy: y, r: 2.6 }, g);
        const abajo = ['Fuengirola', 'Marbella', 'Estepona'].includes(n);
        svg('text', { x: x + (n === 'Nerja' ? -6 : 5), y: y + (abajo ? 14 : -5), 'text-anchor': n === 'Nerja' ? 'end' : 'start' }, g).textContent = n;
      });
      svg('text', { x: 470, y: 380, class: 'capa-mar-nombre' }, s).textContent = 'Mar Mediterráneo';
      // Escala de 20 km
      const px20 = 20 / d.kmPx, ge = svg('g', { class: 'capa-escala', transform: 'translate(24,376)' }, s);
      svg('path', { d: `M0,-5V0H${px20}V-5M${px20 / 2},0V-3` }, ge); svg('text', { x: 0, y: -9 }, ge).textContent = '0'; svg('text', { x: px20, y: -9, 'text-anchor': 'middle' }, ge).textContent = '20 km';
      // Mapa de situación
      const gs = svg('g', { class: 'capa-situacion', transform: 'translate(512,12)' }, s);
      svg('rect', { x: -4, y: -4, width: 128, height: 104, class: 'sit__fondo' }, gs);
      svg('path', { d: d.situacion.espana, class: 'sit__espana' }, gs); svg('path', { d: d.situacion.malaga, class: 'sit__malaga' }, gs); svg('path', { d: d.situacion.canarias, class: 'sit__canarias' }, gs);
      // Leyenda
      const gley = svg('g', { class: 'capa-leyenda', transform: 'translate(24,18)' }, s);
      svg('rect', { x: -8, y: -12, width: 196, height: 46, class: 'ley__fondo' }, gley);
      svg('text', { x: 0, y: 0, class: 'ley__titulo' }, gley).textContent = '% de viviendas turísticas';
      ['<0,5', '0,5', '1', '2', '5', '10+'].forEach((t, i) => { svg('rect', { x: i * 30, y: 7, width: 29, height: 9, fill: col[i] }, gley); svg('text', { x: i * 30, y: 28 }, gley).textContent = t; });
      aplicar();
    });
    return {};
  };

  // ---- 10 · GEOCODIFICAR CON IA ----
  P.ia = el => {
    const resumen = document.querySelector('[data-ia-resumen]'), prompt = document.querySelector('[data-ia-prompt]');
    alAcercarse(el, 'ia', d => {
      const m = d.m.slice().sort((a, b) => b.km - a.km);
      const km = m.map(x => x.km).sort((a, b) => a - b), mediana = (km[10] + km[11]) / 2;
      const fuera = m.filter(x => !x.dentro);
      resumen.innerHTML = `
        <div class="arranque">
          <div class="arranque__item"><p class="arranque__cifra">${m.length - fuera.length} de ${m.length}</p><p class="arranque__texto">puntos de la IA caen dentro de su municipio</p></div>
          <div class="arranque__item"><p class="arranque__cifra">${fmt1.format(mediana * 1000 >= 1000 ? mediana : mediana)} km</p><p class="arranque__texto">de distancia mediana al ayuntamiento: muy cerca en los municipios conocidos</p></div>
          <div class="arranque__item arranque__item--acento"><p class="arranque__cifra">${fmt1.format(m[0].km)} km</p><p class="arranque__texto">el peor: ${m[0].n}, el municipio más pequeño de la lista (27 viviendas)</p></div>
        </div>
        <p class="ia-resumen__texto">${fmt.format(m.filter(x => x.km < 1).length)} de los ${m.length} puntos quedan a menos de un kilómetro del ayuntamiento: para un mapa de España, la IA acierta. Pero los errores no avisan. ${fuera.map(x => `${x.n} cae fuera de su término${x.km < 0.5 ? ' por muy poco: en el mar, a unos metros de la costa' : `, a ${fmt1.format(x.km)} km del ayuntamiento`}`).join('; ')}. El problema no es solo el error: <strong>sin comprobarlo, no se sabe cuál de los 22 está mal.</strong></p>`;
      prompt.innerHTML = `<p><strong>Modelo:</strong> ${d.modelo}. <strong>Fecha:</strong> 8 de diciembre de 2026. Sin búsqueda en internet ni herramientas, y antes de consultar las coordenadas del IGN.</p><p><strong>Petición:</strong> «${d.prompt}»</p><p><strong>Referencia:</strong> el edificio del ayuntamiento de cada municipio en la Base Topográfica Nacional del IGN. La distancia es en línea recta. «Dentro» quiere decir que el punto cae en el término municipal oficial.</p>`;
      m.forEach(x => {
        const tarjeta = document.createElement('div'); tarjeta.className = 'ia-tarjeta' + (x.dentro ? '' : ' ia-tarjeta--fuera'); tarjeta.setAttribute('role', 'listitem');
        // Encaje local: el término municipal y los dos puntos
        const coords = []; const rec = c => (typeof c[0] === 'number' ? coords.push(c) : c.forEach(rec)); rec(x.g.coordinates);
        coords.push([x.ia[1], x.ia[0]], [x.ign[1], x.ign[0]]);
        const cos = Math.cos(x.ign[0] * Math.PI / 180);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; coords.forEach(([lo, la]) => { x0 = Math.min(x0, lo * cos); x1 = Math.max(x1, lo * cos); y0 = Math.min(y0, la); y1 = Math.max(y1, la); });
        const lado = Math.max(x1 - x0, y1 - y0) * 1.12 || 0.01, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = 120 / lado;
        const P2 = ([lo, la]) => [60 + (lo * cos - cx) * k, 60 - (la - cy) * k];
        const s = svg('svg', { viewBox: '0 0 120 120', class: 'ia-tarjeta__mapa', 'aria-hidden': 'true' });
        const polis = x.g.type === 'Polygon' ? [x.g.coordinates] : x.g.coordinates;
        svg('path', { d: polis.map(p => p.map(r => 'M' + r.map(c => P2(c).map(n => n.toFixed(1)).join(',')).join('L') + 'Z').join('')).join(''), class: 'ia-tarjeta__mun' }, s);
        const a = P2([x.ign[1], x.ign[0]]), b = P2([x.ia[1], x.ia[0]]);
        svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'ia-tarjeta__linea' }, s);
        svg('circle', { cx: a[0], cy: a[1], r: 3.2, class: 'ia-tarjeta__ign' }, s);
        svg('circle', { cx: b[0], cy: b[1], r: 4, class: 'ia-tarjeta__ia' }, s);
        const escala = lado * 111; // km del lado
        tarjeta.innerHTML = `<p class="ia-tarjeta__nombre">${x.n}</p><p class="ia-tarjeta__km">${x.km < 1 ? `${fmt.format(Math.round(x.km * 1000 / 10) * 10)} m` : `${fmt1.format(x.km)} km`}${x.dentro ? '' : ' · <strong>fuera</strong>'}</p><p class="ia-tarjeta__escala">Recuadro de ${escala < 10 ? fmt1.format(escala) : fmt.format(Math.round(escala))} km</p>`;
        tarjeta.prepend(s);
        el.append(tarjeta);
      });
    });
    return {};
  };
})();
