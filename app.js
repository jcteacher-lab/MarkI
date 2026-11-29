"use strict";
/* ============ MODELO (lógica pura, sin DOM) ============ */
const FILAS = 20,
  COLS = 20,
  N_CELDAS = 400;
const N_A = 24; // unidades de asociación visibles (la Mark I tenía 512)
const ENTRADAS_POR_A = 40; // conexiones fijas que recibe cada unidad A
const UMBRAL_A = 2; // umbral de encendido de cada unidad A
const W_MAX = 10; // tope físico del potenciómetro: el peso no pasa de ±10 (la perilla llega a su tope)
const CLASES = ["Triángulo", "Círculo", "Cuadrado", "Letra T"];

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(1958);

function generarConexiones() {
  const con = [];
  for (let a = 0; a < N_A; a++) {
    const celdas = new Set();
    while (celdas.size < ENTRADAS_POR_A)
      celdas.add(Math.floor(rand() * N_CELDAS));
    con.push(
      [...celdas].map((c) => ({ celda: c, signo: rand() < 0.5 ? -1 : 1 })),
    );
  }
  return con;
}
const CONEX = generarConexiones();
let W = Array.from({ length: N_A }, () => [0, 0, 0, 0]); // pesos A -> R (lo entrenable)

function forward(patron) {
  const aSumas = [],
    aAct = [];
  for (let a = 0; a < N_A; a++) {
    let s = 0;
    for (const { celda, signo } of CONEX[a]) if (patron[celda]) s += signo;
    aSumas.push(s);
    aAct.push(s >= UMBRAL_A ? 1 : 0);
  }
  const rSumas = [0, 0, 0, 0];
  for (let a = 0; a < N_A; a++)
    if (aAct[a]) for (let k = 0; k < 4; k++) rSumas[k] += W[a][k];
  let pred = 0;
  for (let k = 1; k < 4; k++) if (rSumas[k] > rSumas[pred]) pred = k;
  const empate = rSumas.every((v) => v === rSumas[0]);
  return { aSumas, aAct, rSumas, pred, empate };
}

function detalleA(a, patron) {
  let pos = 0,
    neg = 0;
  for (const { celda, signo } of CONEX[a]) {
    if (patron[celda]) {
      if (signo > 0) pos++;
      else neg++;
    }
  }
  return { pos, neg, suma: pos - neg, activa: pos - neg >= UMBRAL_A };
}

function entrenarPaso(patron, correcta) {
  const f = forward(patron);
  const acierto = !f.empate && f.pred === correcta;
  let cambios = 0,
    topes = 0;
  if (!acierto) {
    for (let a = 0; a < N_A; a++) {
      if (f.aAct[a]) {
        // El motorcito gira la perilla un paso; si llega al tope físico (±W_MAX), se queda ahí.
        if (W[a][correcta] >= W_MAX) topes++;
        else W[a][correcta] += 1;
        if (f.pred !== correcta) {
          if (W[a][f.pred] <= -W_MAX) topes++;
          else W[a][f.pred] -= 1;
        }
        cambios++;
      }
    }
  }
  return { ...f, acierto, cambios, topes };
}

// Ajuste manual de un peso (el "operador" girando una perilla a mano). Devuelve el valor final, ya limitado al tope.
function ajustarPeso(a, k, v) {
  W[a][k] = Math.max(-W_MAX, Math.min(W_MAX, Math.round(v)));
  return W[a][k];
}

/* ============ BITÁCORA EN CSV (la "libreta del operador", automática) ============ */
function escaparCSV(v) {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // protección contra inyección de fórmulas al abrir en Excel
  if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}
// eventos: [{ t: Date, evento, figura, foto, ua, maquina, correcta, resultado, detalle }]
// Al final agrega el estado de los potenciómetros (una fila por unidad A, pesos en las últimas 4 columnas).
function construirCSV(eventos, pesos) {
  const enc = [
    "Fecha",
    "Hora",
    "Evento",
    "Figura",
    "Fotoceldas encendidas",
    "Unidades A encendidas",
    "Respuesta de la máquina",
    "Respuesta correcta",
    "Resultado",
    "Detalle",
    "Peso → Triángulo",
    "Peso → Círculo",
    "Peso → Cuadrado",
    "Peso → Letra T",
  ];
  const p2 = (n) => String(n).padStart(2, "0");
  const lineas = [enc.map(escaparCSV).join(",")];
  for (const e of eventos) {
    const f = e.t;
    lineas.push(
      [
        `${f.getFullYear()}-${p2(f.getMonth() + 1)}-${p2(f.getDate())}`,
        `${p2(f.getHours())}:${p2(f.getMinutes())}:${p2(f.getSeconds())}`,
        e.evento,
        e.figura,
        e.foto,
        e.ua,
        e.maquina,
        e.correcta,
        e.resultado,
        e.detalle,
        "",
        "",
        "",
        "",
      ]
        .map(escaparCSV)
        .join(","),
    );
  }
  pesos.forEach((fila, a) => {
    lineas.push(
      [
        "",
        "",
        "Estado de potenciómetros",
        "A" + (a + 1),
        "",
        "",
        "",
        "",
        "",
        "Posición de las perillas al momento de guardar",
        ...fila,
      ]
        .map(escaparCSV)
        .join(","),
    );
  });
  return "\uFEFF" + lineas.join("\r\n"); // BOM para que Excel lea bien los acentos
}

// Calidad de los pesos actuales: cuántas figuras clasifica bien la máquina y con
// qué margen total (la suma de los 4 márgenes). Es la «marca» que un ajuste puede superar.
function calidadActual() {
  const ev = evaluarClases();
  return {
    aciertos: ev.filter((e) => e.acierto).length,
    margenTotal: ev.reduce((s, e) => s + e.margen, 0),
    margenes: ev.map((e) => e.margen),
  };
}
// ¿El patrón es exactamente una de las 4 figuras base? Devuelve su clase o -1.
// Solo entonces la app puede decir si la máquina acertó o falló: con figuras
// dibujadas o cargadas no hay «respuesta correcta» contra la cual calificar.
function claseDelPatron(p) {
  for (let k = 0; k < 4; k++) {
    const base = PRESETS[k]();
    if (base.length === p.length && base.every((v, i) => v === p[i])) return k;
  }
  return -1;
}
// Una calidad supera a otra si acierta más figuras; a igual aciertos, si el margen total es mayor.
function esMejorCalidad(nueva, marca) {
  return (
    nueva.aciertos > marca.aciertos ||
    (nueva.aciertos === marca.aciertos && nueva.margenTotal > marca.margenTotal)
  );
}
// CSV de los pesos óptimos encontrados por ajuste manual: mismo criterio que el de
// entrenamientos (textos protegidos, números «crudos», las 96 posiciones al final),
// para que ambos archivos se puedan comparar y analizar juntos más adelante.
function construirCSVOptimos(lista) {
  const enc = [
    "Fecha",
    "Hora",
    "Origen",
    "Aciertos (de 4)",
    "Margen total",
    "Margen → Triángulo",
    "Margen → Círculo",
    "Margen → Cuadrado",
    "Margen → Letra T",
  ];
  for (let a = 0; a < N_A; a++)
    for (let k = 0; k < 4; k++) enc.push(`A${a + 1} → ${CLASES[k]}`);
  const p2 = (n) => String(n).padStart(2, "0");
  const lineas = [enc.map(escaparCSV).join(",")];
  for (const r of lista) {
    const f = r.t instanceof Date ? r.t : new Date(r.t);
    const texto = [
      `${f.getFullYear()}-${p2(f.getMonth() + 1)}-${p2(f.getDate())}`,
      `${p2(f.getHours())}:${p2(f.getMinutes())}:${p2(f.getSeconds())}`,
      r.origen,
    ]
      .map(escaparCSV)
      .join(",");
    const numeros = [
      r.aciertos,
      r.margenTotal,
      ...r.margenes,
      ...r.pesos.flat(),
    ].join(",");
    lineas.push(texto + "," + numeros);
  }
  return "\uFEFF" + lineas.join("\r\n");
}

function entrenamientoAutomatico(maxRondas = 60) {
  let rondas = 0,
    errores = -1;
  while (rondas < maxRondas) {
    rondas++;
    errores = 0;
    for (let k = 0; k < 4; k++)
      if (!entrenarPaso(PRESETS[k](), k).acierto) errores++;
    if (errores === 0) break;
  }
  const ok = [0, 1, 2, 3].every((k) => {
    const f = forward(PRESETS[k]());
    return !f.empate && f.pred === k;
  });
  return { rondas, ok };
}

/* ============ TABLA DE ENTRENAMIENTOS (una fila por entrenamiento) ============ */
// Evalúa las 4 figuras con los pesos actuales. El margen de cada figura es su suma
// correcta menos la mayor suma rival: positivo y grande = gana con holgura.
function evaluarClases() {
  return CLASES.map((nom, k) => {
    const f = forward(PRESETS[k]());
    let rival = -Infinity;
    for (let j = 0; j < 4; j++)
      if (j !== k && f.rSumas[j] > rival) rival = f.rSumas[j];
    return {
      clase: nom,
      acierto: !f.empate && f.pred === k,
      margen: f.rSumas[k] - rival,
      sumas: f.rSumas,
    };
  });
}
// Cuántas perillas están en el tope físico (±W_MAX) en una matriz de pesos dada.
function contarTopes(pesos) {
  let n = 0;
  for (const fila of pesos) for (const w of fila) if (Math.abs(w) >= W_MAX) n++;
  return n;
}
// Similitud entre dos patrones: coeficiente de Dice (0 a 1) sobre las celdas encendidas.
// 1 = idénticos; sirve para decir «esta imagen se parece a un círculo en un 82 %».
function similitud(p1, p2) {
  let a = 0,
    b = 0,
    ab = 0;
  for (let i = 0; i < N_CELDAS; i++) {
    if (p1[i]) a++;
    if (p2[i]) b++;
    if (p1[i] && p2[i]) ab++;
  }
  if (a + b === 0) return 1;
  return (2 * ab) / (a + b);
}
// Parecido de un patrón con cada una de las 4 figuras base, en el orden de CLASES.
function similitudes(p) {
  return PRESETS.map((f, k) => ({
    clase: CLASES[k],
    valor: similitud(p, f()),
  }));
}
// Pesos iniciales al azar: cada perilla arranca en un entero entre -2 y +2, como si
// alguien las hubiera dejado movidas. El entrenamiento automático parte siempre así,
// para que cada entrenamiento sea una historia distinta; la precarga, en cambio,
// parte de cero y siempre llega al mismo resultado reproducible.
function pesosAleatorios(azar) {
  const rnd = azar || Math.random;
  return Array.from({ length: N_A }, () =>
    Array.from({ length: 4 }, () => Math.floor(rnd() * 5) - 2),
  );
}
// Normaliza un patrón binario de cualquier tamaño (ancho x alto) a la rejilla de
// 20 x 20: recorta al cuadro que envuelve la figura y lo escala SIN deformarlo
// para que su dimensión mayor mida 14 celdas (la escala de las figuras base),
// centrado. Así, una figura chica o descentrada en una foto queda comparable.
function normalizarPatron(bin, ancho, alto) {
  let rMin = alto,
    rMax = -1,
    cMin = ancho,
    cMax = -1;
  for (let r = 0; r < alto; r++)
    for (let c = 0; c < ancho; c++)
      if (bin[r * ancho + c]) {
        if (r < rMin) rMin = r;
        if (r > rMax) rMax = r;
        if (c < cMin) cMin = c;
        if (c > cMax) cMax = c;
      }
  const salida = patronVacio();
  if (rMax < 0) return salida;
  const bw = cMax - cMin + 1,
    bh = rMax - rMin + 1;
  const esc = 14 / Math.max(bw, bh);
  const dw = Math.max(1, Math.round(bw * esc)),
    dh = Math.max(1, Math.round(bh * esc));
  const ox = Math.floor((20 - dw) / 2),
    oy = Math.floor((20 - dh) / 2);
  for (let r = 0; r < dh; r++)
    for (let c = 0; c < dw; c++) {
      const sr0 = rMin + Math.floor((r * bh) / dh),
        sr1 = Math.max(sr0 + 1, rMin + Math.floor(((r + 1) * bh) / dh));
      const sc0 = cMin + Math.floor((c * bw) / dw),
        sc1 = Math.max(sc0 + 1, cMin + Math.floor(((c + 1) * bw) / dw));
      let suma = 0,
        total = 0;
      for (let sr = sr0; sr < sr1 && sr <= rMax; sr++)
        for (let sc = sc0; sc < sc1 && sc <= cMax; sc++) {
          total++;
          if (bin[sr * ancho + sc]) suma++;
        }
      if (total && suma / total >= 0.4) salida[(oy + r) * 20 + (ox + c)] = 1;
    }
  return salida;
}
// runs: [{ t, tipo, figura, rondas, pasos, convergio, aciertos, margenes: [4], topes, pesos: [24][4] }]
// A diferencia de la bitácora, aquí los números van SIN comillas ni apóstrofos:
// es una tabla para analizar (promedios, gráficas), no un registro de eventos.
function construirCSVEntrenamientos(runs) {
  const enc = [
    "Fecha",
    "Hora",
    "Tipo",
    "Figura objetivo",
    "Rondas",
    "Pasos",
    "Convergió",
    "Aciertos (de 4)",
    "Margen → Triángulo",
    "Margen → Círculo",
    "Margen → Cuadrado",
    "Margen → Letra T",
    "Perillas en el tope (±10)",
  ];
  for (let a = 0; a < N_A; a++)
    for (let k = 0; k < 4; k++) enc.push(`A${a + 1} → ${CLASES[k]}`);
  const p2 = (n) => String(n).padStart(2, "0");
  const lineas = [enc.map(escaparCSV).join(",")];
  for (const r of runs) {
    const f = r.t instanceof Date ? r.t : new Date(r.t);
    const texto = [
      `${f.getFullYear()}-${p2(f.getMonth() + 1)}-${p2(f.getDate())}`,
      `${p2(f.getHours())}:${p2(f.getMinutes())}:${p2(f.getSeconds())}`,
      r.tipo,
      r.figura,
    ]
      .map(escaparCSV)
      .join(",");
    const numeros = [
      r.rondas,
      r.pasos,
      r.convergio ? "Sí" : "No",
      r.aciertos,
      ...r.margenes,
      r.topes,
      ...r.pesos.flat(),
    ].join(",");
    lineas.push(texto + "," + numeros);
  }
  return "\uFEFF" + lineas.join("\r\n"); // BOM para que Excel lea bien los acentos
}

