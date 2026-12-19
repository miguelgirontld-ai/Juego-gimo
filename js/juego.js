/* GIMO Cargo · ¡Cargá el avión!  — prototipo (MVP)
   Juego de 3 carriles, sin dependencias externas. */
(function () {
  'use strict';

  // ---------- Utilidades ----------
  var $ = function (id) { return document.getElementById(id); };
  var W = 450, H = 800;
  var ROAD_L = 30, ROAD_R = 420, LANE_W = 130;
  var PLAYER_Y = 585;          // línea donde GIMO "cruza" las compuertas
  var LS_KEY = 'gimoCargoProgreso_v1';

  function laneX(i) { return ROAD_L + LANE_W * i + LANE_W / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- Progreso guardado ----------
  function cargarProgreso() {
    var p = { desbloqueado: 1, estrellas: [0, 0, 0, 0, 0], mejorPct: [0, 0, 0, 0, 0], bonos: 0, silencio: false };
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var g = JSON.parse(raw);
        if (g && typeof g === 'object') {
          p.desbloqueado = clamp(parseInt(g.desbloqueado, 10) || 1, 1, 5);
          if (Array.isArray(g.estrellas)) for (var i = 0; i < 5; i++) p.estrellas[i] = clamp(parseInt(g.estrellas[i], 10) || 0, 0, 3);
          if (Array.isArray(g.mejorPct)) for (var j = 0; j < 5; j++) p.mejorPct[j] = Math.max(0, parseInt(g.mejorPct[j], 10) || 0);
          p.bonos = Math.max(0, parseInt(g.bonos, 10) || 0);
          p.silencio = !!g.silencio;
        }
      }
    } catch (e) { /* sin almacenamiento: se juega igual */ }
    return p;
  }
  function guardarProgreso() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(progreso)); } catch (e) { /* ignorar */ }
  }
  var progreso = cargarProgreso();

  // ---------- Niveles ----------
  // Compuertas buenas: '+1','+5','+10','x2' · Retos: 'lluvia','conos','desvio','-3','/2' · null = vacío
  var NIVELES = [
    { nombre: 'Primer despacho', inicio: 3, meta: 40, vel: 180, espacio: 360,
      filas: [
        ['+1', '+5', null],
        ['lluvia', '+1', '+5'],
        ['+5', 'conos', '+1'],
        [null, '+5', '+10'],
        ['+5', '-3', '+1'],
        ['+1', '+10', 'lluvia'],
        ['+5', null, '+5']
      ],
      pregunta: { texto: '¿Una carga puede transportarse por…?', opciones: [
        { t: 'Un barco', e: '🚢', ok: true }, { t: 'Una silla', e: '🪑' }, { t: 'Una computadora', e: '💻' }],
        explica: 'Los barcos llevan muchísimas cajas y contenedores por el mar, de un país a otro.' } },

    { nombre: 'Rumbo al puerto', inicio: 3, meta: 58, vel: 200, espacio: 350,
      filas: [
        ['+5', 'lluvia', '+1'],
        ['+1', '+5', '+10'],
        ['x2', '-3', '+1'],
        ['lluvia', '+10', '+5'],
        ['+5', 'desvio', '+1'],
        ['conos', '+1', '+10'],
        ['+10', '+5', 'lluvia']
      ],
      pregunta: { texto: '¿Qué vehículo lleva paquetes por la carretera?', opciones: [
        { t: 'Un camión', e: '🚚', ok: true }, { t: 'Una bañera', e: '🛁' }, { t: 'Un columpio', e: '🛝' }],
        explica: 'Los camiones llevan las cajas por las carreteras, por ejemplo desde el puerto o el aeropuerto hasta las tiendas.' } },

    { nombre: 'Camino al aeropuerto', inicio: 4, meta: 80, vel: 220, espacio: 340,
      filas: [
        ['+5', 'conos', '+1'],
        ['+10', '/2', 'lluvia'],
        ['+1', 'desvio', '+5'],
        ['x2', '-3', 'conos'],
        ['lluvia', '+5', '+10'],
        ['desvio', '+10', '/2'],
        ['+10', 'lluvia', '+5'],
        ['conos', '+10', '+5'],
        ['+5', '/2', '+10']
      ],
      pregunta: { texto: '¿Cómo se llama la caja grande de metal donde se guardan muchas cosas para viajar en barco?', opciones: [
        { t: 'Una mochila', e: '🎒' }, { t: 'Un contenedor', e: '📦', ok: true }, { t: 'Una pecera', e: '🐠' }],
        explica: 'El contenedor es una caja grande y fuerte de metal. En un barco de carga viajan cientos de contenedores.' } },

    { nombre: 'Día de lluvia', inicio: 4, meta: 88, vel: 240, espacio: 330,
      filas: [
        ['lluvia', '+5', 'conos'],
        ['+10', '/2', 'desvio'],
        ['conos', '+5', '+10'],
        ['/2', 'lluvia', 'x2'],
        ['+5', 'desvio', '-3'],
        ['lluvia', '+10', '/2'],
        ['desvio', '+5', 'conos'],
        ['+10', 'conos', 'lluvia'],
        ['/2', '+5', '+10'],
        ['+5', 'lluvia', '+10']
      ],
      pregunta: { texto: '¿Dónde revisan las cajas y paquetes que llegan de otro país?', opciones: [
        { t: 'En la playa', e: '🏖️' }, { t: 'En el cine', e: '🎬' }, { t: 'En la aduana', e: '🛃', ok: true }],
        explica: 'En la aduana revisan lo que entra y sale del país, para que todo viaje de forma segura y legal.' } },

    { nombre: 'Gran carga final', inicio: 5, meta: 100, vel: 260, espacio: 320,
      filas: [
        ['+5', 'lluvia', '+1'],
        ['conos', '+10', 'desvio'],
        ['/2', '+5', 'lluvia'],
        ['desvio', 'conos', '+10'],
        ['x2', '/2', '-3'],
        ['lluvia', '+10', 'conos'],
        ['/2', 'desvio', '+10'],
        ['+10', 'lluvia', '/2'],
        ['conos', '+5', 'desvio'],
        ['/2', '+10', 'lluvia'],
        ['+5', 'conos', '/2']
      ],
      pregunta: { texto: '¿Qué transporte vuela por el cielo y lleva paquetes muy rápido a otros países?', opciones: [
        { t: 'Una bicicleta', e: '🚲' }, { t: 'Un avión', e: '✈️', ok: true }, { t: 'Un patinete', e: '🛴' }],
        explica: 'Los aviones de carga llevan paquetes por el aire y llegan muy rápido a otros países.' } }
  ];

  var TIPOS = {
    '+1':  { bueno: true,  txt: '+1',  color: '#2fb457' },
    '+5':  { bueno: true,  txt: '+5',  color: '#2fb457' },
    '+10': { bueno: true,  txt: '+10', color: '#1f9e8a' },
    'x2':  { bueno: true,  txt: '×2',  color: '#2f80ed' },
    '-3':  { bueno: false, txt: '−3',  color: '#e5484d', nombre: 'Cajas perdidas' },
    '/2':  { bueno: false, txt: '÷2',  color: '#8e44ad', nombre: 'Se cayeron cajas' },
    'lluvia': { bueno: false, txt: '−3', color: '#4a6fa5', nombre: '¡Lluvia!' },
    'conos':  { bueno: false, txt: '−3', color: '#e67e22', nombre: '¡Tráfico!' },
    'desvio': { bueno: false, txt: '−4', color: '#d35400', nombre: '¡Desvío!' }
  };

  function aplicar(tipo, cajas) {
    switch (tipo) {
      case '+1': return cajas + 1;
      case '+5': return cajas + 5;
      case '+10': return cajas + 10;
      case 'x2': return cajas * 2;
      case '-3': case 'lluvia': case 'conos': return cajas - 3;
      case 'desvio': return cajas - 4;
      case '/2': return Math.floor(cajas / 2);
    }
    return cajas;
  }

  // ---------- Imágenes ----------
  var img = {};
  function cargarImg(nombre, src) {
    var im = new Image(); im.src = src; img[nombre] = im;
  }
  cargarImg('cajas', 'assets/gimo-cajas.png');
  cargarImg('original', 'assets/gimo-original.png');

  // ---------- Canvas ----------
  var canvas = $('lienzo'), ctx = canvas.getContext('2d');
  var dpr = 1;
  function ajustarCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  window.addEventListener('resize', ajustarCanvas);
  ajustarCanvas();

  // ---------- Audio ----------
  var musica = new Audio('assets/musica-salsa.mp3');
  musica.loop = true; musica.volume = 0.35; musica.preload = 'auto';
  var actx = null;
  function iniciarAudio() {
    if (!progreso.silencio) {
      var p = musica.play(); if (p && p.catch) p.catch(function () {});
    }
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { actx = null; }
  }
  function tono(freq, dur, tipo, vol, retraso) {
    if (!actx || progreso.silencio) return;
    try {
      var t0 = actx.currentTime + (retraso || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = tipo || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) {}
  }
  function sonidoBueno() { tono(660, 0.12, 'triangle'); tono(880, 0.16, 'triangle', 0.18, 0.09); }
  function sonidoReto() { tono(220, 0.25, 'sawtooth', 0.08); }
  function sonidoEstrella(i) { tono(520 + i * 160, 0.25, 'triangle', 0.2, i * 0.25); }
  function actualizarBotonSonido() {
    $('btn-sonido').textContent = progreso.silencio ? '🔇' : '🔊';
    $('btn-sonido').setAttribute('aria-label', progreso.silencio ? 'Activar música' : 'Silenciar música');
  }
  $('btn-sonido').addEventListener('click', function (ev) {
    ev.stopPropagation();
    progreso.silencio = !progreso.silencio;
    guardarProgreso();
    if (progreso.silencio) musica.pause(); else { var p = musica.play(); if (p && p.catch) p.catch(function () {}); }
    actualizarBotonSonido();
  });
  actualizarBotonSonido();

  // ---------- Estado ----------
  var estado = 'inicio';      // inicio | jugando | carga | resultado | pregunta | final
  var nivelIdx = 0;
  var nivel = null;
  var cajas = 0;
  var carril = 1, carrilX = laneX(1);
  var filas = [];
  var scroll = 0;
  var tiempo = 0;
  var cuenta = 0;             // cuenta regresiva
  var efectos = [];           // textos flotantes
  var particulas = [];
  var sacudida = 0;
  var carga = null;
  var ultimoTs = 0;
  var resultadoActual = null;
  var sesion = { estrellas: [0, 0, 0, 0, 0], pct: [0, 0, 0, 0, 0], bonos: 0 };

  function mostrar(id, si) { $(id).classList.toggle('oculto', !si); }

  function irInicio() {
    estado = 'inicio';
    mostrar('pantalla-inicio', true);
    mostrar('pantalla-resultado', false); mostrar('pantalla-pregunta', false); mostrar('pantalla-final', false);
    mostrar('controles', false);
    pintarNivelesInicio();
  }

  function pintarNivelesInicio() {
    var cont = $('niveles-inicio'); cont.innerHTML = '';
    var siguiente = progreso.desbloqueado;
    for (var i = 0; i < 5; i++) {
      var b = document.createElement('button');
      var abierto = i < progreso.desbloqueado;
      b.className = 'nivel-burbuja' + (abierto ? '' : ' bloqueado') + (abierto && i === siguiente - 1 ? ' actual' : '');
      var st = progreso.estrellas[i];
      b.innerHTML = (abierto ? (i + 1) : '🔒') + '<span class="mini">' + (abierto ? '★'.repeat(st) + '☆'.repeat(3 - st) : '') + '</span>';
      b.setAttribute('aria-label', 'Nivel ' + (i + 1) + (abierto ? '' : ' bloqueado'));
      (function (idx, ok) {
        b.addEventListener('click', function (ev) { ev.stopPropagation(); if (ok) { iniciarAudio(); empezarNivel(idx); } });
      })(i, abierto);
      cont.appendChild(b);
    }
    $('btn-jugar').textContent = progreso.desbloqueado > 1 ? '▶ CONTINUAR' : '▶ JUGAR';
  }

  function empezarNivel(i) {
    nivelIdx = i; nivel = NIVELES[i];
    cajas = nivel.inicio;
    carril = 1; carrilX = laneX(1);
    scroll = 0; cuenta = 3.0; efectos = []; particulas = []; sacudida = 0;
    filas = nivel.filas.map(function (f, k) {
      return { celdas: f, y0: -140 - k * nivel.espacio, pasada: false, usado: [false, false, false] };
    });
    estado = 'jugando';
    mostrar('pantalla-inicio', false); mostrar('pantalla-resultado', false);
    mostrar('pantalla-pregunta', false); mostrar('pantalla-final', false);
    mostrar('controles', true);
  }

  function mover(dir) {
    if (estado !== 'jugando') return;
    carril = clamp(carril + dir, 0, 2);
  }
  function irACarril(c) { if (estado === 'jugando') carril = clamp(c, 0, 2); }

  // ---------- Entrada ----------
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { mover(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { mover(1); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === ' ') {
      if (estado === 'inicio') { iniciarAudio(); empezarNivel(progreso.desbloqueado - 1); }
      else if (estado === 'resultado' && !$('btn-res-continuar').classList.contains('oculto')) $('btn-res-continuar').click();
      else if (estado === 'pregunta' && !$('btn-preg-continuar').classList.contains('oculto')) $('btn-preg-continuar').click();
    }
  });
  $('btn-izq').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); mover(-1); });
  $('btn-der').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); mover(1); });

  var toque = null;
  var escenario = $('escenario');
  escenario.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button')) return;
    iniciarAudio();
    toque = { x: e.clientX, y: e.clientY, movido: false };
  });
  escenario.addEventListener('pointermove', function (e) {
    if (!toque || estado !== 'jugando') return;
    var dx = e.clientX - toque.x;
    var umbral = Math.max(24, escenario.clientWidth * 0.07);
    if (Math.abs(dx) > umbral) { mover(dx > 0 ? 1 : -1); toque.x = e.clientX; toque.movido = true; }
  });
  escenario.addEventListener('pointerup', function (e) {
    if (!toque) return;
    if (!toque.movido && estado === 'jugando') {
      // tocar el lado izquierdo o derecho mueve un carril
      var r = canvas.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width * W;
      if (x < carrilX - LANE_W * 0.5) mover(-1);
      else if (x > carrilX + LANE_W * 0.5) mover(1);
    }
    toque = null;
  });
  escenario.addEventListener('pointercancel', function () { toque = null; });

  // ---------- Actualización ----------
  function actualizar(dt) {
    tiempo += dt;
    if (estado === 'jugando') {
      carrilX += (laneX(carril) - carrilX) * Math.min(1, dt * 14);
      if (cuenta > 0) { cuenta -= dt; return; }
      scroll += nivel.vel * dt;
      var todas = true;
      for (var k = 0; k < filas.length; k++) {
        var f = filas[k];
        var y = f.y0 + scroll;
        if (!f.pasada && y >= PLAYER_Y - 40) {
          f.pasada = true;
          var tipo = f.celdas[carril];
          if (tipo) {
            var antes = cajas;
            cajas = Math.max(0, aplicar(tipo, cajas));
            f.usado[carril] = true;
            var dif = cajas - antes;
            var t = TIPOS[tipo];
            efectos.push({ x: carrilX, y: PLAYER_Y - 150, txt: (dif > 0 ? '+' : (dif < 0 ? '−' : '')) + Math.abs(dif) + ' 📦',
              color: dif >= 0 ? '#1f9e3a' : '#d9262c', vida: 1.1, nombre: t.bueno ? '' : t.nombre });
            if (dif >= 0) { sonidoBueno(); chispas(carrilX, PLAYER_Y - 60, '#FDD204'); }
            else { sonidoReto(); sacudida = 0.35; chispas(carrilX, PLAYER_Y - 60, '#e5484d'); }
          }
        }
        if (y < H + 200) todas = false;
      }
      var ultima = filas[filas.length - 1];
      if (ultima.y0 + scroll > PLAYER_Y + 230) iniciarCarga();
    } else if (estado === 'carga') {
      actualizarCarga(dt);
    }
    for (var i = efectos.length - 1; i >= 0; i--) {
      var ef = efectos[i]; ef.vida -= dt; ef.y -= 50 * dt; if (ef.vida <= 0) efectos.splice(i, 1);
    }
    for (var j = particulas.length - 1; j >= 0; j--) {
      var p = particulas[j]; p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
      if (p.vida <= 0) particulas.splice(j, 1);
    }
    if (sacudida > 0) sacudida -= dt;
  }

  function chispas(x, y, color) {
    for (var i = 0; i < 12; i++) {
      var a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 160;
      particulas.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, vida: 0.6, color: color });
    }
  }

  function iniciarCarga() {
    estado = 'carga';
    mostrar('controles', false);
    carga = { t: 0, voladas: 0, total: Math.min(cajas, 14), entregadas: 0 };
  }

  function actualizarCarga(dt) {
    carga.t += dt;
    var inicioVuelo = 2.2;
    if (carga.t > inicioVuelo) {
      var n = Math.min(carga.total, Math.floor((carga.t - inicioVuelo) / 0.16) + 1);
      if (n > carga.voladas && carga.total > 0) { carga.voladas = n; tono(500 + n * 30, 0.08, 'square', 0.06); }
      carga.entregadas = Math.round(cajas * (carga.total ? carga.voladas / carga.total : 1));
    }
    var fin = inicioVuelo + Math.max(carga.total, 1) * 0.16 + 0.8;
    if (carga.t > fin) mostrarResultado();
  }

  function estrellasPor(pct) { return pct >= 100 ? 3 : (pct >= 70 ? 2 : 1); }

  function mostrarResultado() {
    estado = 'resultado';
    var pct = Math.round(cajas / nivel.meta * 100);
    var st = estrellasPor(pct);
    resultadoActual = { pct: pct, estrellas: st, cajas: cajas };
    sesion.estrellas[nivelIdx] = Math.max(sesion.estrellas[nivelIdx], st);
    sesion.pct[nivelIdx] = Math.max(sesion.pct[nivelIdx], pct);
    progreso.estrellas[nivelIdx] = Math.max(progreso.estrellas[nivelIdx], st);
    progreso.mejorPct[nivelIdx] = Math.max(progreso.mejorPct[nivelIdx], pct);
    guardarProgreso();

    $('res-titulo').textContent = '¡Nivel ' + (nivelIdx + 1) + ' completado!';
    $('res-cajas').textContent = cajas;
    $('res-meta').textContent = nivel.meta;
    $('res-porcentaje').textContent = '0%';
    $('res-barra').style.width = '0%';
    var se = $('res-estrellas'); se.innerHTML = '';
    for (var i = 0; i < 3; i++) { var s = document.createElement('span'); s.textContent = '⭐'; s.className = 'vacia'; se.appendChild(s); }
    $('res-mensaje').textContent = 'GIMO está cargando las cajas al avión…';
    mostrar('btn-res-continuar', false);
    mostrar('pantalla-resultado', true);
    $('pantalla-resultado').querySelector('.tarjeta').style.opacity = '0';

    // animación: la tarjeta aparece, el porcentaje sube y caen las estrellas
    setTimeout(function () {
      $('pantalla-resultado').querySelector('.tarjeta').style.opacity = '1';
      var t0 = performance.now(), dur = 1200;
      (function paso(now) {
        if (estado !== 'resultado') return;
        var k = Math.min(1, (now - t0) / dur);
        $('res-porcentaje').textContent = Math.round(pct * k) + '%';
        $('res-barra').style.width = Math.min(100, pct * k) + '%';
        if (k < 1) requestAnimationFrame(paso);
        else {
          var hijos = se.children;
          for (var q = 0; q < st; q++) (function (q) {
            setTimeout(function () { hijos[q].className = 'gana'; sonidoEstrella(q); }, q * 300);
          })(q);
          $('res-mensaje').textContent = pct >= 100 ? '¡Excelente! ¡GIMO llenó el avión! 🎉' :
            (pct >= 70 ? '¡Muy bien! Casi se llena el avión 💪' : '¡Buen trabajo! En la próxima juntamos más cajas 😊');
          setTimeout(function () { mostrar('btn-res-continuar', true); }, st * 300 + 200);
        }
      })(performance.now());
    }, 250);
  }

  $('btn-res-continuar').addEventListener('click', function () { mostrarPregunta(); });

  function mostrarPregunta() {
    estado = 'pregunta';
    mostrar('pantalla-resultado', false);
    mostrar('pantalla-pregunta', true);
    var pr = nivel.pregunta;
    $('preg-texto').textContent = pr.texto;
    var cont = $('preg-opciones'); cont.innerHTML = '';
    mostrar('preg-feedback', false);
    mostrar('btn-preg-continuar', false);
    pr.opciones.forEach(function (op, i) {
      var b = document.createElement('button');
      b.className = 'opcion';
      b.innerHTML = '<span class="num">' + (i + 1) + '</span><span class="emoji">' + op.e + '</span><span>' + op.t + '</span>';
      b.addEventListener('click', function () { responder(i); });
      cont.appendChild(b);
    });
  }

  function responder(i) {
    var pr = nivel.pregunta;
    var botones = $('preg-opciones').children;
    if (botones[0].disabled) return;
    var ok = !!pr.opciones[i].ok;
    for (var k = 0; k < botones.length; k++) {
      botones[k].disabled = true;
      if (pr.opciones[k].ok) botones[k].classList.add('correcta');
      else if (k === i) botones[k].classList.add('incorrecta');
      else botones[k].classList.add('apagada');
    }
    var fb = $('preg-feedback');
    fb.classList.remove('bien', 'mal');
    if (ok) {
      fb.classList.add('bien');
      fb.innerHTML = '🎉 ¡Correcto! ' + pr.explica + '<br><b>Bono: +5 cajas 📦</b>';
      sesion.bonos += 5; progreso.bonos += 5; guardarProgreso();
      tono(660, 0.15, 'triangle'); tono(880, 0.15, 'triangle', 0.18, 0.12); tono(1100, 0.25, 'triangle', 0.18, 0.24);
    } else {
      fb.classList.add('mal');
      var correcta = pr.opciones.filter(function (o) { return o.ok; })[0];
      fb.innerHTML = '😊 ¡Casi! La respuesta correcta es <b>' + correcta.t.toLowerCase() + '</b>. ' + pr.explica;
      tono(330, 0.25, 'sine', 0.12);
    }
    mostrar('preg-feedback', true);
    if (nivelIdx + 1 < 5) progreso.desbloqueado = Math.max(progreso.desbloqueado, nivelIdx + 2);
    guardarProgreso();
    var bc = $('btn-preg-continuar');
    bc.textContent = nivelIdx + 1 < 5 ? 'Siguiente nivel ▶' : 'Ver resumen 🏆';
    mostrar('btn-preg-continuar', true);
  }

  $('btn-preg-continuar').addEventListener('click', function () {
    if (nivelIdx + 1 < 5) empezarNivel(nivelIdx + 1);
    else mostrarFinal();
  });

  function mostrarFinal() {
    estado = 'final';
    mostrar('pantalla-pregunta', false);
    mostrar('pantalla-final', true);
    var total = 0, html = '';
    for (var i = 0; i < 5; i++) {
      total += progreso.estrellas[i];
      html += '<div class="fila"><span class="nom">Nivel ' + (i + 1) + '</span><span>' +
        progreso.mejorPct[i] + '% <span class="st">' + '★'.repeat(progreso.estrellas[i]) + '☆'.repeat(3 - progreso.estrellas[i]) + '</span></span></div>';
    }
    $('final-resumen').innerHTML = html;
    var se = $('final-estrellas');
    se.innerHTML = '<span style="font-size:.6em;color:#fff;letter-spacing:0">' + total + ' / 15</span> ⭐';
    $('final-total').textContent = total >= 13 ? '¡Sos un experto en logística! 🌟' : (total >= 8 ? '¡Muy buen trabajo, piloto! 💪' : '¡Lo lograste! Seguí practicando 😊');
    $('final-bonos').textContent = 'Bonos por respuestas correctas: +' + progreso.bonos + ' cajas 📦';
  }

  $('btn-otra-vez').addEventListener('click', function () {
    sesion = { estrellas: [0, 0, 0, 0, 0], pct: [0, 0, 0, 0, 0], bonos: 0 };
    empezarNivel(0);
  });
  $('btn-final-inicio').addEventListener('click', function () { irInicio(); });
  $('btn-jugar').addEventListener('click', function (ev) {
    ev.stopPropagation(); iniciarAudio(); empezarNivel(progreso.desbloqueado - 1);
  });

  // ---------- Dibujo ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function texto(t, x, y, size, color, borde, peso) {
    ctx.font = (peso || '900') + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (borde) { ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = borde; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); }
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  }

  function dibujarFondo() {
    // césped
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7cc95a'); g.addColorStop(1, '#5aa83f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // detalles del césped
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    var off = (scroll * 0.6) % 80;
    for (var y = -80 + off; y < H; y += 80) { ctx.fillRect(0, y, ROAD_L - 6, 40); ctx.fillRect(ROAD_R + 6, y + 40, W - ROAD_R, 40); }
    // pista
    ctx.fillStyle = '#4a4d55'; ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, H);
    // bordes amarillos
    ctx.fillStyle = '#FDD204'; ctx.fillRect(ROAD_L, 0, 6, H); ctx.fillRect(ROAD_R - 6, 0, 6, H);
    // líneas de carril
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.setLineDash([34, 30]);
    ctx.lineDashOffset = -(scroll % 64);
    for (var i = 1; i < 3; i++) {
      var x = ROAD_L + LANE_W * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function dibujarAvionMeta(y) {
    // avión visto desde arriba, al final de la pista
    ctx.save(); ctx.translate(W / 2, y);
    ctx.fillStyle = '#f4f4f4'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    // alas
    ctx.beginPath(); ctx.moveTo(-150, 30); ctx.lineTo(150, 30); ctx.lineTo(120, 62); ctx.lineTo(-120, 62); ctx.closePath(); ctx.fill(); ctx.stroke();
    // cola
    ctx.beginPath(); ctx.moveTo(-55, -52); ctx.lineTo(55, -52); ctx.lineTo(40, -30); ctx.lineTo(-40, -30); ctx.closePath();
    ctx.fillStyle = '#FDD204'; ctx.fill(); ctx.stroke();
    // fuselaje
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 5, 34, 92, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // franja
    ctx.fillStyle = '#FDD204'; ctx.fillRect(-33, 0, 66, 12);
    // cabina
    ctx.fillStyle = '#3aa0e0'; ctx.beginPath(); ctx.ellipse(0, 72, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function dibujarCaja(x, y, s) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#c68a4a'; ctx.strokeStyle = '#6b4420'; ctx.lineWidth = 2;
    rr(-s / 2, -s / 2, s, s, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FDD204'; ctx.fillRect(-s * 0.1, -s / 2, s * 0.2, s);
    ctx.strokeStyle = '#6b4420'; ctx.strokeRect(-s * 0.1, -s / 2, s * 0.2, s);
    ctx.restore();
  }

  function dibujarCono(x, y, s) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#222'; rr(-s * 0.55, s * 0.35, s * 1.1, s * 0.2, 3); ctx.fill();
    ctx.fillStyle = '#ff7a1a'; ctx.strokeStyle = '#7a3300'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.42, s * 0.38); ctx.lineTo(-s * 0.42, s * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.02); ctx.lineTo(s * 0.2, -s * 0.02); ctx.lineTo(s * 0.27, s * 0.16); ctx.lineTo(-s * 0.27, s * 0.16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function dibujarNube(x, y, s) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#dfe6ee'; ctx.strokeStyle = '#6c7a8a'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-s * 0.35, 0, s * 0.32, 0, Math.PI * 2);
    ctx.arc(0, -s * 0.18, s * 0.42, 0, Math.PI * 2);
    ctx.arc(s * 0.38, 0, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5aa9ff'; ctx.lineWidth = 3;
    for (var i = -1; i <= 1; i++) {
      var dy = ((tiempo * 120) % 14);
      ctx.beginPath(); ctx.moveTo(i * s * 0.3, s * 0.38 + dy); ctx.lineTo(i * s * 0.3 - 4, s * 0.55 + dy); ctx.stroke();
    }
    ctx.restore();
  }

  function dibujarCelda(tipo, cx, y, usada) {
    var t = TIPOS[tipo];
    var w = LANE_W - 14, h = 96;
    var x = cx - w / 2, top = y - h / 2;
    ctx.save();
    if (usada) ctx.globalAlpha = 0.35;
    if (t.bueno) {
      // compuerta
      ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(x + 4, top + 6, w, h, 16); ctx.fill();
      ctx.fillStyle = t.color; rr(x, top, w, h, 16); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; rr(x, top, w, h, 16); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(x + 8, top + 6, w - 16, 14, 7); ctx.fill();
      texto(t.txt, cx, y + 4, t.txt.length > 2 ? 50 : 56, '#ffffff', 'rgba(0,0,0,.35)');
    } else {
      // reto
      ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(x + 4, top + 6, w, h, 16); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.82)'; rr(x, top, w, h, 16); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = t.color; ctx.setLineDash([12, 8]); rr(x, top, w, h, 16); ctx.stroke(); ctx.setLineDash([]);
      if (tipo === 'lluvia') dibujarNube(cx - 26, y - 12, 52);
      else if (tipo === 'conos') { dibujarCono(cx - 38, y - 8, 44); dibujarCono(cx - 14, y - 4, 36); }
      else if (tipo === 'desvio') {
        ctx.save(); ctx.translate(cx - 27, y - 10); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ff9f1c'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.fillRect(-22, -22, 44, 44); ctx.strokeRect(-22, -22, 44, 44);
        ctx.rotate(-Math.PI / 4); texto('➜', 0, 1, 30, '#111'); ctx.restore();
      } else if (tipo === '/2') {
        dibujarCaja(cx - 34, y - 4, 34);
        texto('÷', cx - 8, y - 4, 30, '#111');
      } else {
        dibujarCaja(cx - 28, y - 6, 40);
      }
      if (tipo === 'lluvia' || tipo === 'conos' || tipo === 'desvio' || tipo === '-3' || tipo === '/2') {
        texto(t.txt, cx + 28, y - 6, 40, t.color, '#ffffff');
        texto(t.nombre, cx, y + 33, 15, '#222', null, '700');
      }
    }
    ctx.restore();
  }

  function dibujarGimo(x, yBase, escala, balanceo) {
    var im = img.cajas;
    var h = 190 * (escala || 1), w = h * (im.width / im.height || 0.67);
    ctx.save();
    // sombra
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, yBase + 4, w * 0.42, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x, yBase);
    ctx.rotate(balanceo || 0);
    if (im.complete && im.naturalWidth) ctx.drawImage(im, -w * 0.5, -h, w, h);
    ctx.restore();
    return { w: w, h: h };
  }

  function dibujarPilaCajas(x, y, n) {
    // cajitas que muestran cuántas lleva (hasta 12 visibles)
    var vis = Math.min(n, 12);
    for (var i = 0; i < vis; i++) {
      var col = i % 3, fila = Math.floor(i / 3);
      dibujarCaja(x + col * 24, y - fila * 22, 21);
    }
  }

  function dibujarHUD() {
    // barra superior
    ctx.fillStyle = 'rgba(27,27,27,.9)'; rr(10, 46, W - 20, 92, 20); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#FDD204'; rr(10, 46, W - 20, 92, 20); ctx.stroke();
    // nivel
    texto('NIVEL ' + (nivelIdx + 1), 78, 70, 22, '#FDD204');
    texto(nivel.nombre, 78, 96, 14, '#ffffff', null, '700');
    // contador grande
    texto('CAJAS', W / 2, 64, 18, '#ffffff');
    texto(String(cajas), W / 2, 106, 58, '#FDD204', '#000');
    // meta
    texto('META', W - 78, 70, 18, '#ffffff');
    texto(String(nivel.meta), W - 78, 104, 36, '#ffffff');
    // progreso del nivel
    var ultima = filas[filas.length - 1];
    var total = (PLAYER_Y - 40) - ultima.y0;
    var prog = clamp(scroll / total, 0, 1);
    ctx.fillStyle = 'rgba(27,27,27,.7)'; rr(40, 146, W - 80, 12, 6); ctx.fill();
    ctx.fillStyle = '#FDD204'; if (prog > 0) { rr(40, 146, Math.max(12, (W - 80) * prog), 12, 6); ctx.fill(); }
    texto('✈️', 40 + (W - 80) * prog, 152, 22, '#fff');
  }

  function dibujarCuenta() {
    if (cuenta <= 0) return;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
    var n = Math.ceil(cuenta);
    var frac = cuenta - Math.floor(cuenta);
    var esc = 1 + (1 - frac) * 0.3;
    ctx.save(); ctx.translate(W / 2, H / 2 - 40); ctx.scale(esc, esc);
    texto(n > 0 ? String(n) : '', 0, 0, 150, '#FDD204', '#000');
    ctx.restore();
    texto('¿Listo? ¡A juntar cajas!', W / 2, H / 2 + 80, 30, '#ffffff', '#000');
  }

  function dibujarJuego() {
    dibujarFondo();
    // avión al final
    var ultima = filas[filas.length - 1];
    var yAvion = ultima.y0 + scroll - 330;
    if (yAvion > -200) {
      dibujarAvionMeta(yAvion);
      // línea de llegada
      var yl = ultima.y0 + scroll - 200;
      for (var i = 0; i < 13; i++) for (var j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff';
        ctx.fillRect(ROAD_L + 6 + i * 30, yl + j * 14, 30, 14);
      }
    }
    // filas
    for (var k = 0; k < filas.length; k++) {
      var f = filas[k], y = f.y0 + scroll;
      if (y < -120 || y > H + 120) continue;
      for (var c = 0; c < 3; c++) if (f.celdas[c]) dibujarCelda(f.celdas[c], laneX(c), y, f.pasada);
    }
    // indicador de carril
    ctx.fillStyle = 'rgba(253,210,4,.18)'; rr(laneX(carril) - LANE_W / 2 + 6, PLAYER_Y - 210, LANE_W - 12, 250, 18); ctx.fill();

    var bob = Math.sin(tiempo * 10) * 0.025;
    var dim = dibujarGimo(carrilX, PLAYER_Y + 30, 1, bob);

    // efectos
    for (var e = 0; e < efectos.length; e++) {
      var ef = efectos[e];
      ctx.globalAlpha = clamp(ef.vida, 0, 1);
      if (ef.nombre) texto(ef.nombre, ef.x, ef.y - 36, 24, '#ffffff', '#000');
      texto(ef.txt, ef.x, ef.y, 40, ef.color, '#ffffff');
      ctx.globalAlpha = 1;
    }
    for (var p = 0; p < particulas.length; p++) {
      var q = particulas[p]; ctx.globalAlpha = clamp(q.vida * 1.6, 0, 1);
      ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    dibujarHUD();
    dibujarCuenta();
  }

  function dibujarCarga() {
    // escena: aeropuerto, avión de carga de lado y GIMO cargando cajas por la rampa
    var suelo = 640;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#79c7f2'); g.addColorStop(suelo / H, '#c9ebfc'); g.addColorStop(suelo / H, '#5b5e66'); g.addColorStop(1, '#43464d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    [[60, 80, 1], [340, 120, 0.8], [210, 50, 0.7]].forEach(function (n) {
      ctx.beginPath(); ctx.arc(n[0], n[1], 26 * n[2], 0, Math.PI * 2); ctx.arc(n[0] + 28 * n[2], n[1] - 8, 32 * n[2], 0, Math.PI * 2);
      ctx.arc(n[0] + 60 * n[2], n[1], 24 * n[2], 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 6; ctx.setLineDash([40, 30]);
    ctx.beginPath(); ctx.moveTo(0, 760); ctx.lineTo(W, 760); ctx.stroke(); ctx.setLineDash([]);

    // avión de carga mirando a la derecha
    ctx.save(); ctx.translate(292, 540); ctx.scale(0.92, 0.92);
    ctx.lineWidth = 4; ctx.strokeStyle = '#222';
    // cola
    ctx.fillStyle = '#FDD204';
    ctx.beginPath(); ctx.moveTo(-128, -30); ctx.lineTo(-172, -118); ctx.lineTo(-128, -118); ctx.lineTo(-88, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e6e6e6';
    ctx.beginPath(); ctx.moveTo(-140, -8); ctx.lineTo(-178, -22); ctx.lineTo(-176, -2); ctx.lineTo(-140, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    // fuselaje
    ctx.fillStyle = '#f8f8f8';
    ctx.beginPath(); ctx.moveTo(-150, 0); ctx.quadraticCurveTo(-150, -50, -95, -52); ctx.lineTo(95, -52);
    ctx.quadraticCurveTo(165, -46, 170, 2); ctx.quadraticCurveTo(160, 48, 100, 50); ctx.lineTo(-100, 50);
    ctx.quadraticCurveTo(-150, 46, -150, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#FDD204'; ctx.fillRect(-160, 16, 340, 13); ctx.restore();
    // ventanillas
    ctx.fillStyle = '#3aa0e0';
    for (var v = -20; v <= 60; v += 26) { ctx.beginPath(); ctx.arc(v, -24, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(118, -40); ctx.lineTo(146, -32); ctx.lineTo(146, -12); ctx.lineTo(118, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    // puerta de carga abierta (mira hacia GIMO, a la izquierda)
    ctx.fillStyle = '#3a3a3a'; rr(-118, -34, 58, 66, 6); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3; rr(-118, -34, 58, 66, 6); ctx.stroke();
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-112, 8, 20, 22); ctx.fillRect(-90, 8, 20, 22);  // cajas ya adentro
    ctx.fillStyle = '#FDD204'; ctx.fillRect(-104, 8, 4, 22); ctx.fillRect(-82, 8, 4, 22);
    ctx.lineWidth = 4;
    // ala y motor
    ctx.fillStyle = '#dcdcdc'; ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(48, 8); ctx.lineTo(22, 58); ctx.lineTo(-34, 58); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9a9a9a'; rr(-12, 44, 36, 22, 10); ctx.fill(); ctx.stroke();
    // tren de aterrizaje
    ctx.strokeStyle = '#222'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-95, 48); ctx.lineTo(-95, 92); ctx.moveTo(70, 48); ctx.lineTo(70, 92); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(-95, 96, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(70, 96, 14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    var puertaX = 292 - 90 * 0.92, puertaY = 540;

    // cajas esperando junto a GIMO
    if (carga) {
      var faltan = Math.max(0, Math.min(6, carga.total - carga.voladas));
      for (var j = 0; j < faltan; j++) dibujarCaja(62 + (j % 2) * 0, suelo - 18 - j * 0, 0); // (se dibujan apiladas abajo)
      var pila = Math.min(3, faltan);
      for (var q = 0; q < pila; q++) dibujarCaja(150, suelo - 17 - q * 33, 32);
      if (faltan > 3) for (var q2 = 3; q2 < faltan; q2++) dibujarCaja(184, suelo - 17 - (q2 - 3) * 33, 32);
    }

    // cajas subiendo por la rampa
    if (carga) {
      for (var i = 0; i < carga.voladas; i++) {
        var k = ((carga.t - 2.2 - i * 0.16) / 0.6);
        if (k < 0 || k > 1) continue;
        var x = 150 + (puertaX - 150) * k;
        var y = suelo - 20 + (puertaY - (suelo - 20)) * k - Math.sin(k * Math.PI) * 70;
        dibujarCaja(x, y, 32);
      }
    }

    // GIMO con cajas
    dibujarGimo(68, suelo + 8, 1.05, Math.sin(tiempo * 6) * 0.02);

    // texto
    texto('¡Hora de cargar el avión!', W / 2, 215, 36, '#1b1b1b', '#ffffff');
    var ent = carga ? carga.entregadas : 0;
    ctx.fillStyle = 'rgba(27,27,27,.88)'; rr(W / 2 - 140, 245, 280, 66, 18); ctx.fill();
    texto('Cajas cargadas: ' + ent + ' de ' + cajas, W / 2, 278, 27, '#FDD204');
    texto('Meta del nivel: ' + nivel.meta + ' cajas', W / 2, 335, 22, '#1b1b1b', '#ffffff');
  }

  function dibujarInicioFondo() {
    // nada: la pantalla de inicio es DOM
  }

  function dibujar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (sacudida > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    if (estado === 'jugando' || estado === 'resultado' || estado === 'pregunta') dibujarJuego();
    else if (estado === 'carga' || estado === 'final') dibujarCarga();
    else { dibujarFondo(); dibujarInicioFondo(); }
    ctx.restore();
  }

  function bucle(ts) {
    var dt = ultimoTs ? Math.min(0.05, (ts - ultimoTs) / 1000) : 0.016;
    ultimoTs = ts;
    actualizar(dt);
    dibujar();
    requestAnimationFrame(bucle);
  }

  irInicio();
  requestAnimationFrame(bucle);

  // Gancho para pruebas automáticas (solo lectura/control de QA)
  window.__gimo = {
    estado: function () { return estado; },
    carril: function () { return carril; },
    cajas: function () { return cajas; },
    nivel: function () { return nivelIdx; },
    irACarril: irACarril,
    progreso: function () { return progreso; },
    niveles: NIVELES,
    proximaFila: function () {
      for (var k = 0; k < filas.length; k++) if (!filas[k].pasada) return { celdas: filas[k].celdas, y: filas[k].y0 + scroll, cuenta: cuenta };
      return null;
    },
    aplicar: aplicar
  };
})();
