/* ================================================
   CURSO · Ruta de narrativas visuales (clase 3)
   Piezas de las diez estaciones. Datos en datos.js (window.NARRATIVAS):
   solo recuentos agregados y una selección de casos de ES-Alert.
   ================================================ */

'use strict';

(function () {
  const D = window.NARRATIVAS;
  if (!D) return;
  const svg = (...a) => window.RUTAS.svg(...a);
  const reducir = () => window.RUTAS.reducir();
  const fmt = n => n.toLocaleString('es-ES');
  const caso = n => D.casos.find(c => c.n === n);
  const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sept.', 'oct.', 'nov.', 'dic.'];
  const fechaLarga = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const fechaCorta = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  const minutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };

  // ---- 01 · SCROLLYTELLING: LA TARDE DEL 29-O ----
  window.CURSO = window.CURSO || { graficos: {}, instancias: {} };
  window.CURSO.graficos.dana29 = function (el) {
    const estrecho = el.getBoundingClientRect().width < 560;
    const W = estrecho ? 400 : 720, H = estrecho ? 430 : 470, m = { t: 120, r: 14, b: 40, l: 40 };
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const x = t => m.l + (t - 300) / (1440 - 300) * (W - m.l - m.r);
    const max = Math.max(...D.dana112.map(d => d[1]));
    const y = v => H - m.b - v / max * (H - m.t - m.b);
    const ancho = (W - m.l - m.r) / D.dana112.length;

    const dia = svg('g', { class: 'n-grupo' }, el);
    svg('text', { class: 'n-titulo', x: m.l, y: 18 }, dia).textContent = 'Incidentes del 112 cada 10 minutos · 29-X-2024';
    [0, 20, 40, 60].forEach(v => {
      svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: 'rgba(42,33,23,.08)' }, dia);
      svg('text', { class: 'n-eje-texto', x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, dia).textContent = v;
    });
    const barras = D.dana112.map(([h, n]) => {
      const t = minutos(h);
      return { t, r: svg('rect', { class: 'n-barra', x: x(t) + 0.5, y: y(n), width: Math.max(1, ancho - 1), height: H - m.b - y(n) }, dia) };
    });
    svg('line', { class: 'n-eje', x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, dia);
    (estrecho ? [6, 12, 18] : [6, 9, 12, 15, 18, 21]).forEach(h => { svg('text', { class: 'n-eje-texto', x: x(h * 60), y: H - m.b + 18, 'text-anchor': 'middle' }, dia).textContent = `${h}:00`; });

    const marca = (h, texto, fila, alerta, ancla) => {
      const t = minutos(h), yy = 42 + fila * 17;
      const l = svg('line', { class: 'n-marca' + (alerta ? ' n-marca--alerta' : ''), x1: x(t), x2: x(t), y1: yy + 4, y2: H - m.b }, dia);
      const derecha = ancla ? ancla === 'end' : x(t) > W * 0.62;
      const tx = svg('text', { class: 'n-marca-texto' + (alerta ? ' n-marca-texto--alerta' : ''), x: x(t) + (derecha ? -5 : 5), y: yy, 'text-anchor': derecha ? 'end' : 'start' }, dia);
      tx.textContent = texto;
      return [l, tx];
    };
    const marcas = {
      aemet: marca('07:36', estrecho ? '7:36 · Aviso rojo' : '7:36 · Aviso rojo de la AEMET', 0),
      cecopi: marca('17:00', estrecho ? '17:00 · Cecopi' : '17:00 · Se reúne el Cecopi', 1, false, 'end'),
      a46: marca('20:11', estrecho ? '20:11' : '20:11 · 1.ª alerta', 2, true, 'start'),
      a47: marca('20:57', estrecho ? '20:57' : '20:57 · 2.ª alerta', 3, true, 'start'),
      a48: marca('21:05', estrecho ? '21:05' : '21:05 · Confinamiento', 4, true, 'start'),
    };

    // Último paso: alertas por año
    const anios = svg('g', { class: 'n-grupo', opacity: 0 }, el);
    svg('text', { class: 'n-titulo', x: m.l, y: 18 }, anios).textContent = 'Alertas ES-Alert por año (2026, hasta el 19 de octubre)';
    const maxA = Math.max(...D.resumen.anios.map(a => a[1]));
    const bw = (W - m.l - m.r) / 4;
    D.resumen.anios.forEach(([a, n], i) => {
      const h = n / maxA * (H - m.t - m.b - 30);
      svg('rect', { class: 'n-anio-barra', x: m.l + i * bw + bw * 0.2, y: H - m.b - h, width: bw * 0.6, height: h, opacity: a === 2024 ? 1 : 0.75 }, anios);
      svg('text', { class: 'n-anio-texto', x: m.l + i * bw + bw / 2, y: H - m.b - h - 10, 'text-anchor': 'middle' }, anios).textContent = n;
      svg('text', { class: 'n-eje-texto', x: m.l + i * bw + bw / 2, y: H - m.b + 18, 'text-anchor': 'middle' }, anios).textContent = a;
    });
    svg('line', { class: 'n-eje', x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, anios);

    const foco = (a, b) => barras.forEach(br => br.r.classList.toggle('is-foco', br.t >= a && br.t < b));
    const ver = (...ks) => Object.entries(marcas).forEach(([k, els]) => els.forEach(e => e.classList.toggle('is-visible', ks.includes(k))));
    return {
      paso(n) {
        dia.setAttribute('opacity', n === 5 ? 0 : 1);
        anios.setAttribute('opacity', n === 5 ? 1 : 0);
        if (n === 0) { foco(0, 0); ver(); }
        if (n === 1) { foco(0, minutos('07:40')); ver('aemet'); }
        if (n === 2) { foco(minutos('12:00'), minutos('17:00')); ver('aemet'); }
        if (n === 3) { foco(minutos('18:00'), minutos('20:10')); ver('aemet', 'cecopi'); }
        if (n === 4) { foco(0, minutos('20:10')); ver('aemet', 'cecopi', 'a46', 'a47', 'a48'); }
      },
    };
  };

  // ---- 02 · ILUSTRACIÓN FÁCTICA: EL MÓVIL ----
  window.RUTAS.piezas.movil = el => {
    const movil = el.querySelector('.movil');
    const hora = el.querySelector('[data-movil-hora]');
    const fecha = el.querySelector('[data-movil-fecha]');
    const avisos = el.querySelector('[data-movil-avisos]');
    const notas = el.querySelector('[data-movil-notas]');
    const ESCENAS = { dana: ['46', '47', '48'], incendio: ['361'] };
    let escena = 'dana', relojes = [];
    const pintar = animar => {
      relojes.forEach(clearTimeout); relojes = [];
      avisos.replaceChildren(); notas.replaceChildren();
      const lista = ESCENAS[escena].map(caso).filter(Boolean);
      fecha.textContent = fechaLarga(lista[0].f);
      lista.forEach((c, i) => {
        const a = document.createElement('div');
        a.className = 'aviso';
        a.innerHTML = '<p class="aviso__cabecera"><span>Alerta de emergencia</span><span></span></p><p class="aviso__texto"><strong></strong><span></span></p>';
        a.querySelector('.aviso__cabecera span:last-child').textContent = c.h;
        a.querySelector('strong').textContent = c.l;
        a.querySelector('.aviso__texto span').textContent = c.t;
        avisos.prepend(a);
        const nota = document.createElement('div');
        nota.className = 'movil-nota';
        nota.innerHTML = '<p class="movil-nota__hora"></p><p></p>';
        nota.firstChild.textContent = `${c.h} · alerta n.º ${c.n}`;
        nota.lastChild.textContent = `${c.l}: «${c.t}».`;
        notas.append(nota);
        const mostrar = () => {
          hora.textContent = c.h; a.classList.add('is-visible'); nota.style.opacity = 1;
          movil.classList.remove('is-sonando'); void movil.offsetWidth; movil.classList.add('is-sonando');
        };
        if (animar && !reducir()) { nota.style.opacity = 0.25; relojes.push(setTimeout(mostrar, 500 + i * 1800)); }
        else mostrar();
      });
    };
    return {
      estado(v) { escena = v; pintar(el.classList.contains('is-visible')); },
      entrar() { pintar(true); },
    };
  };

  // ---- 03 · ESQUEMA: DIFUSIÓN CELULAR ----
  window.RUTAS.piezas.esquema = el => { // el contiene dos versiones del esquema: horizontal y vertical
    const pasos = [...el.querySelectorAll('.ea-paso')];
    const ondas = [...el.querySelectorAll('.ea-onda')];
    const moviles = [...el.querySelectorAll('.ea-movil')];
    let relojes = [];
    const todo = () => { pasos.forEach(p => p.classList.add('is-visible')); moviles.forEach(m => m.classList.add('is-alerta')); };
    todo();
    return {
      entrar() {
        if (reducir()) { todo(); return; }
        relojes.forEach(clearTimeout); relojes = [];
        pasos.forEach(p => p.classList.remove('is-visible'));
        moviles.forEach(m => m.classList.remove('is-alerta'));
        pasos.forEach((p, i) => relojes.push(setTimeout(() => p.classList.add('is-visible'), 300 + i * 900)));
        relojes.push(setTimeout(() => {
          ondas.forEach((o, i) => o.animate([{ opacity: 0.9, transform: 'scale(.2)' }, { opacity: 0, transform: 'scale(3.2)' }], { duration: 1600, delay: i * 500, iterations: 2 }));
        }, 300 + 2 * 900));
        relojes.push(setTimeout(() => moviles.forEach((mv, i) => setTimeout(() => mv.classList.add('is-alerta'), i * 90)), 300 + 3 * 900));
      },
    };
  };

  // ---- 04 · LOCALIZADOR ----
  window.RUTAS.piezas.localizador = el => {
    const L = D.loc;
    const defs = svg('defs', {}, el);
    const mk = svg('marker', { id: 'lz-punta', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
    svg('path', { d: 'M0 0L10 5L0 10z', fill: '#D7301F' }, mk);
    svg('rect', { x: 0, y: 0, width: L.ancho, height: L.alto, fill: '#DCEBF0' }, el); // mar
    svg('path', { class: 'lz-provincia', d: L.provincia }, el);
    L.puntos.filter(p => p.id !== '46250').forEach(p => svg('path', { class: 'lz-afectado', d: p.d }, el));
    svg('path', { class: 'lz-municipios', d: L.municipios }, el);
    svg('text', { class: 'lz-texto', x: L.albufera[0], y: L.albufera[1], 'text-anchor': 'middle', 'font-style': 'italic', fill: '#1F6E8C' }, el).textContent = "L'Albufera";
    svg('text', { class: 'lz-texto', x: L.ancho - 12, y: L.alto - 14, 'text-anchor': 'end', 'font-style': 'italic', fill: '#1F6E8C' }, el).textContent = 'Mediterráneo';
    const vlc = L.puntos.find(p => p.id === '46250');
    // Flecha hacia el suroeste desde la ciudad: es una dirección, no los límites de una zona
    svg('path', { d: `M${vlc.x - 9} ${vlc.y + 9} L${vlc.x - 95} ${vlc.y + 95}`, stroke: '#D7301F', 'stroke-width': 2.5, fill: 'none', 'stroke-dasharray': '6 4', 'marker-end': 'url(#lz-punta)' }, el);
    const zx = vlc.x - 100, zy = vlc.y + 118;
    const zona = svg('text', { class: 'lz-texto lz-texto--zona', x: zx, y: zy, 'text-anchor': 'middle' }, el);
    zona.innerHTML = `<tspan x="${zx}">«Zonas al suroeste</tspan><tspan x="${zx}" dy="15">de la ciudad de Valencia»</tspan>`;
    const POS = { 'València': [9, -8, 'start'], 'Paiporta': [7, 5, 'start'], 'Picanya': [-7, -6, 'end'], 'Catarroja': [7, 12, 'start'], 'Torrent': [-7, 13, 'end'], 'Chiva': [0, -9, 'middle'], 'Turís': [0, 17, 'middle'] };
    L.puntos.forEach(p => {
      svg('circle', { class: 'lz-punto' + (p.id === '46250' ? ' lz-punto--capital' : ''), cx: p.x, cy: p.y, r: p.id === '46250' ? 5.5 : 3.5 }, el);
      const [dx, dy, anc] = POS[p.nombre] || [6, 4, 'start'];
      const t = svg('text', { class: 'lz-texto', x: p.x + dx, y: p.y + dy, 'text-anchor': anc, 'font-weight': p.id === '46250' ? 700 : 400, 'font-size': p.id === '46250' ? 14 : 12 }, el);
      t.textContent = p.nombre;
    });
    // Mapa de situación
    const g = svg('g', { transform: `translate(${L.ancho - 168} 14)` }, el);
    svg('rect', { class: 'lz-inset-fondo', x: -4, y: -4, width: 158, height: 112, rx: 6 }, g);
    svg('path', { class: 'lz-espana', d: L.espana }, g);
    svg('path', { class: 'lz-espana-prov', d: L.espanaProv }, g);
    svg('text', { class: 'lz-texto', x: 4, y: 100, 'font-size': 10 }, g).textContent = 'Provincia de Valencia';
    return {};
  };

  // ---- 05 · RELIEVE 3D (three.js, carga diferida) ----
  window.RUTAS.piezas.relieve = el => {
    const R = D.relieve;
    const VISTAS = { sierra: { az: 2.75, pol: 1.02, r: 118 }, mar: { az: 0.35, pol: 0.98, r: 122 }, cenital: { az: 1.5708, pol: 0.02, r: 118 } };
    let vista = el.dataset.estado || 'sierra', escena = null, cargando = false;
    const aviso = el.querySelector('.relieve__aviso');
    const capaEtiquetas = el.querySelector('.relieve__etiquetas');

    function cargarThree() {
      return new Promise((ok, mal) => {
        if (window.THREE) return ok();
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
        s.onload = ok; s.onerror = mal; document.head.append(s);
      });
    }

    function montar() {
      const T = window.THREE;
      const ancho = 100, fondo = 100 * (R.ny - 1) / (R.nx - 1), exag = 4, escalaZ = ancho / 54000 * exag; // 100 unidades ≈ 54 km
      const renderer = new T.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      el.prepend(renderer.domElement);
      const scene = new T.Scene();
      scene.background = new T.Color(0x0B1014);
      const camara = new T.PerspectiveCamera(40, 1, 0.5, 1000);
      const geo = new T.PlaneGeometry(ancho, fondo, R.nx - 1, R.ny - 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, R.alt[i] * escalaZ);
      geo.computeVertexNormals();
      const tex = new T.TextureLoader().load('../img/relieve_poyo_sentinel2.jpg', () => pedir());
      tex.anisotropy = 4;
      const malla = new T.Mesh(geo, new T.MeshLambertMaterial({ map: tex }));
      malla.rotation.x = -Math.PI / 2;
      scene.add(malla);
      scene.add(new T.AmbientLight(0xffffff, 0.75));
      const sol = new T.DirectionalLight(0xffffff, 0.55); sol.position.set(-60, 80, -40); scene.add(sol);

      const lugares = R.lugares.map(l => {
        const u = (l.lon - R.caja.W) / (R.caja.E - R.caja.W), v = (R.caja.N - l.lat) / (R.caja.N - R.caja.S);
        const i = Math.round(v * (R.ny - 1)) * R.nx + Math.round(u * (R.nx - 1));
        const p = new T.Vector3(u * ancho - ancho / 2, (R.alt[i] || 0) * escalaZ + 1.2, v * fondo - fondo / 2);
        const e = document.createElement('span'); e.className = 'relieve__etiqueta'; e.textContent = l.nombre; capaEtiquetas.append(e);
        return { p, e };
      });

      const objetivo = new T.Vector3(0, 0, 0);
      let az = VISTAS[vista].az, pol = VISTAS[vista].pol, r = VISTAS[vista].r, destino = null, pendiente = false;
      function colocar() {
        camara.position.set(objetivo.x + r * Math.sin(pol) * Math.cos(az), objetivo.y + r * Math.cos(pol), objetivo.z + r * Math.sin(pol) * Math.sin(az));
        camara.lookAt(objetivo);
      }
      function tamano() {
        const w = el.clientWidth, h = el.clientHeight;
        renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); pedir();
      }
      function dibujar() {
        pendiente = false;
        if (destino) {
          const k = reducir() ? 1 : 0.08;
          az += (destino.az - az) * k; pol += (destino.pol - pol) * k; r += (destino.r - r) * k;
          if (Math.abs(destino.az - az) + Math.abs(destino.pol - pol) + Math.abs(destino.r - r) < 0.002) destino = null; else pedir();
        }
        colocar(); renderer.render(scene, camara);
        const w = el.clientWidth, h = el.clientHeight;
        lugares.forEach(({ p, e }) => {
          const q = p.clone().project(camara);
          const visible = q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05;
          e.style.display = visible ? '' : 'none';
          e.style.left = ((q.x + 1) / 2 * w) + 'px'; e.style.top = ((1 - q.y) / 2 * h) + 'px';
        });
      }
      function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(dibujar); } }

      // Arrastrar para girar
      let arrastre = null;
      el.addEventListener('pointerdown', ev => { arrastre = { x: ev.clientX, y: ev.clientY, az, pol }; destino = null; el.setPointerCapture(ev.pointerId); });
      el.addEventListener('pointermove', ev => {
        if (!arrastre) return;
        az = arrastre.az + (ev.clientX - arrastre.x) * 0.008;
        pol = Math.min(1.45, Math.max(0.02, arrastre.pol - (ev.clientY - arrastre.y) * 0.006));
        pedir();
      });
      const soltar = () => { arrastre = null; };
      el.addEventListener('pointerup', soltar); el.addEventListener('pointercancel', soltar);
      new ResizeObserver(tamano).observe(el);
      tamano();
      return { ir(v) { destino = VISTAS[v]; pedir(); } };
    }

    function iniciar() {
      if (escena || cargando) return;
      cargando = true;
      cargarThree().then(() => {
        try { escena = montar(); aviso.remove(); } catch (e) { aviso.textContent = 'Este navegador no puede mostrar el relieve en 3D.'; }
      }).catch(() => { aviso.textContent = 'No se ha podido cargar el visor 3D. Comprobad la conexión.'; });
    }
    return {
      estado(v) { vista = v; escena?.ir(v); },
      entrar: iniciar,
    };
  };

  // ---- 07 · ANIMACIÓN: ALERTAS MES A MES ----
  window.RUTAS.piezas.animacion = el => {
    const s = el.querySelector('svg');
    const etMes = el.querySelector('[data-ra-mes]');
    const etTotal = el.querySelector('[data-ra-total]');
    const estrecho = s.getBoundingClientRect().width < 560;
    const W = estrecho ? 420 : 900, H = estrecho ? 280 : 300, m = { t: 34, r: 10, b: 28, l: 10 };
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const M = D.meses;
    const max = Math.max(...M.map(x => x.i + x.l + x.o));
    const bw = (W - m.l - m.r) / M.length;
    const y = v => v / max * (H - m.t - m.b);
    svg('line', { class: 'ra-base', x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, s);
    const cols = M.map((x, k) => {
      const g = svg('g', { opacity: 0 }, s);
      let base = H - m.b;
      [['o', 'ra-barra-o'], ['l', 'ra-barra-l'], ['i', 'ra-barra-i']].forEach(([key, cls]) => {
        const h = y(x[key]); if (!h) return;
        base -= h; svg('rect', { class: cls, x: m.l + k * bw + 1, y: base, width: bw - 2, height: h }, g);
      });
      if (x.m.endsWith('-01')) svg('text', { class: 'ra-eje', x: m.l + k * bw + bw / 2, y: H - m.b + 16, 'text-anchor': 'middle' }, s).textContent = x.m.slice(0, 4);
      return g;
    });
    const NOTAS = estrecho ? [['2024-10', 'Dana'], ['2025-08', 'Ola de incendios'], ['2026-07', '159 en julio']] : [['2024-10', 'Dana de Valencia'], ['2025-08', 'Ola de incendios'], ['2026-07', '159 alertas en julio']];
    const notas = NOTAS.map(([mes, texto]) => {
      const k = M.findIndex(x => x.m === mes), tot = M[k].i + M[k].l + M[k].o;
      const cx = m.l + k * bw + bw / 2, yy = H - m.b - y(tot);
      const g = svg('g', { opacity: 0 }, s);
      const ty = Math.max(14, yy - 26);
      svg('line', { class: 'ra-nota-linea', x1: cx, x2: cx, y1: ty + 4, y2: yy - 3 }, g);
      svg('text', { class: 'ra-nota', x: cx + (k > M.length - 6 ? -4 : 4), y: ty, 'text-anchor': k > M.length - 6 ? 'end' : 'start' }, g).textContent = texto;
      return { k, g };
    });
    let reloj = null;
    const mostrar = hasta => {
      let acum = 0;
      cols.forEach((g, k) => { g.setAttribute('opacity', k <= hasta ? 1 : 0); if (k <= hasta) acum += M[k].i + M[k].l + M[k].o; });
      notas.forEach(n => n.g.setAttribute('opacity', n.k <= hasta ? 1 : 0));
      const [a, mm] = M[Math.max(0, hasta)].m.split('-');
      etMes.textContent = `${MESES[Number(mm) - 1]} ${a}`;
      etTotal.textContent = fmt(acum);
    };
    mostrar(M.length - 1);
    return {
      entrar() {
        clearInterval(reloj);
        if (reducir()) { mostrar(M.length - 1); return; }
        let k = -1; mostrar(-1); etTotal.textContent = '0';
        reloj = setInterval(() => { k++; mostrar(k); if (k >= M.length - 1) clearInterval(reloj); }, 160);
      },
    };
  };

  // ---- 08 · MAPA DE COMUNIDADES ----
  const estadoMapa = { medida: 'total', riesgo: 'todos', redibujar: null };
  const valor = (c, medida, riesgo) => {
    const n = riesgo === 'todos' ? c.total : c[riesgo];
    return medida === 'tasa' ? n / c.pob * 1e6 : n;
  };
  window.RUTAS.piezas.mapa = el => {
    const s = el.querySelector('svg');
    const info = el.querySelector('[data-mapa-info]');
    const ranking = el.querySelector('[data-mapa-ranking]');
    const escala = el.querySelector('.mapa-ccaa__escala');
    const COLORES = ['#FBE3D1', '#F5B48A', '#E8804F', '#C8461B', '#8C2A0C'];
    COLORES.forEach(c => { const sp = document.createElement('span'); sp.style.background = c; escala.append(sp); });
    svg('path', { class: 'mc-borde-canarias', d: D.mapa.canarias }, s);
    const regiones = D.ccaa.map(c => {
      const p = svg('path', { class: 'mc-region', d: c.d, tabindex: 0 }, s);
      const t = svg('title', {}, p);
      const decir = () => { info.innerHTML = ''; const b = document.createElement('strong'); b.textContent = c.nombre + ': '; info.append(b, document.createTextNode(texto(c))); };
      p.addEventListener('mouseenter', decir); p.addEventListener('focus', decir); p.addEventListener('click', decir);
      return { c, p, t };
    });
    const texto = c => {
      const n = estadoMapa.riesgo === 'todos' ? c.total : c[estadoMapa.riesgo];
      return `${fmt(n)} alertas · ${(n / c.pob * 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} por millón de habitantes`;
    };
    function dibujar() {
      const vals = regiones.map(r => valor(r.c, estadoMapa.medida, estadoMapa.riesgo));
      const max = Math.max(...vals);
      regiones.forEach((r, i) => {
        const v = vals[i];
        r.p.classList.toggle('is-sin', !v);
        r.p.style.fill = v ? COLORES[Math.min(4, Math.floor(Math.sqrt(v / max) * 5))] : '';
        r.p.setAttribute('aria-label', `${r.c.nombre}: ${texto(r.c)}`);
        r.t.textContent = `${r.c.nombre}: ${texto(r.c)}`;
      });
      el.querySelector('[data-escala-max]').textContent = estadoMapa.medida === 'tasa' ? `${max.toLocaleString('es-ES', { maximumFractionDigits: 0 })} por millón` : `${fmt(max)} alertas`;
      ranking.replaceChildren();
      regiones.map((r, i) => ({ r, v: vals[i] })).filter(x => x.v).sort((a, b) => b.v - a.v).forEach((x, i) => {
        const li = document.createElement('li');
        li.innerHTML = '<span></span><span></span><span></span>';
        li.children[0].textContent = i + 1;
        li.children[1].textContent = x.r.c.nombre;
        li.children[2].textContent = estadoMapa.medida === 'tasa' ? x.v.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : fmt(x.v);
        ranking.append(li);
      });
    }
    estadoMapa.redibujar = dibujar;
    return { estado(v) { estadoMapa.medida = v; dibujar(); } };
  };
  window.RUTAS.piezas.mapariesgo = () => ({ estado(v) { estadoMapa.riesgo = v; estadoMapa.redibujar?.(); } });

  // ---- 09 · INTERACTIVIDAD: FICHA POR COMUNIDAD ----
  window.RUTAS.piezas.buscador = el => {
    const sel = el.querySelector('select');
    const ccaa = [...D.ccaa].filter(c => c.pob).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    ccaa.forEach(c => { const o = document.createElement('option'); o.value = c.nombre; o.textContent = c.nombre; sel.append(o); });
    sel.value = 'Comunitat Valenciana';
    const maxAnio = Math.max(...D.ccaa.flatMap(c => Object.values(c.anios)));
    function pintar() {
      const c = D.ccaa.find(x => x.nombre === sel.value);
      el.querySelector('[data-b-total]').textContent = fmt(c.total);
      el.querySelector('[data-b-sub]').textContent = c.total
        ? `alertas desde 2023 · ${(c.total / c.pob * 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} por millón de habitantes`
        : 'alertas: no ha sonado ninguna desde 2023';
      const anios = el.querySelector('[data-b-anios]'); anios.replaceChildren();
      Object.entries(c.anios).forEach(([a, n]) => {
        const d = document.createElement('div'); d.className = 'buscador__anio';
        d.innerHTML = '<b></b><i></i><span></span>';
        d.querySelector('b').textContent = n; d.querySelector('span').textContent = a;
        d.querySelector('i').style.height = (n / maxAnio * 100) + '%';
        anios.append(d);
      });
      const partes = [['incendio forestal', c.i], ['lluvia e inundación', c.l], ['otros riesgos', c.o]].filter(p => p[1]).map(p => `${p[0]}: ${fmt(p[1])}`);
      el.querySelector('[data-b-riesgos]').textContent = partes.length ? 'Por riesgo · ' + partes.join(' · ') : '';
      const lista = el.querySelector('[data-b-casos]'); lista.replaceChildren();
      const casos = D.casos.filter(k => k.c === c.nombre).sort((a, b) => b.f.localeCompare(a.f));
      if (!casos.length) { const li = document.createElement('li'); li.textContent = 'Ninguna alerta en el registro.'; lista.append(li); }
      casos.forEach(k => {
        const li = document.createElement('li'); li.className = 'buscador__caso'; li.dataset.r = k.r;
        li.innerHTML = '<p class="buscador__caso-fecha"></p><p class="buscador__caso-texto"></p>';
        li.firstChild.textContent = `${fechaCorta(k.f)} · ${k.h}${k.e ? ' · enviada por el Estado' : ''}`;
        li.lastChild.textContent = `${k.l}: ${k.t}`;
        lista.append(li);
      });
    }
    sel.addEventListener('change', pintar);
    pintar();
    return {};
  };
})();