/* ============ PATRONES DE LA RETINA ============ */
function patronVacio() {
  return new Array(N_CELDAS).fill(0);
}
function poner(p, r, c) {
  if (r >= 0 && r < 20 && c >= 0 && c < 20) p[r * 20 + c] = 1;
}
const PRESETS = [
  function triangulo() {
    const p = patronVacio();
    for (let r = 3; r <= 16; r++) {
      const mitad = (r - 3) * 0.65 + 0.4;
      for (let c = 0; c < 20; c++)
        if (Math.abs(c - 9.5) <= mitad) poner(p, r, c);
    }
    return p;
  },
  function circulo() {
    const p = patronVacio();
    for (let r = 0; r < 20; r++)
      for (let c = 0; c < 20; c++)
        if ((r - 9.5) ** 2 + (c - 9.5) ** 2 <= 42.25) poner(p, r, c);
    return p;
  },
  function cuadrado() {
    const p = patronVacio();
    for (let r = 4; r <= 15; r++) for (let c = 4; c <= 15; c++) poner(p, r, c);
    return p;
  },
  function letraT() {
    const p = patronVacio();
    for (let c = 4; c <= 15; c++) for (let r = 3; r <= 5; r++) poner(p, r, c);
    for (let r = 6; r <= 16; r++) for (let c = 9; c <= 10; c++) poner(p, r, c);
    return p;
  },
];

if (typeof module !== "undefined")
  module.exports = {
    CONEX,
    forward,
    detalleA,
    entrenarPaso,
    entrenamientoAutomatico,
    PRESETS,
    CLASES,
    W_MAX,
    ajustarPeso,
    escaparCSV,
    construirCSV,
    evaluarClases,
    contarTopes,
    construirCSVEntrenamientos,
    similitud,
    similitudes,
    normalizarPatron,
    pesosAleatorios,
    calidadActual,
    esMejorCalidad,
    construirCSVOptimos,
    claseDelPatron,
    reiniciar: () => {
      W = Array.from({ length: N_A }, () => [0, 0, 0, 0]);
    },
    pesos: () => W,
  };

/* ============ INTERFAZ (solo en el navegador) ============ */
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const rejilla = $("rejilla"),
    divA = $("unidadesA"),
    divR = $("unidadesR"),
    lienzo = $("lienzo"),
    escena = $("escena"),
    ctx = lienzo.getContext("2d");
  let patron = patronVacio();
  let selA = -1,
    animando = false,
    ultimoForward = null,
    enViaje = false,
    ultimoViaje = null;
  let nombreFigura = "Triángulo";
  // Registro estructurado de TODA la sesión (la bitácora visible muestra solo los últimos 30; esto alimenta el CSV)
  const registroEventos = [];
  function registrar(evento, datos = {}) {
    registroEventos.push({
      t: new Date(),
      evento,
      figura: datos.figura ?? nombreFigura,
      foto: datos.foto ?? "—",
      ua: datos.ua ?? "—",
      maquina: datos.maquina ?? "—",
      correcta: datos.correcta ?? "—",
      resultado: datos.resultado ?? "—",
      detalle: datos.detalle ?? "",
    });
    const c = $("contadorEventos");
    if (c) c.textContent = registroEventos.length;
  }

  /* ----- Tabla de entrenamientos: UNA fila por entrenamiento, acumulada -----
     Es el registro de experimentos (para analizar después), distinto de la bitácora
     de eventos: cada entrenamiento terminado agrega su fila con parámetros y
     resultados, y la tabla se guarda en el navegador para que sobreviva entre sesiones. */
  const CLAVE_ENT = "marki_entrenamientos_v1";
  let entrenamientos = [];
  try {
    const g = localStorage.getItem(CLAVE_ENT);
    if (g)
      entrenamientos = JSON.parse(g).map((r) => ({ ...r, t: new Date(r.t) }));
  } catch (e) {
    entrenamientos = [];
  }
  function guardarEntrenamientos() {
    try {
      localStorage.setItem(CLAVE_ENT, JSON.stringify(entrenamientos));
    } catch (e) {
      /* almacenamiento bloqueado: la tabla vive solo en esta sesión */
    }
  }
  function actualizarContadorEntrenamientos() {
    const c = $("contadorEntrenamientos");
    if (c) c.textContent = entrenamientos.length;
  }
  function registrarEntrenamiento(tipo, figura, rondas, pasos, convergio) {
    const ev = evaluarClases();
    const aciertos = ev.filter((e) => e.acierto).length;
    entrenamientos.push({
      t: new Date(),
      tipo,
      figura,
      rondas,
      pasos,
      convergio: convergio !== undefined ? convergio : aciertos === 4,
      aciertos,
      margenes: ev.map((e) => e.margen),
      topes: contarTopes(W),
      pesos: W.map((f) => [...f]),
    });
    guardarEntrenamientos();
    actualizarContadorEntrenamientos();
    log(
      `Este entrenamiento quedó como la <b>fila ${entrenamientos.length}</b> de la tabla de entrenamientos (una fila por entrenamiento, lista para analizar).`,
    );
  }

  // Construir retina
  const celdasDOM = [];
  for (let i = 0; i < N_CELDAS; i++) {
    const d = document.createElement("div");
    d.className = "celda";
    d.dataset.i = i;
    rejilla.appendChild(d);
    celdasDOM.push(d);
  }
  // Construir unidades A
  const aDOM = [];
  for (let a = 0; a < N_A; a++) {
    const d = document.createElement("div");
    d.className = "ua";
    d.textContent = "A" + (a + 1);
    d.dataset.a = a;
    d.title = "Unidad de asociación " + (a + 1);
    divA.appendChild(d);
    aDOM.push(d);
  }
  // Construir unidades R
  const rDOM = [];
  CLASES.forEach((nom, k) => {
    const d = document.createElement("div");
    d.className = "ur";
    d.title = "Clic para saber qué es una unidad de respuesta";
    d.innerHTML = `<div class="nom"><span>R${k + 1} · ${nom}</span><span class="bit">0</span></div>
                   <div class="barra"><i></i></div><div class="suma">suma: 0</div>`;
    d.addEventListener("click", () => abrirInfo("respuesta"));
    divR.appendChild(d);
    rDOM.push(d);
  });
  // Panel de potenciómetros: 24 filas (unidades A) x 4 perillas (respuestas R)
  const GRADOS_POR_PESO = 13.5; // ±10 -> ±135°
  const perillasDOM = []; // perillasDOM[a][k] = { aguja, valor, celda }
  {
    const panel = $("panelPerillas");
    const enc = document.createElement("div");
    enc.className = "pfila encabezado";
    enc.innerHTML =
      `<span></span>` + CLASES.map((n) => `<span>→ ${n}</span>`).join("");
    panel.appendChild(enc);
    for (let a = 0; a < N_A; a++) {
      const fila = document.createElement("div");
      fila.className = "pfila";
      const etiq = document.createElement("span");
      etiq.className = "petiq";
      etiq.textContent = "A" + (a + 1);
      fila.appendChild(etiq);
      perillasDOM.push([]);
      for (let k = 0; k < 4; k++) {
        const celda = document.createElement("div");
        celda.className = "pcelda";
        celda.dataset.a = a;
        celda.title = `Peso de A${a + 1} hacia ${CLASES[k]} — clic para ver la unidad en el Detalle`;
        celda.innerHTML = `<div class="perilla chica"><div class="aguja"></div></div><div class="pvalor">0</div>`;
        celda.addEventListener("click", () => {
          mostrarDetalleA(a);
          modA = a;
          pintarModal();
        });
        fila.appendChild(celda);
        perillasDOM[a].push({
          aguja: celda.querySelector(".aguja"),
          valor: celda.querySelector(".pvalor"),
          celda,
        });
      }
      panel.appendChild(fila);
    }
  }
  let modA = 0; // unidad A que se está ajustando en el modal
  const modPerillas = []; // perillas grandes del modal: modPerillas[k] = { aguja, valor }
  function pintarPerilla(reg, w) {
    reg.aguja.style.transform = `rotate(${w * GRADOS_POR_PESO}deg)`;
    reg.valor.textContent = (w > 0 ? "+" : "") + w;
  }
  function sincronizarPerillas() {
    for (let a = 0; a < N_A; a++)
      for (let k = 0; k < 4; k++) pintarPerilla(perillasDOM[a][k], W[a][k]);
    for (let k = 0; k < 4; k++)
      if (modPerillas[k]) pintarPerilla(modPerillas[k], W[modA][k]);
    dibujarEstatico(); // las líneas de reposo A -> R siempre al día con las perillas
  }

  /* ----- Modal de ajuste manual de potenciómetros ----- */
  const modalAjuste = $("modalAjuste"),
    selUnidad = $("selUnidadA");
  for (let a = 0; a < N_A; a++) {
    const o = document.createElement("option");
    o.value = a;
    o.textContent = "A" + (a + 1);
    selUnidad.appendChild(o);
  }
  CLASES.forEach((nom, k) => {
    const g = document.createElement("div");
    g.className = "pgrande";
    g.innerHTML =
      `<div class="pnom">${nom}</div>` +
      `<div class="perilla grande" tabindex="0" role="slider" aria-label="Peso hacia ${nom}" aria-valuemin="-10" aria-valuemax="10"><div class="aguja"></div></div>` +
      `<div class="pvalor">0</div>`;
    $("perillasModal").appendChild(g);
    const el = g.querySelector(".perilla.grande");
    const reg = {
      aguja: el.querySelector(".aguja"),
      valor: g.querySelector(".pvalor"),
    };
    modPerillas.push(reg);
    el.addEventListener("pointerdown", (ev) => {
      if (animando) return;
      ev.preventDefault();
      el.setPointerCapture(ev.pointerId);
      const r = el.getBoundingClientRect(),
        cx = r.left + r.width / 2,
        cy = r.top + r.height / 2;
      const a = modA,
        inicial = W[a][k];
      const mover = (e2) => {
        let ang =
          (Math.atan2(e2.clientX - cx, -(e2.clientY - cy)) * 180) / Math.PI;
        ang = Math.max(-135, Math.min(135, ang));
        const w = ajustarPeso(a, k, ang / GRADOS_POR_PESO);
        ultimoViaje = null; // si se mueve una perilla, el recorrido fijo ya no corresponde
        pintarPerilla(reg, w);
        pintarPerilla(perillasDOM[a][k], w);
        el.setAttribute("aria-valuenow", w);
        dibujarEstatico();
      };
      const soltar = () => {
        el.removeEventListener("pointermove", mover);
        el.removeEventListener("pointerup", soltar);
        el.removeEventListener("pointercancel", soltar);
        if (W[a][k] !== inicial) {
          limpiarResultados(); // al mover una perilla, el resultado pintado anterior ya no vale
          revisarOptimoManual(`perilla A${a + 1} → ${CLASES[k]}`);
          log(
            `Ajuste manual (como el operador de la Mark I): perilla <b>A${a + 1} → ${CLASES[k]}</b> de ${inicial > 0 ? "+" : ""}${inicial} a <b>${W[a][k] > 0 ? "+" : ""}${W[a][k]}</b>.`,
          );
          registrar("Ajuste manual", {
            detalle: `Perilla A${a + 1} → ${CLASES[k]}: de ${inicial > 0 ? "+" : ""}${inicial} a ${W[a][k] > 0 ? "+" : ""}${W[a][k]}`,
          });
        }
      };
      el.addEventListener("pointermove", mover);
      el.addEventListener("pointerup", soltar);
      el.addEventListener("pointercancel", soltar);
    });
    el.addEventListener("keydown", (ev) => {
      let d = 0;
      if (ev.key === "ArrowRight" || ev.key === "ArrowUp") d = 1;
      if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") d = -1;
      if (d) {
        ev.preventDefault();
        ultimoViaje = null;
        ajustarPeso(modA, k, W[modA][k] + d);
        limpiarResultados();
        sincronizarPerillas();
        dibujarEstatico();
        revisarOptimoManual(`perilla A${modA + 1} → ${CLASES[k]} (teclado)`);
      }
    });
  });
  function pintarModal() {
    selUnidad.value = modA;
    for (let k = 0; k < 4; k++) pintarPerilla(modPerillas[k], W[modA][k]);
    const det = detalleA(modA, patron);
    $("modalEstado").textContent =
      contar() === 0
        ? "La retina está vacía."
        : `Con el patrón actual suma ${det.suma} (umbral ${UMBRAL_A}): ${det.activa ? "se encendió" : "no se encendió"}.`;
  }
  function abrirModal() {
    modA = selA >= 0 ? selA : modA;
    sincronizarPerillas();
    pintarModal();
    modalAjuste.classList.add("abierto");
    modalAjuste.setAttribute("aria-hidden", "false");
  }
  function cerrarModal() {
    modalAjuste.classList.remove("abierto");
    modalAjuste.setAttribute("aria-hidden", "true");
    if (selA >= 0) mostrarDetalleA(selA);
    dibujarEstatico();
  }
  $("btnAjustar").addEventListener("click", abrirModal);
  $("btnCerrarModal").addEventListener("click", cerrarModal);
  $("btnCerrarModalX").addEventListener("click", cerrarModal);
  modalAjuste.addEventListener("click", (e) => {
    if (e.target === modalAjuste) cerrarModal();
  });
  selUnidad.addEventListener("change", () => {
    modA = +selUnidad.value;
    pintarModal();
  });
  $("btnCeroTodas").addEventListener("click", () => {
    W = Array.from({ length: N_A }, () => [0, 0, 0, 0]);
    ultimoViaje = null;
    sincronizarPerillas();
    pintarModal();
    limpiarResultados();
    log(
      "Puesta a cero general desde el panel: las <b>96 perillas</b> volvieron a 0. La máquina «olvidó» todo lo aprendido.",
    );
    registrar("Reinicio de pesos", {
      figura: "—",
      detalle:
        "Las 96 perillas volvieron a cero desde el panel de potenciómetros",
    });
    dibujarEstatico();
  });

  $("btnCeroModal").addEventListener("click", () => {
    ultimoViaje = null;
    W[modA] = [0, 0, 0, 0];
    sincronizarPerillas();
    pintarModal();
    log(
      `Puesta a cero: las 4 perillas de la unidad <b>A${modA + 1}</b> volvieron a 0 (el procedimiento de «zeroing» del manual de la Mark I).`,
    );
    registrar("Puesta a cero", {
      detalle: `Las 4 perillas de la unidad A${modA + 1} volvieron a 0`,
    });
    dibujarEstatico();
    revisarOptimoManual(`puesta a cero de la unidad A${modA + 1}`);
  });

  /* ----- Modal de explicaciones: «¿qué es cada elemento?» ----- */
  const EXPLICACIONES = {
    retina: {
      titulo: "La fotocelda y la retina (unidades S)",
      html: `<p>La retina es el «ojo» de la máquina: una cuadrícula de <b>20 × 20 = 400 fotoceldas</b>. En la Mark I real eran fotoceldas de sulfuro de cadmio dentro de una cámara: a cada una le llegaba un pedacito de la imagen.</p><p>Cada fotocelda solo distingue dos cosas: <b>luz (1)</b> y <b>sombra (0)</b>. No ve grises, ni colores, ni «un triángulo»: solo entrega un patrón de unos y ceros. Todo lo demás lo tiene que descubrir la red con ese patrón.</p><p><i>En este simulador las fotoceldas se quedan para dibujar (clic y arrastre); por eso su explicación vive en este botón y no en el clic sobre la celda.</i></p>`,
    },
    conexionesSA: {
      titulo: "Las conexiones retina → A (fijas y aleatorias)",
      html: `<p>Cada unidad A recibe señales de <b>40 fotoceldas elegidas al azar</b>, y cada conexión suma (+1) o resta (−1). Ese cableado se hizo una sola vez — en la máquina real, con un tablero de conexiones — y <b>nunca cambia</b>: no aprende.</p><p>¿Por qué al azar? Para que cada unidad A «mire» una combinación distinta de la imagen sin que nadie tenga que diseñarla: son detectores de rasgos improvisados, y entre cientos de ellos, algunos resultan útiles.</p><p>En este simulador el azar usa una semilla fija (1958), así que el cableado es siempre el mismo, como en la máquina construida.</p>`,
    },
    unidadA: {
      titulo: "La unidad de asociación (unidades A)",
      html: `<p>Es la «neurona» intermedia. Suma las señales que le llegan por sus 40 conexiones fijas (+1 o −1 según la conexión, solo si la fotocelda está encendida) y <b>se enciende si la suma llega a su umbral (2)</b>; si no, queda apagada y no aporta nada.</p><p>En la Mark I había <b>512</b> unidades A; aquí se muestran <b>24</b> para poder verlas. Toca una unidad en la escena para ver su cuenta con el patrón actual: cuántas entradas suman, cuántas restan y si se encendió.</p><p>Las unidades A no aprenden: lo que aprende son los pesos de sus salidas hacia las respuestas, guardados en los potenciómetros.</p>`,
    },
    conexionesAR: {
      titulo: "Las conexiones A → R (los pesos entrenables)",
      html: `<p>De cada unidad A salen conexiones hacia todas las respuestas, y cada una tiene un <b>peso</b>: cuánto cuenta el voto de esa unidad por cada figura. Si la unidad está apagada, sus pesos no cuentan.</p><p>Estos pesos son <b>lo único que aprende la máquina</b>. En el hardware vivían en potenciómetros y los giraban motorcitos; aquí los ves y los giras desde el panel que abre el botón «Ajustar potenciómetros», bajo las unidades A.</p>`,
    },
    respuesta: {
      titulo: "La unidad de respuesta (unidades R)",
      html: `<p>Cada unidad R representa una figura posible. Suma los pesos de <b>todas las unidades A encendidas</b> hacia su figura, y al final <b>gana la suma mayor</b>: esa unidad sale en 1 y las demás en 0 — esa es la respuesta de la máquina.</p><p>En la Mark I había <b>8</b> unidades R que además se inhibían entre sí (la más activa apagaba a las demás); aquí hay 4, una por figura. Si todas empatan, la máquina «aún no sabe»: toca entrenarla.</p><p>Su veredicto se lee en el panel de la derecha: la barra muestra la suma y el 1 marca a la ganadora.</p>`,
    },
    potenciometro: {
      titulo: "El potenciómetro (donde vive un peso)",
      html: `<p>Un potenciómetro es una resistencia variable con una perilla: al girarla cambia el valor. En la Mark I, <b>cada peso A → R era un potenciómetro</b>, así que la «memoria» de la máquina era literalmente la posición de cientos de perillas en un gabinete — la rejilla que se ve en la foto histórica.</p><p>Al entrenar, unos motorcitos de 12 V giraban un paso las perillas de las unidades encendidas cuando había error. El operador podía leer los valores con medidores y también ajustarlos a mano, o regresarlos a cero con el procedimiento de <i>zeroing</i>.</p><p>En este panel: centro = 0, derecha = positivo, izquierda = negativo, y hay <b>tope físico en ±10</b>, como el tope real de una perilla.</p>`,
    },
  };
  const modalInfo = $("modalInfo");
  function abrirInfo(clave) {
    const ex = EXPLICACIONES[clave];
    if (!ex) return;
    $("infoTitulo").textContent = ex.titulo;
    $("infoCuerpo").innerHTML = ex.html;
    modalInfo.classList.add("abierto");
    modalInfo.setAttribute("aria-hidden", "false");
  }
  function cerrarInfo() {
    modalInfo.classList.remove("abierto");
    modalInfo.setAttribute("aria-hidden", "true");
  }
  document
    .querySelectorAll("[data-info]")
    .forEach((b) =>
      b.addEventListener("click", () => abrirInfo(b.dataset.info)),
    );
  $("btnCerrarInfo").addEventListener("click", cerrarInfo);
  modalInfo.addEventListener("click", (e) => {
    if (e.target === modalInfo) cerrarInfo();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modalInfo.classList.contains("abierto")) cerrarInfo();
      if (modalAjuste.classList.contains("abierto")) cerrarModal();
      if (modalValores.classList.contains("abierto")) cerrarValores();
    }
  });

  function contar() {
    return patron.reduce((s, v) => s + v, 0);
  }
  function pintarRetina() {
    ultimoViaje = null; // si el patrón cambia, el recorrido fijo ya no corresponde
    celdasDOM.forEach((d, i) => d.classList.toggle("on", !!patron[i]));
    $("contador").textContent = `${contar()} fotoceldas encendidas de 400`;
  }
  function log(html) {
    const li = document.createElement("li");
    li.innerHTML = html;
    const b = $("bitacora");
    b.prepend(li);
    while (b.children.length > 30) b.lastChild.remove();
  }
  // Dibujo en la retina con ratón o dedo
  let pintando = null;
  function aplicarCelda(d) {
    const i = +d.dataset.i;
    if (pintando === null) pintando = patron[i] ? 0 : 1;
    if (patron[i] !== pintando) {
      patron[i] = pintando;
      nombreFigura = "Dibujo libre";
      pintarRetina();
    }
  }
  rejilla.addEventListener("pointerdown", (e) => {
    if (e.target.classList.contains("celda")) {
      aplicarCelda(e.target);
    }
  });
  rejilla.addEventListener("pointerover", (e) => {
    if (e.buttons && e.target.classList.contains("celda"))
      aplicarCelda(e.target);
  });
  window.addEventListener("pointerup", () => (pintando = null));

  document.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      patron = PRESETS[+b.dataset.preset]();
      nombreFigura = CLASES[+b.dataset.preset];
      pintarRetina();
      limpiarResultados();
      log(
        `Figura cargada: <b>${nombreFigura}</b> (${contar()} fotoceldas encendidas).`,
      );
      registrar("Carga de figura", {
        foto: contar(),
        detalle: `Figura «${nombreFigura}» cargada en la retina`,
      });
      dibujarEstatico();
    }),
  );
  $("btnLimpiar").addEventListener("click", () => {
    patron = patronVacio();
    nombreFigura = "—";
    pintarRetina();
    limpiarResultados();
    registrar("Limpiar retina", { detalle: "Retina en ceros" });
    dibujarEstatico();
  });

  function limpiarResultados() {
    ultimoForward = null;
    ultimoViaje = null;
    aDOM.forEach((d) => d.classList.remove("activa"));
    rDOM.forEach((d) => {
      d.classList.remove("ganadora", "erronea", "empate");
      d.querySelector(".bit").textContent = "0";
      d.querySelector(".suma").textContent = "suma: 0";
      d.querySelector(".barra i").style.width = "0";
    });
    $("resultado").textContent = "";
  }

  /* ----- Lienzo de conexiones ----- */
  function ajustarLienzo() {
    const r = escena.getBoundingClientRect();
    lienzo.width = r.width;
    lienzo.height = r.height;
  }
  function centro(el) {
    const r = el.getBoundingClientRect(),
      e = escena.getBoundingClientRect();
    return {
      x: r.left - e.left + r.width / 2,
      y: r.top - e.top + r.height / 2,
    };
  }
  function bordeDer(el) {
    const r = el.getBoundingClientRect(),
      e = escena.getBoundingClientRect();
    return { x: r.right - e.left, y: r.top - e.top + r.height / 2 };
  }
  function bordeIzq(el) {
    const r = el.getBoundingClientRect(),
      e = escena.getBoundingClientRect();
    return { x: r.left - e.left, y: r.top - e.top + r.height / 2 };
  }

  function dibujarEstatico() {
    ajustarLienzo();
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    if (selA >= 0) {
      // conexiones de la unidad A seleccionada
      const destino = centro(aDOM[selA]);
      for (const { celda, signo } of CONEX[selA]) {
        const o = centro(celdasDOM[celda]);
        ctx.strokeStyle =
          signo > 0 ? "rgba(165,127,44,.55)" : "rgba(226,87,76,.55)";
        ctx.lineWidth = patron[celda] ? 1.6 : 0.7;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y);
        ctx.lineTo(destino.x, destino.y);
        ctx.stroke();
      }
    }
    // El recorrido del último viaje individual queda FIJO al terminar: las conexiones
    // que llevaron señal y los votos de las unidades encendidas, tal como ocurrieron,
    // hasta que cambie el patrón o se mueva una perilla. Sustituye a las líneas de reposo.
    if (ultimoViaje && !enViaje) {
      const { p, f, W: Wv } = ultimoViaje;
      for (let a = 0; a < N_A; a++) {
        const destino = centro(aDOM[a]);
        for (const { celda, signo } of CONEX[a])
          if (p[celda]) {
            const o = centro(celdasDOM[celda]);
            ctx.strokeStyle =
              signo > 0 ? "rgba(165,127,44,.4)" : "rgba(226,87,76,.4)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(o.x, o.y);
            ctx.lineTo(destino.x, destino.y);
            ctx.stroke();
          }
      }
      for (let a = 0; a < N_A; a++)
        if (f.aAct[a])
          for (let k = 0; k < 4; k++) {
            const w = Wv[a][k];
            const o = bordeDer(aDOM[a]),
              d = bordeIzq(rDOM[k]);
            ctx.strokeStyle =
              w > 0
                ? "rgba(31,90,87,.85)"
                : w < 0
                  ? "rgba(226,87,76,.85)"
                  : "rgba(140,140,140,.45)";
            ctx.lineWidth = Math.min(1 + Math.abs(w), 6);
            ctx.beginPath();
            ctx.moveTo(o.x, o.y);
            ctx.lineTo(d.x, d.y);
            ctx.stroke();
          }
    }
    // conexiones A -> R con ancho según el peso (solo si hay pesos). Durante un viaje
    // NO se pintan: en la propagación solo deben verse las líneas que llevan señal en
    // ese momento; al terminar el viaje, vuelven como estado de reposo actualizado.
    if (!enViaje && !ultimoViaje)
      for (let a = 0; a < N_A; a++)
        for (let k = 0; k < 4; k++) {
          const w = W[a][k];
          if (w !== 0) {
            const o = bordeDer(aDOM[a]),
              d = bordeIzq(rDOM[k]);
            ctx.strokeStyle =
              w > 0 ? "rgba(31,90,87,.5)" : "rgba(226,87,76,.5)";
            ctx.lineWidth = Math.min(1 + Math.abs(w), 6);
            ctx.beginPath();
            ctx.moveTo(o.x, o.y);
            ctx.lineTo(d.x, d.y);
            ctx.stroke();
          }
        }
  }

  function animarSegmentos(segmentos, dur) {
    return new Promise((res) => {
      const t0 = performance.now();
      (function paso(t) {
        const p = Math.min((t - t0) / dur, 1);
        dibujarEstatico();
        for (const s of segmentos) {
          ctx.strokeStyle = s.color.replace("A", "0.13)");
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(s.x1, s.y1);
          ctx.lineTo(s.x2, s.y2);
          ctx.stroke();
          const x = s.x1 + (s.x2 - s.x1) * p,
            y = s.y1 + (s.y2 - s.y1) * p;
          ctx.fillStyle = s.color.replace("A", "1)");
          ctx.beginPath();
          ctx.arc(x, y, 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p < 1) requestAnimationFrame(paso);
        else {
          dibujarEstatico();
          res();
        }
      })(t0);
    });
  }
  const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

  function mostrarDetalleA(a) {
    selA = a;
    aDOM.forEach((d, i) => d.classList.toggle("sel", i === a));
    const det = detalleA(a, patron);
    const pesosTxt = W[a]
      .map((w, k) => `${CLASES[k]}: ${w > 0 ? "+" : ""}${w}`)
      .join(" · ");
    $("detalle").innerHTML =
      `<b>Unidad A${a + 1}</b> — recibe ${ENTRADAS_POR_A} conexiones fijas de la retina.<br>` +
      `Con el patrón actual: ${det.pos + det.neg} entradas activas (${det.pos} suman +, ${det.neg} restan −) → <b>suma = ${det.suma}</b>, umbral = ${UMBRAL_A} → ` +
      (det.activa
        ? `<span class="ok">SE ENCENDIÓ</span>`
        : `<span class="mal">no se encendió</span>`) +
      `<br>Pesos hacia las respuestas → ${pesosTxt}` +
      `<br><i>Para girar estas perillas a mano, usa el botón «Ajustar potenciómetros» que está bajo las unidades A.</i>`;
    dibujarEstatico();
  }
  aDOM.forEach((d, a) => d.addEventListener("click", () => mostrarDetalleA(a)));

  function reflejarForward(f) {
    ultimoForward = f;
    const correcta = claseDelPatron(patron); // -1: figura sin referencia (dibujada o cargada)
    const esFalla = correcta >= 0 && !f.empate && correcta !== f.pred;
    aDOM.forEach((d, a) => d.classList.toggle("activa", !!f.aAct[a]));
    const maxAbs = Math.max(1, ...f.rSumas.map((v) => Math.abs(v)));
    rDOM.forEach((d, k) => {
      d.querySelector(".suma").textContent = "suma: " + f.rSumas[k];
      d.querySelector(".barra i").style.width =
        Math.round((Math.abs(f.rSumas[k]) / maxAbs) * 100) + "%";
      d.querySelector(".bit").textContent =
        !f.empate && f.pred === k ? "1" : "0";
      d.classList.toggle("ganadora", !f.empate && f.pred === k && !esFalla);
      d.classList.toggle("erronea", !f.empate && f.pred === k && esFalla);
      d.classList.toggle("empate", !!f.empate);
    });
  }

  // El viaje completo de la señal para un patrón p con su forward f ya calculado:
  // pulso en la retina, viaje S -> A, encendido de las A y viaje A -> R.
  // rapido = versión breve, para verla en cada presentación del entrenamiento automático.
  async function animarViaje(p, f, rapido) {
    const d = rapido
      ? { pulso: 260, sa: 380, espera: 160, ar: 320 }
      : { pulso: 650, sa: 1000, espera: 450, ar: 850 };
    // Durante el viaje se ocultan las líneas de reposo A -> R (los pesos acumulados):
    // en cada propagación solo se ven las líneas que llevan señal en ese momento.
    // Se guarda el estado anterior de la bandera: si un entrenamiento completo está
    // en curso, las líneas de reposo no reaparecen entre presentación y presentación.
    const enViajePrevio = enViaje;
    enViaje = true;
    dibujarEstatico(); // las líneas de reposo se retiran desde el primer instante
    try {
      // Fase 1: pulso en las fotoceldas encendidas
      celdasDOM.forEach((dd, i) => dd.classList.toggle("pulso", !!p[i]));
      await dormir(d.pulso);
      celdasDOM.forEach((dd) => dd.classList.remove("pulso"));
      // Fase 2: viaje retina -> A (solo por conexiones con señal)
      const segSA = [];
      for (let a = 0; a < N_A; a++) {
        const destino = centro(aDOM[a]);
        for (const { celda, signo } of CONEX[a])
          if (p[celda]) {
            const o = centro(celdasDOM[celda]);
            segSA.push({
              x1: o.x,
              y1: o.y,
              x2: destino.x,
              y2: destino.y,
              color: signo > 0 ? "rgba(165,127,44,A)" : "rgba(226,87,76,A)",
            });
          }
      }
      await animarSegmentos(segSA, d.sa);
      // Fase 3: se encienden las A que superaron el umbral
      aDOM.forEach((dd, a) => dd.classList.toggle("activa", !!f.aAct[a]));
      await dormir(d.espera);
      // Fase 4: viaje A -> R (solo desde las A encendidas)
      const segAR = [];
      for (let a = 0; a < N_A; a++)
        if (f.aAct[a])
          for (let k = 0; k < 4; k++) {
            const o = bordeDer(aDOM[a]),
              dd = bordeIzq(rDOM[k]);
            const w = W[a][k];
            segAR.push({
              x1: o.x,
              y1: o.y,
              x2: dd.x,
              y2: dd.y,
              color:
                w > 0
                  ? "rgba(31,90,87,A)"
                  : w < 0
                    ? "rgba(226,87,76,A)"
                    : "rgba(140,140,140,A)",
            });
          }
      await animarSegmentos(segAR, d.ar);
      // La respuesta R se pinta en cuanto llegan los votos: sumas, barras y ganadora.
      reflejarForward(f);
    } finally {
      enViaje = enViajePrevio;
      dibujarEstatico();
    }
  }

  async function verSenal() {
    if (animando) return;
    if (contar() === 0) {
      mostrarAviso(
        `⚠️ <b>No puedes iniciar el viaje todavía:</b> primero elige una figura con los botones (Triángulo, Círculo, Cuadrado o Letra T), dibújala en la retina o carga una imagen.`,
      );
      return;
    }
    if (W.every((fila) => fila.every((v) => v === 0))) {
      mostrarAviso(
        `⚠️ <b>No puedes iniciar el viaje todavía:</b> las 96 perillas están en cero y la máquina empataría en todo — no serviría de nada. Primero entrénala (entrenamiento automático), precarga los pesos entrenados o ajusta algunas perillas a mano.`,
      );
      return;
    }
    limpiarResultados(); // fuera las marcas de la prueba anterior: esta empieza en limpio
    animando = true;
    document.querySelectorAll("button").forEach((b) => (b.disabled = true));
    const f = forward(patron);
    const nAct = f.aAct.reduce((s, v) => s + v, 0);
    try {
      await animarViaje(patron, f, false);
    } finally {
      // el resultado de ESTA prueba se pinta siempre, aunque la animación se interrumpa
      reflejarForward(f);
      $("resultado").innerHTML = f.empate
        ? nAct === 0
          ? `No se encendió <b>ninguna</b> unidad A: la figura no alcanzó a activar la red, así que todas las respuestas quedan en 0 y ninguna se pinta.`
          : `Se encendieron <b>${nAct}</b> unidades A, pero las respuestas empataron en ${f.rSumas[0]}: <b>la máquina aún no sabe distinguir</b> (perillas en cero o demasiado parejas).`
        : `Se encendieron <b>${nAct}</b> unidades A. La máquina responde: <b>${CLASES[f.pred]}</b>.`;
      registrar("Evaluación", {
        foto: contar(),
        ua: nAct,
        maquina: f.empate ? "— (empate)" : CLASES[f.pred],
        detalle: f.empate
          ? `Viaje de la señal: empate en ${f.rSumas[0]}, la máquina aún no sabe`
          : `Viaje de la señal completo; sumas R: ${f.rSumas.join(", ")}`,
      });
      mostrarVeredicto(f); // la ventanita emergente: 🏆 acierta · 💀 falla · ⚖️ empata
      ultimoViaje = { p: patron.slice(), f, W: W.map((fila) => fila.slice()) }; // el recorrido queda fijo
      if (selA >= 0) mostrarDetalleA(selA);
      dibujarEstatico();
      animando = false;
      document.querySelectorAll("button").forEach((b) => (b.disabled = false));
    }
  }

  $("btnSenal").addEventListener("click", verSenal);

  // Entrenamiento automático con viaje visible en cada presentación. El mismo botón
  // sirve para detenerlo: la máquina se queda con lo aprendido hasta ese momento.
  let autoCorriendo = false,
    detenerAuto = false;
  $("btnAuto").addEventListener("click", async () => {
    if (autoCorriendo) {
      detenerAuto = true;
      $("btnAuto").textContent = "Deteniendo…";
      return;
    }
    if (animando) return;
    autoCorriendo = true;
    detenerAuto = false;
    animando = true;
    document.querySelectorAll("button").forEach((b) => (b.disabled = true));
    const btnAuto = $("btnAuto");
    btnAuto.disabled = false;
    btnAuto.textContent = "■ Detener entrenamiento";
    const previo = { p: patron, nombre: nombreFigura };
    let rondas = 0,
      errores = -1,
      pasosTotal = 0,
      completado = false;
    try {
      enViaje = true; // durante todo el entrenamiento, sin líneas de reposo entre ciclos
      W = pesosAleatorios();
      sincronizarPerillas();
      log(
        "Entrenamiento automático: esta vez las perillas arrancan <b>al azar</b> (entre −2 y +2), como si alguien las hubiera dejado movidas — la máquina también tendrá que corregir sus «prejuicios» iniciales. Mira cómo viaja la señal en cada presentación; si hay error, los motorcitos giran las perillas. Puedes detenerlo con el mismo botón.",
      );
      while (rondas < 60 && !detenerAuto) {
        rondas++;
        errores = 0;
        for (let k = 0; k < 4; k++) {
          if (detenerAuto) break;
          const p = PRESETS[k]();
          patron = p;
          nombreFigura = CLASES[k];
          pintarRetina();
          $("resultado").innerHTML =
            `Entrenando… ronda ${rondas} · presentando: <b>${CLASES[k]}</b>`;
          const f = forward(p); // la máquina evalúa con los pesos que tenga en ese momento
          await animarViaje(p, f, true); // ...y se VE el viaje completo de la señal
          reflejarForward(f);
          const rr = entrenarPaso(p, k); // si hubo error, el motorcito corrige
          pasosTotal++;
          if (!rr.acierto) errores++;
          sincronizarPerillas();
          registrar("Entrenamiento automático", {
            figura: CLASES[k],
            foto: p.reduce((s, v) => s + v, 0),
            ua: rr.aAct.reduce((s, v) => s + v, 0),
            maquina: rr.empate ? "— (empate)" : CLASES[rr.pred],
            correcta: CLASES[k],
            resultado: rr.acierto ? "Acierto" : "Error",
            detalle: `Ronda ${rondas}`,
          });
          await dormir(rr.acierto ? 200 : 480); // si corrigió, se alcanza a ver el giro de las perillas
        }
        if (detenerAuto) break;
        log(`Ronda ${rondas}: ${4 - errores}/4 figuras correctas.`);
        if (errores === 0) {
          completado = true;
          break;
        }
      }
      if (detenerAuto) {
        const n = evaluarClases().filter((e) => e.acierto).length;
        log(
          `<b>Entrenamiento detenido</b> en la ronda ${rondas}: la máquina se queda con lo aprendido hasta ahí (${n}/4 figuras correctas). No se agregó fila a la tabla de entrenamientos, porque no se completó.`,
        );
        registrar("Entrenamiento automático", {
          figura: "—",
          detalle: `Detenido por el usuario en la ronda ${rondas} (${n}/4 correctas)`,
        });
      } else {
        log(
          completado
            ? `<span class="ok">Entrenamiento completo en ${rondas} rondas</span>: las 4 figuras se clasifican bien. Ahora carga una imagen o dibuja una figura parecida y pulsa «Ver viajar la señal».`
            : `Se llegó al límite de 60 rondas sin clasificar todo (última ronda: ${4 - errores}/4).`,
        );
        registrar("Entrenamiento automático", {
          figura: "—",
          detalle: completado
            ? `Completado en ${rondas} rondas desde un inicio al azar: las 4 figuras se clasifican bien`
            : `Sin converger en 60 rondas desde un inicio al azar (${4 - errores}/4 en la última)`,
        });
        {
          const c = calidadActual();
          if (esMejorCalidad(c, mejorCalidad)) mejorCalidad = c;
        } // la marca a superar
        registrarEntrenamiento(
          "Automático",
          "—",
          rondas,
          pasosTotal,
          completado,
        );
      }
    } finally {
      // pase lo que pase, se restaura la figura del usuario y la pantalla se desbloquea
      patron = previo.p;
      nombreFigura = previo.nombre;
      pintarRetina();
      limpiarResultados(); // la figura restaurada queda sin evaluar hasta que se haga un viaje
      enViaje = false; // al terminar el entrenamiento, las líneas vuelven una sola vez
      if (selA >= 0) mostrarDetalleA(selA);
      dibujarEstatico();
      autoCorriendo = false;
      animando = false;
      btnAuto.textContent = "Entrenamiento automático (las 4 figuras)";
      document.querySelectorAll("button").forEach((b) => (b.disabled = false));
    }
  });

  $("btnPesos").addEventListener("click", () => {
    W = Array.from({ length: N_A }, () => [0, 0, 0, 0]);
    sincronizarPerillas();
    limpiarResultados();
    log(
      "Pesos A → R reiniciados a cero: todas las perillas volvieron al centro, la máquina está sin entrenar.",
    );
    registrar("Reinicio de pesos", {
      figura: "—",
      detalle: "Todas las perillas volvieron a cero",
    });
    if (selA >= 0) mostrarDetalleA(selA);
    dibujarEstatico();
  });

  // Ajuste aleatorio, ahora en la ventana principal junto a «Reiniciar pesos»:
  // revuelve las 96 perillas sin pasar por el panel de ajuste manual.
  $("btnAzar").addEventListener("click", () => {
    if (animando || autoCorriendo) return;
    ultimoViaje = null;
    W = pesosAleatorios();
    sincronizarPerillas();
    limpiarResultados(); // sin prueba no hay resultado pintado: el resultado se pinta al terminar un viaje
    if (selA >= 0) mostrarDetalleA(selA);
    log(
      "Ajuste aleatorio: las 96 perillas quedaron <b>al azar</b> (entre −2 y +2), como si alguien las hubiera girado a ciegas. Ojo: esto <b>no</b> es aprendizaje — son posiciones arbitrarias; la máquina acertará o fallará según la suerte de ese arranque.",
    );
    registrar("Ajuste aleatorio", {
      figura: nombreFigura,
      detalle:
        "Las 96 perillas se pusieron al azar (entre −2 y +2) desde la ventana principal",
    });
    revisarOptimoManual("ajuste aleatorio"); // si la suerte da con un óptimo, también se celebra y se guarda
  });

  // Precarga óptima: carga los pesos ya entrenados SIN recorrido — como el operador
  // que ajusta los potenciómetros según la tabla anotada de una sesión anterior
  // (el manual de la Mark I dedicaba una sección a resguardar la memoria así).
  // El usuario elige la figura y la prueba manualmente con «Ver viajar la señal».
  $("btnPrecarga").addEventListener("click", () => {
    if (animando || autoCorriendo) return;
    W = Array.from({ length: N_A }, () => [0, 0, 0, 0]);
    const r = entrenamientoAutomatico(); // el entrenamiento completo desde cero, al instante
    ultimoViaje = null;
    sincronizarPerillas();
    limpiarResultados(); // sin prueba no hay resultado pintado
    const margenes = CLASES.map((nom, k) => {
      const f = forward(PRESETS[k]());
      const orden = [...f.rSumas].sort((x, y) => y - x);
      return `${nom} gana por ${orden[0] - orden[1]}`;
    }).join(" · ");
    log(
      r.ok
        ? `<b>Pesos entrenados cargados</b> al instante, sin recorrido: son el resultado de un entrenamiento completo de ${r.rondas} rondas desde cero, como ajustar las perillas según la tabla anotada de una sesión anterior. ${margenes}. Ahora elige la figura que quieras y pulsa «Ver viajar la señal» para probarla.`
        : `La precarga no convergió en 60 rondas (quedó en ${evaluarClases().filter((e) => e.acierto).length}/4 figuras correctas).`,
    );
    registrar("Precarga de pesos entrenados", {
      figura: "—",
      detalle: r.ok
        ? `Carga instantánea de los pesos entrenados (entrenamiento de ${r.rondas} rondas desde cero). Márgenes: ${margenes}`
        : "Sin converger en 60 rondas",
    });
    {
      const c = calidadActual();
      if (esMejorCalidad(c, mejorCalidad)) mejorCalidad = c;
    } // la marca a superar
    if (r.ok)
      registrarEntrenamiento("Precarga", "—", r.rondas, r.rondas * 4, r.ok);
    if (selA >= 0) mostrarDetalleA(selA);
    dibujarEstatico();
  });

  // Guardar la bitácora completa de la sesión en CSV (con el estado final de los potenciómetros)
  $("btnCSV").addEventListener("click", () => {
    if (!registroEventos.length) {
      log("Todavía no hay eventos que guardar en esta sesión.");
      return;
    }
    const csv = construirCSV(registroEventos, W);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const ahora = new Date(),
      p2 = (n) => String(n).padStart(2, "0");
    const nombre = `bitacora_markI_${ahora.getFullYear()}-${p2(ahora.getMonth() + 1)}-${p2(ahora.getDate())}_${p2(ahora.getHours())}${p2(ahora.getMinutes())}.csv`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    log(
      `Bitácora guardada en <b>${nombre}</b>: ${registroEventos.length} eventos + el estado de los 96 potenciómetros.`,
    );
  });

  // Guardar la TABLA de entrenamientos: una fila por entrenamiento, todas las filas acumuladas
  $("btnCSVEntrenamientos").addEventListener("click", () => {
    if (!entrenamientos.length) {
      log(
        "Todavía no hay entrenamientos en la tabla: entrena con cualquiera de los tres botones y se agrega su fila.",
      );
      return;
    }
    const csv = construirCSVEntrenamientos(entrenamientos);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const ahora = new Date(),
      p2 = (n) => String(n).padStart(2, "0");
    const nombre = `entrenamientos_markI_${ahora.getFullYear()}-${p2(ahora.getMonth() + 1)}-${p2(ahora.getDate())}_${p2(ahora.getHours())}${p2(ahora.getMinutes())}.csv`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    log(
      `Tabla guardada en <b>${nombre}</b>: ${entrenamientos.length} filas (una por entrenamiento), con márgenes y los 96 pesos de cada corrida.`,
    );
  });

  $("btnBorrarEntrenamientos").addEventListener("click", () => {
    if (!entrenamientos.length) {
      log("La tabla de entrenamientos ya está vacía.");
      return;
    }
    if (
      !confirm(
        `¿Borrar el historial completo de entrenamientos (${entrenamientos.length} filas)? La bitácora de eventos no se toca.`,
      )
    )
      return;
    entrenamientos = [];
    guardarEntrenamientos();
    actualizarContadorEntrenamientos();
    log(
      "Historial de entrenamientos borrado: la tabla vuelve a empezar de cero.",
    );
  });

  /* ----- Pesos óptimos por ajuste manual fino -----
     La app lleva la «mejor marca» de calidad de la sesión (la suben los
     entrenamientos y los propios ajustes). Si un ajuste A MANO la supera y la
     máquina acierta las 4 figuras, es un nuevo peso óptimo: se celebra, se
     anota en la lista persistente y su CSV se descarga solo. */
  const CLAVE_OPTIMOS = "marki_optimos_v1";
  let optimos = [];
  try {
    optimos = JSON.parse(localStorage.getItem(CLAVE_OPTIMOS) || "[]");
  } catch (e) {
    optimos = [];
  }
  let mejorCalidad = calidadActual();
  function guardarOptimos() {
    try {
      localStorage.setItem(CLAVE_OPTIMOS, JSON.stringify(optimos));
    } catch (e) {}
  }
  function pintarContadorOptimos() {
    $("contadorOptimos").textContent = optimos.length;
  }
  function descargarOptimos() {
    const csv = construirCSVOptimos(optimos);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const ahora = new Date(),
      p2 = (n) => String(n).padStart(2, "0");
    const nombre = `optimos_markI_${ahora.getFullYear()}-${p2(ahora.getMonth() + 1)}-${p2(ahora.getDate())}_${p2(ahora.getHours())}${p2(ahora.getMinutes())}.csv`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return nombre;
  }
  function revisarOptimoManual(origen) {
    const c = calidadActual();
    if (!esMejorCalidad(c, mejorCalidad)) return;
    mejorCalidad = c; // la marca sube aunque aún no sea un óptimo completo
    if (c.aciertos < 4) return;
    const pesos = W.map((fila) => fila.slice());
    if (optimos.some((o) => JSON.stringify(o.pesos) === JSON.stringify(pesos)))
      return;
    optimos.push({
      t: Date.now(),
      origen,
      aciertos: c.aciertos,
      margenTotal: c.margenTotal,
      margenes: c.margenes,
      pesos,
    });
    guardarOptimos();
    pintarContadorOptimos();
    const nombre = descargarOptimos();
    $("resultado").innerHTML =
      `🎉 <b>¡Nuevo peso óptimo encontrado!</b> Con ${origen === "ajuste aleatorio" ? "el ajuste aleatorio (¡pura suerte!)" : `tu ajuste manual (${origen})`}, la máquina clasifica las 4 figuras con margen total <b>${c.margenTotal}</b> (márgenes: ${c.margenes.join(", ")}): mejor que su marca anterior. Quedó guardado como el óptimo núm. ${optimos.length} y su CSV se descargó solo (<b>${nombre}</b>).`;
    log(
      `🎉 <b>¡Nuevo peso óptimo encontrado!</b> (${origen}): las 4 figuras correctas con margen total ${c.margenTotal}. Guardado en la lista de óptimos y CSV descargado.`,
    );
    registrar("Nuevo peso óptimo", {
      figura: "—",
      detalle: `${origen}: 4/4 figuras, margen total ${c.margenTotal}; óptimo núm. ${optimos.length}`,
    });
  }
  $("btnCSVOptimos").addEventListener("click", () => {
    if (!optimos.length) {
      log(
        "Todavía no hay pesos óptimos encontrados que guardar: ajusta perillas a mano hasta superar la mejor marca con las 4 figuras correctas.",
      );
      return;
    }
    const nombre = descargarOptimos();
    log(
      `Lista de óptimos guardada en <b>${nombre}</b>: ${optimos.length} juego(s) de pesos, con sus márgenes y las 96 posiciones de cada uno.`,
    );
  });
  $("btnBorrarOptimos").addEventListener("click", () => {
    if (!optimos.length) {
      log("La lista de óptimos ya está vacía.");
      return;
    }
    if (
      !confirm(
        `¿Borrar los ${optimos.length} pesos óptimos encontrados? Esta acción no se puede deshacer.`,
      )
    )
      return;
    optimos = [];
    guardarOptimos();
    pintarContadorOptimos();
    mejorCalidad = calidadActual();
    log(
      "Lista de óptimos vaciada y mejor marca reiniciada a la calidad actual: el próximo ajuste manual que supere esa marca con las 4 figuras correctas contará como nuevo óptimo.",
    );
  });
  pintarContadorOptimos();

  /* ----- Leyendas emergentes (tooltips) de los botones especiales -----
     Se muestran solo mientras el mouse está encima (o el botón tiene el foco
     del teclado) y se quitan al salir, al hacer clic o al desplazar la página. */
  const tipFlotante = $("tipFlotante");
  function conectarTip(el) {
    if (!el || !el.dataset.tip) return;
    const mostrar = () => {
      tipFlotante.textContent = el.dataset.tip;
      tipFlotante.classList.add("visible");
      const r = el.getBoundingClientRect();
      tipFlotante.style.left =
        Math.max(8, Math.min(r.left, window.innerWidth - 316)) + "px";
      tipFlotante.style.top = r.bottom + 8 + "px";
    };
    const ocultar = () => tipFlotante.classList.remove("visible");
    el.addEventListener("mouseenter", mostrar);
    el.addEventListener("mouseleave", ocultar);
    el.addEventListener("click", ocultar);
    el.addEventListener("focus", mostrar);
    el.addEventListener("blur", ocultar);
  }
  conectarTip($("btnPrecarga"));
  conectarTip($("btnAzar"));
  window.addEventListener(
    "scroll",
    () => tipFlotante.classList.remove("visible"),
    { passive: true },
  );

  /* ----- Los pesos en valores: la tabla numérica de las 96 perillas -----
     Para revisar la memoria de la máquina sin ir perilla por perilla: se abre
     con «Ver pesos en valores» y se genera al momento, con los pesos actuales. */
  const modalValores = $("modalValores");
  function pintarValores() {
    const c = calidadActual();
    $("valoresResumen").innerHTML =
      `Calidad actual de la máquina: <b>${c.aciertos}/4 figuras correctas</b>, margen total <b>${c.margenTotal}</b> (márgenes: ${CLASES.map((n, k) => `${n} ${c.margenes[k]}`).join(" · ")}).`;
    let h = `<table class="valores"><thead><tr><th style="text-align:left">Unidad</th>${CLASES.map((n) => `<th>→ ${n}</th>`).join("")}</tr></thead><tbody>`;
    for (let a = 0; a < N_A; a++) {
      h +=
        `<tr><td class="unidad">A${a + 1}</td>` +
        W[a]
          .map(
            (v) =>
              `<td class="${v > 0 ? "vpos" : v < 0 ? "vneg" : "vcero"}">${v > 0 ? "+" + v : v}</td>`,
          )
          .join("") +
        "</tr>";
    }
    $("tablaValores").innerHTML = h + "</tbody></table>";
  }
  function abrirValores() {
    pintarValores();
    modalValores.classList.add("abierto");
    modalValores.setAttribute("aria-hidden", "false");
  }
  function cerrarValores() {
    modalValores.classList.remove("abierto");
    modalValores.setAttribute("aria-hidden", "true");
  }
  $("btnValores").addEventListener("click", () => {
    if (!animando && !autoCorriendo) abrirValores();
  });
  $("btnValoresModal").addEventListener("click", () => {
    cerrarModal();
    abrirValores();
  }); // desde el panel de perillas

  /* ----- Ventanita de veredicto al terminar «Ver viajar la señal» -----
     🏆 acierta · 💀 falla · ⚖️ empata · 🔍 sin referencia (figura dibujada o
     cargada: no hay respuesta correcta contra la cual calificar). Se quita
     sola a los pocos segundos, o con un clic. */
  const toastVeredicto = $("toastVeredicto");
  let toastTimer = null;
  function mostrarVeredicto(f) {
    const correcta = claseDelPatron(patron);
    const nAct = f.aAct.reduce((s, v) => s + v, 0);
    let clase, html;
    if (f.empate) {
      clase = "t-empate";
      html =
        nAct === 0
          ? `⚖️ <b>Empate total:</b> no se encendió ninguna unidad A y todas las respuestas quedaron en 0. La máquina no pudo ni empezar.`
          : `⚖️ <b>Empate en ${f.rSumas[0]}:</b> las 4 respuestas sumaron lo mismo. La máquina aún no sabe distinguir esta figura.`;
    } else if (correcta >= 0 && f.pred === correcta) {
      clase = "t-ok";
      html = `🏆 <b>¡Acierta!</b> La máquina respondió <b>${CLASES[f.pred]}</b> y la figura es <b>${CLASES[correcta]}</b>.`;
    } else if (correcta >= 0) {
      clase = "t-mal";
      html = `💀 <b>Falló.</b> La máquina respondió <b>${CLASES[f.pred]}</b>, pero la figura es <b>${CLASES[correcta]}</b> (su respuesta incorrecta va en rojo).`;
    } else {
      clase = "t-info";
      html = `🔍 La máquina responde: <b>${CLASES[f.pred]}</b>. Esta figura no es exactamente una de las 4 base, así que no hay respuesta correcta contra la cual calificarla.`;
    }
    toastVeredicto.className = "toast visible " + clase;
    toastVeredicto.innerHTML = html;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(ocultarVeredicto, 4200);
  }
  function ocultarVeredicto() {
    toastVeredicto.classList.remove("visible");
    clearTimeout(toastTimer);
  }
  toastVeredicto.addEventListener("click", ocultarVeredicto);
  // Aviso de validación: la misma ventanita, en amarillo, cuando algo falta para poder viajar
  function mostrarAviso(html) {
    toastVeredicto.className = "toast visible t-aviso";
    toastVeredicto.innerHTML = html;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(ocultarVeredicto, 5200);
  }
  $("btnCerrarValores").addEventListener("click", cerrarValores);
  modalValores.addEventListener("click", (e) => {
    if (e.target === modalValores) cerrarValores();
  });

  /* ----- Cargar patrón desde imagen: la foto o el dibujo se reduce a la rejilla -----
     La imagen se muestrea a 60 x 60 y cada celda se enciende si es oscura (la figura
     es la tinta sobre el papel); con «Invertir» se lee al revés. Después el patrón se
     normaliza solo: se recorta la figura, se centra y se ajusta a la escala de las
     figuras base. Al final se mide el parecido con las 4 y la máquina da su veredicto. */
  $("btnCargarImagen").addEventListener("click", () => {
    if (!animando) $("inputImagen").click();
  });
  $("inputImagen").addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || animando) return;
    const img = new Image();
    img.onload = () => {
      try {
        const RES = 60;
        const cv = document.createElement("canvas");
        cv.width = RES;
        cv.height = RES;
        const cx = cv.getContext("2d", { willReadFrequently: true });
        const lado = Math.min(img.naturalWidth, img.naturalHeight);
        cx.drawImage(
          img,
          (img.naturalWidth - lado) / 2,
          (img.naturalHeight - lado) / 2,
          lado,
          lado,
          0,
          0,
          RES,
          RES,
        );
        const datos = cx.getImageData(0, 0, RES, RES).data;
        const invertir = $("chkInvertir").checked;
        const bin = new Array(RES * RES).fill(0);
        for (let i = 0; i < RES * RES; i++) {
          const a = datos[i * 4 + 3] / 255;
          const lum =
            (0.299 * datos[i * 4] +
              0.587 * datos[i * 4 + 1] +
              0.114 * datos[i * 4 + 2]) *
              a +
            255 * (1 - a);
          let activa = lum < 128; // la figura es lo oscuro sobre fondo claro
          if (invertir) activa = !activa;
          bin[i] = activa ? 1 : 0;
        }
        const nuevo = normalizarPatron(bin, RES, RES); // recorta, centra y ajusta la escala solo
        const n = nuevo.reduce((s, v) => s + v, 0);
        if (n === 0 || n === N_CELDAS) {
          log(
            `La imagen «${file.name}» quedó ${n === 0 ? "vacía" : "completamente llena"} al convertirla: prueba marcando o desmarcando «Invertir», o con una imagen de más contraste.`,
          );
          return;
        }
        patron = nuevo;
        nombreFigura = "Imagen cargada";
        pintarRetina();
        const f = forward(patron);
        limpiarResultados(); // el veredicto va en el texto; el panel R solo se pinta tras un viaje
        const sims = similitudes(patron).sort((x, y) => y.valor - x.valor);
        const txtSims = sims
          .map((s) => `${s.clase} ${Math.round(s.valor * 100)} %`)
          .join(" · ");
        $("resultado").innerHTML =
          `Imagen convertida a la rejilla (recortada y centrada sola): <b>${n} fotoceldas encendidas</b>.<br>` +
          `Parecido con las figuras base: <b>${txtSims}</b>.<br>` +
          (f.empate
            ? `La máquina <b>aún no puede decidir</b> (empate en ${f.rSumas[0]}): entrénala primero con el entrenamiento automático.`
            : `Con sus pesos actuales, la máquina responde: <b>${CLASES[f.pred]}</b>. Pulsa «Ver viajar la señal» para ver el recorrido.` +
              (CLASES[f.pred] !== sims[0].clase
                ? `<br><i>Ojo: la máquina solo aprendió las figuras exactas de los botones; una versión real, con otro tamaño o trazo, puede confundirla. Era el punto débil histórico del perceptrón.</i>`
                : ``));
        log(
          `Patrón cargado desde imagen (<b>${file.name}</b>): ${n} fotoceldas encendidas. Parecido: ${txtSims}. La máquina responde: <b>${f.empate ? "— (empate)" : CLASES[f.pred]}</b>.`,
        );
        registrar("Carga de imagen", {
          figura: "Imagen cargada",
          foto: n,
          ua: f.aAct.reduce((s, v) => s + v, 0),
          maquina: f.empate ? "— (empate)" : CLASES[f.pred],
          detalle: `Archivo ${file.name}${invertir ? " (invertida)" : ""}; parecido: ${sims.map((s) => `${s.clase} ${Math.round(s.valor * 100)}%`).join(", ")}`,
        });
        if (selA >= 0) mostrarDetalleA(selA);
        dibujarEstatico();
      } finally {
        URL.revokeObjectURL(img.src);
      }
    };
    img.onerror = () =>
      log(`No se pudo leer «${file.name}»: prueba con un JPG o un PNG.`);
    img.src = URL.createObjectURL(file);
  });

  window.addEventListener("resize", dibujarEstatico);
  sincronizarPerillas();
  actualizarContadorEntrenamientos();
  pintarRetina();
  patron = PRESETS[0]();
  pintarRetina();
  log(
    "Figura cargada: <b>Triángulo</b>. Pulsa «Ver viajar la señal» para ver el recorrido, y luego entrena.",
  );
  registrar("Carga de figura", {
    foto: contar(),
    detalle: "Figura inicial al abrir el simulador",
  });
  /* ----- Cargar pesos desde un CSV de óptimos -----
     Acepta tanto los CSV exportados por esta app («optimos_markI_*.csv»)
     como el archivo externo «25_optimos_markI.csv»: localiza las columnas
     por su nombre («A1 → Triángulo» … «A24 → Letra T»), pregunta qué fila
     aplicar y deja los pesos en el panel de potenciómetros, listos para
     probarlos con «Ver viajar la señal». */
  const inputCSV = $("inputCSV");
  $("btnCargarCSV").addEventListener("click", () => {
    if (animando || autoCorriendo) return;
    inputCSV.click();
  });
  // Parser CSV mínimo, tolerante a comillas y comas dentro de comillas
  function parsearLineaCSV(linea) {
    const out = [];
    let cur = "",
      enComillas = false;
    for (let i = 0; i < linea.length; i++) {
      const ch = linea[i];
      if (enComillas) {
        if (ch === '"') {
          if (linea[i + 1] === '"') {
            cur += '"';
            i++;
          } else enComillas = false;
        } else cur += ch;
      } else {
        if (ch === '"') enComillas = true;
        else if (ch === ",") {
          out.push(cur);
          cur = "";
        } else cur += ch;
      }
    }
    out.push(cur);
    return out;
  }
  inputCSV.addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || animando || autoCorriendo) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const lineas = String(reader.result)
          .split(/\r?\n/)
          .filter((l) => l.trim());
        if (lineas.length < 2)
          throw new Error("El CSV está vacío o solo tiene encabezado.");
        const cols = parsearLineaCSV(lineas[0].replace(/^\uFEFF/, ""));
        // Localizar por nombre las 96 columnas de pesos
        const idxPesos = [];
        for (let a = 1; a <= N_A; a++)
          for (const clase of CLASES) {
            const i = cols.indexOf(`A${a} → ${clase}`);
            if (i < 0)
              throw new Error(
                `No se encontró la columna "A${a} → ${clase}". ¿Es un CSV de óptimos?`,
              );
            idxPesos.push(i);
          }
        const idxOrigen = cols.indexOf("Origen");
        const filas = lineas.slice(1).map(parsearLineaCSV);
        let idxFila = 0;
        if (filas.length > 1) {
          const lista = filas.map(
            (f, i) =>
              `${i + 1}: ${idxOrigen >= 0 ? f[idxOrigen] : "fila " + (i + 1)}`,
          );
          const sel = prompt(
            `El CSV tiene ${filas.length} filas. Escribe el número a cargar (1–${filas.length}):\n\n` +
              lista.slice(0, 30).join("\n") +
              (filas.length > 30 ? `\n… y ${filas.length - 30} más` : ""),
            "1",
          );
          if (sel === null) return;
          const n = parseInt(sel, 10);
          if (!Number.isFinite(n) || n < 1 || n > filas.length)
            throw new Error(`Número de fila inválido: "${sel}"`);
          idxFila = n - 1;
        }
        // Extraer los 96 pesos (con tope físico ±W_MAX por seguridad)
        const fila = filas[idxFila];
        const nuevos = [];
        for (let a = 0; a < N_A; a++) {
          const sub = [];
          for (let k = 0; k < 4; k++) {
            const v = parseInt(fila[idxPesos[a * 4 + k]], 10);
            if (!Number.isFinite(v))
              throw new Error(
                `Valor inválido en "${cols[idxPesos[a * 4 + k]]}" (fila ${idxFila + 1}).`,
              );
            sub.push(Math.max(-W_MAX, Math.min(W_MAX, v)));
          }
          nuevos.push(sub);
        }
        // Aplicar (mismo camino que los demás botones)
        W = nuevos;
        ultimoViaje = null;
        sincronizarPerillas();
        limpiarResultados();
        if (selA >= 0) mostrarDetalleA(selA);
        dibujarEstatico();
        // Actualizar la mejor marca si este CSV la supera (sin añadirlo a la lista de óptimos: ya está en el archivo)
        const c = calidadActual();
        if (esMejorCalidad(c, mejorCalidad)) mejorCalidad = c;
        const origen = idxOrigen >= 0 ? fila[idxOrigen] : "desconocido";
        $("resultado").innerHTML =
          `📂 <b>Pesos cargados desde CSV</b> (fila ${idxFila + 1}/${filas.length}, origen: «${origen}»). ` +
          `Calidad: <b>${c.aciertos}/4</b> figuras correctas, margen total <b>${c.margenTotal}</b>. ` +
          `Elige una figura y pulsa «Ver viajar la señal» para probarlos.`;
        log(
          `📂 <b>Pesos cargados desde CSV</b> («${file.name}», fila ${idxFila + 1}/${filas.length}, origen «${origen}»): ${c.aciertos}/4 figuras, margen total ${c.margenTotal}.`,
        );
        if (typeof extPostCargaCSV === "function")
          extPostCargaCSV({
            filas,
            cols,
            idxPesos,
            idxOrigen,
            idxFila,
            nombreArchivo: file.name,
            calidad: c,
          });
        registrar("Carga de pesos desde CSV", {
          figura: "—",
          detalle: `Archivo ${file.name}, fila ${idxFila + 1}/${filas.length}; origen: ${origen}; calidad ${c.aciertos}/4, margen ${c.margenTotal}`,
        });
      } catch (err) {
        log(`❌ Error al cargar el CSV: ${err.message}`);
        alert("Error al cargar el CSV:\n\n" + err.message);
      }
    };
    reader.onerror = () => log(`❌ No se pudo leer «${file.name}».`);
    reader.readAsText(file, "utf-8");
  });
  conectarTip($("btnCargarCSV"));
  /* ===== EXTENSIÓN: comparador · navegación · gráfica · guardar estado ===== */
  const extModalComparador = $("extModalComparador");
  const extModalGrafica = $("extModalGrafica");
  let csvCargado = { nombre: "", filas: [], idxActual: 0 };
  let WReferencia = null;
  let nomRef = "";

  // Se llama UNA vez al cargar un CSV (desde el listener original).
  function extPostCargaCSV(info) {
    const { filas, cols, idxPesos, idxOrigen, idxFila, nombreArchivo } = info;
    const margenCols = CLASES.map((c) => cols.indexOf(`Margen → ${c}`));
    const estructuradas = filas.map((raw, i) => {
      const pesos = [];
      for (let a = 0; a < N_A; a++) {
        const sub = [];
        for (let k = 0; k < 4; k++) {
          const v = parseInt(raw[idxPesos[a * 4 + k]], 10);
          sub.push(
            Number.isFinite(v) ? Math.max(-W_MAX, Math.min(W_MAX, v)) : 0,
          );
        }
        pesos.push(sub);
      }
      const margenes = margenCols.map((ci) =>
        ci >= 0 ? parseFloat(raw[ci]) || 0 : 0,
      );
      return {
        idx: i,
        origen: idxOrigen >= 0 ? raw[idxOrigen] : `Fila ${i + 1}`,
        pesos,
        margenes,
        margenTotal: margenes.reduce((s, v) => s + v, 0),
      };
    });
    csvCargado = {
      nombre: nombreArchivo,
      filas: estructuradas,
      idxActual: idxFila,
    };
    WReferencia = estructuradas[idxFila].pesos.map((f) => [...f]);
    nomRef = `«${nombreArchivo}» fila ${idxFila + 1}`;
    extActualizarIndicador();
    extHabilitarBotones(true);
    log(
      `📊 CSV «${nombreArchivo}» registrado: referencia «${nomRef}». Ya puedes usar «📊 Comparar» y «📈 Ver márgenes».`,
    );
  }

  function extHabilitarBotones(on) {
    $("extBtnComparar").disabled = !on;
    $("extBtnGrafica").disabled = !on;
    $("extNavOptimos").style.display = on ? "flex" : "none";
  }

  function extActualizarIndicador() {
    if (!csvCargado.filas.length) {
      $("extIndicadorOptimo").textContent = "—";
      $("extOrigenOptimo").textContent = "";
      return;
    }
    const f = csvCargado.filas[csvCargado.idxActual];
    $("extIndicadorOptimo").textContent =
      `${csvCargado.idxActual + 1}/${csvCargado.filas.length}`;
    $("extOrigenOptimo").textContent = `· ${f.origen}`;
  }

  function extCargarFila(idx) {
    if (!csvCargado.filas.length) return;
    const n = csvCargado.filas.length;
    idx = ((idx % n) + n) % n;
    csvCargado.idxActual = idx;
    W = csvCargado.filas[idx].pesos.map((f) => [...f]);
    ultimoViaje = null;
    sincronizarPerillas();
    limpiarResultados();
    if (selA >= 0) mostrarDetalleA(selA);
    dibujarEstatico();
    const c = calidadActual();
    if (esMejorCalidad(c, mejorCalidad)) mejorCalidad = c;
    $("resultado").innerHTML =
      `🔄 <b>Óptimo ${idx + 1}/${n}</b> · origen: «${csvCargado.filas[idx].origen}». Calidad: <b>${c.aciertos}/4</b>, margen total <b>${c.margenTotal}</b>. Pulsa «▶ Ver viajar la señal» para probarlo.`;
    extActualizarIndicador();
  }

  /* ----- 📊 Comparador ----- */
  function extAbrirComparador() {
    if (!WReferencia) {
      log("⚠️ No hay referencia: carga primero un CSV de óptimos.");
      return;
    }
    let cambiadas = 0,
      iguales = 0,
      sumaCambios = 0;
    let html = `<table class="valores"><thead><tr><th style="text-align:left">Unidad</th>${CLASES.map((n) => `<th>Δ → ${n}</th>`).join("")}</tr></thead><tbody>`;
    for (let a = 0; a < N_A; a++) {
      html += `<tr><td class="unidad">A${a + 1}</td>`;
      for (let k = 0; k < 4; k++) {
        const diff = W[a][k] - WReferencia[a][k];
        if (diff === 0) iguales++;
        else {
          cambiadas++;
          sumaCambios += Math.abs(diff);
        }
        const clase = diff === 0 ? "vcero" : diff > 0 ? "vpos" : "vneg";
        html += `<td class="${clase}">${diff === 0 ? "·" : (diff > 0 ? "+" : "") + diff}</td>`;
      }
      html += "</tr>";
    }
    html += "</tbody></table>";
    $("extComparadorTabla").innerHTML = html;
    $("extComparadorResumen").innerHTML =
      `Comparando con <b>${nomRef}</b> · <b>${cambiadas}</b> perillas cambiadas, <b>${iguales}</b> sin cambios · suma de |Δ| = <b>${sumaCambios}</b>.${cambiadas === 0 ? "<br>✅ Los pesos actuales son idénticos a la referencia." : ""}`;
    extModalComparador.classList.add("abierto");
    extModalComparador.setAttribute("aria-hidden", "false");
  }
  function extCerrarComparador() {
    extModalComparador.classList.remove("abierto");
    extModalComparador.setAttribute("aria-hidden", "true");
  }
  function extTomarComoReferencia() {
    WReferencia = W.map((f) => [...f]);
    nomRef = `Pesos actuales (${new Date().toLocaleTimeString()})`;
    log(`📊 Nueva referencia: ${nomRef}.`);
    extCerrarComparador();
  }

  /* ----- 📈 Gráfica de márgenes ----- */
  function extAbrirGrafica() {
    if (!csvCargado.filas.length) {
      log("⚠️ No hay CSV cargado: usa «📂 Cargar pesos desde CSV» primero.");
      return;
    }
    const filas = csvCargado.filas;
    const colores = ["#a57f2c", "#1f5a57", "#611232", "#e2574c"];
    let maxM = 1,
      minM = 0;
    for (const f of filas)
      for (const m of f.margenes) {
        if (m > maxM) maxM = m;
        if (m < minM) minM = m;
      }
    const rango = maxM - minM || 1;
    const Wsvg = Math.max(560, 80 + filas.length * 44);
    const H = 280,
      padTop = 24,
      padBot = 56,
      padLeft = 50,
      padRight = 20;
    const altoPlot = H - padTop - padBot;
    const anchoBarra = 7,
      gapBarra = 1,
      gapGrupo = 10;
    const yPara = (v) => padTop + altoPlot * (1 - (v - minM) / rango);
    const y0 = yPara(0);

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wsvg}" height="${H}" style="background:#fbfaf7;border-radius:8px;display:block">`;
    for (let g = 0; g <= 4; g++) {
      const v = minM + (rango * g) / 4;
      const y = yPara(v);
      svg += `<line x1="${padLeft}" y1="${y}" x2="${Wsvg - padRight}" y2="${y}" stroke="#eee"/>`;
      svg += `<text x="${padLeft - 6}" y="${y + 4}" font-size="10" text-anchor="end" fill="#666">${v.toFixed(0)}</text>`;
    }
    svg += `<line x1="${padLeft}" y1="${y0}" x2="${Wsvg - padRight}" y2="${y0}" stroke="#888"/>`;
    filas.forEach((f, i) => {
      const xGrupo =
        padLeft + 20 + i * (4 * (anchoBarra + gapBarra) + gapGrupo) + 8;
      for (let k = 0; k < 4; k++) {
        const v = f.margenes[k];
        const yv = yPara(v);
        const y1 = Math.min(y0, yv),
          h = Math.max(1, Math.abs(y0 - yv));
        const x = xGrupo + k * (anchoBarra + gapBarra);
        svg += `<rect x="${x}" y="${y1}" width="${anchoBarra}" height="${h}" fill="${colores[k]}" opacity="0.85"><title>Óptimo ${i + 1} · ${CLASES[k]}: ${v}</title></rect>`;
      }
      const xC =
        xGrupo + (4 * (anchoBarra + gapBarra) + gapGrupo) / 2 - gapGrupo / 2;
      svg += `<text x="${xC}" y="${H - padBot + 14}" font-size="9" text-anchor="middle" fill="#555">${i + 1}</text>`;
    });
    CLASES.forEach((n, k) => {
      const x = padLeft + k * 110,
        y = H - 14;
      svg += `<rect x="${x}" y="${y - 8}" width="10" height="10" fill="${colores[k]}"/>`;
      svg += `<text x="${x + 14}" y="${y}" font-size="11" fill="#333">${n}</text>`;
    });
    svg += "</svg>";
    $("extGraficaContenedor").innerHTML = svg;
    extModalGrafica.classList.add("abierto");
    extModalGrafica.setAttribute("aria-hidden", "false");
  }
  function extCerrarGrafica() {
    extModalGrafica.classList.remove("abierto");
    extModalGrafica.setAttribute("aria-hidden", "true");
  }

  /* ----- 💾 Guardar estado actual ----- */
  function extGuardarEstado() {
    const c = calidadActual();
    const fila = {
      t: new Date(),
      origen: "Estado actual (instantánea manual)",
      aciertos: c.aciertos,
      margenTotal: c.margenTotal,
      margenes: c.margenes,
      pesos: W.map((f) => [...f]),
    };
    const csv = construirCSVOptimos([fila]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const ahora = new Date(),
      p2 = (n) => String(n).padStart(2, "0");
    const nombre = `estado_markI_${ahora.getFullYear()}-${p2(ahora.getMonth() + 1)}-${p2(ahora.getDate())}_${p2(ahora.getHours())}${p2(ahora.getMinutes())}.csv`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    log(
      `💾 Estado actual guardado en <b>${nombre}</b>: ${c.aciertos}/4 figuras, margen total ${c.margenTotal}.`,
    );
    registrar("Guardar estado actual", {
      figura: "—",
      detalle: `Instantánea manual a ${nombre}: ${c.aciertos}/4, margen ${c.margenTotal}`,
    });
  }

  /* ----- Listeners ----- */
  $("extBtnComparar").addEventListener("click", () => {
    if (!animando && !autoCorriendo) extAbrirComparador();
  });
  $("extBtnGrafica").addEventListener("click", () => {
    if (!animando && !autoCorriendo) extAbrirGrafica();
  });
  $("extBtnGuardarEstado").addEventListener("click", () => {
    if (!animando && !autoCorriendo) extGuardarEstado();
  });
  $("extBtnOptimoPrev").addEventListener("click", () => {
    if (!animando && !autoCorriendo) extCargarFila(csvCargado.idxActual - 1);
  });
  $("extBtnOptimoNext").addEventListener("click", () => {
    if (!animando && !autoCorriendo) extCargarFila(csvCargado.idxActual + 1);
  });
  $("extBtnCerrarComp").addEventListener("click", extCerrarComparador);
  $("extBtnCerrarComp2").addEventListener("click", extCerrarComparador);
  extModalComparador.addEventListener("click", (e) => {
    if (e.target === extModalComparador) extCerrarComparador();
  });
  $("extBtnTomarRef").addEventListener("click", extTomarComoReferencia);
  $("extBtnCerrarGraf").addEventListener("click", extCerrarGrafica);
  $("extBtnCerrarGraf2").addEventListener("click", extCerrarGrafica);
  extModalGrafica.addEventListener("click", (e) => {
    if (e.target === extModalGrafica) extCerrarGrafica();
  });
  conectarTip($("extBtnComparar"));
  conectarTip($("extBtnGrafica"));
  conectarTip($("extBtnGuardarEstado"));
  extHabilitarBotones(false);
  extActualizarIndicador();
  setTimeout(dibujarEstatico, 60);
  // Solo para depuración: expone W a window para inspeccionarla desde la consola
  window.__markI_W = () => W;
}
