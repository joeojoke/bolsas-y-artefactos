/* Bolsas y Artefactos — sitio nuevo
   Todo el sitio vive en esta página; las "páginas" cambian según la dirección (#/catalogo, #/producto/...). */
(() => {
  "use strict";
  const C = window.CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const main = $("#contenido");

  // ---------- Grupos de productos (ordenan las 67 categorías de WordPress) ----------
  const FAMILIAS = [
    { id: "bolsas-papel", nombre: "Bolsas de papel", corto: "Bolsas de papel", desc: "Kraft, con asa, fondo cuadrado y fondo plano", cats: [117, 118, 119, 120, 121, 122, 123, 177, 32, 70, 56, 33, 42, 77, 47] },
    { id: "pouches", nombre: "Pouches y bolsas de película", corto: "Pouches", desc: "Stand up, con ventana, alto vacío, metalizados", cats: [127, 30, 316, 300, 131, 219, 220, 128, 129, 318, 345] },
    { id: "cafe", nombre: "Bolsas para café", corto: "Bolsas para café", desc: "Laminadas con válvula", cats: [11, 358] },
    { id: "comida", nombre: "Contenedores para comida", corto: "Contenedores", desc: "Bandejas, cajas almeja y platos", cats: [190, 272, 166, 186, 269, 271] },
    { id: "hornear", nombre: "Hojas y papel para hornear", corto: "Papel para hornear", desc: "Antigrasa, siliconado, encerado y separadores", cats: [124, 101, 109, 107, 184, 104, 353, 95, 98, 125, 133, 92] },
    { id: "sacos", nombre: "Sacos de papel", corto: "Sacos", desc: "Para carga pesada", cats: [81] },
    { id: "carbon", nombre: "Bolsas para carbón", corto: "Bolsas para carbón", desc: "Varias medidas", cats: [13, 63, 61, 66, 68, 69, 62, 67] },
  ];
  // Usos: lo que el cliente quiere empacar
  const USOS = [
    { id: "restaurant", nombre: "Restaurante y comida para llevar", cats: [8, 275, 22, 20], etiquetas: ["restaurant"] },
    { id: "panaderia", nombre: "Panadería y galletas", cats: [15, 158, 19], etiquetas: ["bolsa panaderia", "bolsa para pan"] },
    { id: "cafe", nombre: "Café", cats: [11, 358], etiquetas: ["bolsa para cafe"] },
    { id: "regalo", nombre: "Regalos y boutique", cats: [], etiquetas: ["bolsa para regalos", "bolsa joyeria"] },
    { id: "abarrotes", nombre: "Abarrotes", cats: [12], etiquetas: ["bolsa abarrotes"] },
    { id: "botanas", nombre: "Botanas y snacks", cats: [14, 21, 22], etiquetas: ["bolsa para chicharron", "bolsa para palomitas"] },
    { id: "ventana", nombre: "Con ventana (se ve el producto)", cats: [10, 121, 42, 316, 129, 318, 158], etiquetas: ["bolsa con ventana"] },
    { id: "licores", nombre: "Vinos y licores", cats: [], etiquetas: ["bolsa licorera"] },
    { id: "carbon", nombre: "Carbón", cats: [13, 63], etiquetas: ["bolsa para carbon"] },
  ];
  const SINONIMOS = {
    pan: ["panaderia", "pan"], panaderia: ["pan"], comida: ["restaurant", "contenedor", "bandeja", "almeja"],
    llevar: ["restaurant", "contenedor", "almeja"], regalo: ["regalos", "asa"], regalos: ["asa"],
    pouch: ["pelicula", "stand"], pouches: ["pelicula", "stand"], doypack: ["stand"], standup: ["stand"],
    cafe: ["cafe", "valvula"], kraft: ["kraft"], cubiertos: ["cubiertos"], caja: ["almeja", "contenedor"],
    papel: ["papel"], hornear: ["hornear", "siliconado", "antigrasa"], vino: ["licorera", "vino"],
  };

  // ---------- Utilidades ----------
  const norm = (s) => (s || "").toString().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/["″”]/g, " pulgadas ").replace(/(\d)\s*[x×]\s*(?=\d)/g, "$1x").replace(/[^a-z0-9.x/ ]+/g, " ").replace(/\s+/g, " ").trim();
  const esc = (s) => (s ?? "").toString().replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pesos = (centavos, dec = 2) => "$" + (centavos / 100).toLocaleString("es-MX", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const img = (ruta) => (ruta ? (/^https?:/.test(ruta) ? ruta : C.tienda + ruta) : "img/icono.svg");
  const conIva = (c) => Math.round(c * (1 + C.iva));
  const waLink = (texto) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`;
  const tituloBonito = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());

  let DATOS = null, CATS = {}, PRODUCTOS = [], POR_SLUG = {}, MARCAS = {};

  // ---------- Carrito (se guarda en este navegador) ----------
  const carrito = {
    leer() { try { return JSON.parse(localStorage.getItem("bya_carrito") || "[]"); } catch { return []; } },
    guardar(items) { try { localStorage.setItem("bya_carrito", JSON.stringify(items)); } catch {} actualizarGlobo(); },
    agregar(pid, vid, qty) {
      const items = this.leer();
      const k = items.find((i) => i.pid === pid && i.vid === vid);
      if (k) k.qty += qty; else items.push({ pid, vid, qty });
      this.guardar(items);
    },
    cambiar(idx, qty) { const items = this.leer(); if (qty <= 0) items.splice(idx, 1); else items[idx].qty = qty; this.guardar(items); },
    vaciar() { this.guardar([]); },
  };
  function actualizarGlobo() {
    const n = carrito.leer().reduce((a, i) => a + i.qty, 0);
    const g = $("#globo-carrito");
    g.hidden = n === 0; g.textContent = n;
  }

  // ---------- Preparar datos ----------
  function piezasDe(producto, variante) {
    const op = producto.opciones.find((o) => /presentacion|unidades|paquete|piezas/i.test(o.clave + " " + o.nombre));
    if (op && variante) {
      const val = variante.attrs[op.clave];
      const v = op.valores.find((x) => x.slug === val);
      const txt = ((v && v.nombre) || val || "").toLowerCase();
      const n = parseInt(txt.replace(/[^\d]/g, ""), 10) * (/millar/.test(txt) ? 1000 : 1);
      if (n > 0) return n;
    }
    const m = /(\d[\d,]*)\s*(piezas|pzs|pz|unidades)/i.exec(producto.nombre + " " + producto.resumen);
    return m ? parseInt(m[1].replace(/,/g, ""), 10) : 0;
  }
  // ---------- Medidas: se leen del nombre o la descripción ("Tamaño 100mm x 175mm, ancho x alto") ----------
  const RE_MEDIDA = /(\d+(?:[.,]\d+)?)\s*(mm|cm)?\s*[x×X*]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm)?(?:\s*[x×X*]\s*(\d+(?:[.,]\d+)?))?\s*(mm|cm|pulgadas|pulg|["″])?/i;
  const RE_UNA = /(?:tama[nñ]o|di[aá]metro|ancho(?: del rollo)?)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|pulgadas|["″])/i;
  let MEDIDAS_EXTRA = {};
  function medidasDe(p) {
    const lineas = (p.resumen || "").split("\n");
    const desc = (p.descripcion || "").split("\n");
    const extra = MEDIDAS_EXTRA[p.slug] ? [MEDIDAS_EXTRA[p.slug]] : [];
    const candidatos = [
      ...extra,
      ...lineas.filter((l) => /tama|medida|[áa]rea|\(\d/i.test(l)),
      p.nombre,
      ...lineas,
      ...desc.filter((l) => /tama|medida|[áa]rea/i.test(l)),
    ];
    for (const linea of candidatos) {
      const m = RE_MEDIDA.exec(linea);
      if (!m) continue;
      let nums = [m[1], m[3], m[5]].filter(Boolean).map((x) => parseFloat(x.replace(",", ".")));
      const despues = linea.slice(m.index + m[0].length, m.index + m[0].length + 6);
      let unidad = (m[6] || m[4] || m[2] || (/^\s*(mm|cm)/i.exec(despues) || [])[1] || "").toLowerCase();
      if (!unidad) unidad = /pulgada/i.test(linea) ? "in" : Math.max(...nums) > 60 ? "mm" : "cm";
      if (/pulg|["″]/.test(unidad)) unidad = "in";
      if (unidad === "mm" && Math.max(...nums) < 50) unidad = "cm"; // dato mal capturado
      const aCm = { mm: 0.1, cm: 1, in: 2.54 }[unidad];
      nums = nums.map((n) => Math.round(n * aCm * 10) / 10);
      let nombres;
      const altura = /altura\s*(\d+(?:[.,]\d+)?)\s*cm/i.exec(p.resumen || "");
      if (nums.length === 2 && altura) { nums.push(parseFloat(altura[1].replace(",", "."))); nombres = ["Largo", "Ancho", "Alto"]; }
      else if (nums.length === 3 && /ancho\s*x\s*alto\s*x\s*(fondo|fuelle)/i.test(linea)) nombres = ["Ancho", "Alto", "Fondo"];
      else if (nums.length === 3 && p.familias.includes("comida")) nombres = ["Largo", "Ancho", "Alto"];
      else if (nums.length === 3) nombres = ["Ancho", "Fuelle", "Alto"];
      else if (p.familias.includes("hornear") || p.familias.includes("comida")) nombres = ["Largo", "Ancho"];
      else nombres = ["Ancho", "Alto"];
      return armarMedidas(nums.map((v, i) => ({ nombre: nombres[i], cm: v })));
    }
    // Una sola medida (platos redondos, rollos)
    for (const linea of [...extra, ...lineas, ...desc]) {
      const m = RE_UNA.exec(linea);
      if (!m) continue;
      const u = /pulg|["″]/.test(m[2]) ? 2.54 : m[2].toLowerCase() === "mm" ? 0.1 : 1;
      const cm = Math.round(parseFloat(m[1].replace(",", ".")) * u * 10) / 10;
      const nombre = /redond|di[aá]metro/i.test(p.nombre + linea) ? "Diámetro" : /rollo/i.test(p.nombre + linea) ? "Ancho del rollo" : "Medida";
      return armarMedidas([{ nombre, cm }]);
    }
    return null;
  }
  function armarMedidas(lista) {
    return {
      lista,
      texto: lista.map((x) => fmtCm(x.cm)).join(" × ") + " cm",
      orden: lista.map((x) => x.nombre.toLowerCase()).join(" × "),
    };
  }
  const fmtCm = (n) => (Math.round(n * 10) / 10).toLocaleString("es-MX", { maximumFractionDigits: 1 });
  const fmtIn = (cm) => (Math.round((cm / 2.54) * 10) / 10).toLocaleString("es-MX", { maximumFractionDigits: 1 });

  function nombreOpcion(o) {
    return o.nombre.replace(/^(selecciona|seleccione|elige)\s+(un|una|las|los|el|la)?\s*/i, "").replace(/^\w/, (c) => c.toUpperCase());
  }
  function preparar(datos) {
    DATOS = datos;
    datos.categorias.forEach((c) => (CATS[c.id] = c));
    PRODUCTOS = datos.productos.filter((p) => p.comprable || p.precio > 0);
    PRODUCTOS.forEach((p) => {
      POR_SLUG[p.slug] = p;
      // Ordena las presentaciones de menor a mayor (100, 250, 500, 1,000…)
      p.opciones.forEach((o) => {
        const num = (v) => parseInt(v.nombre.replace(/[^\d]/g, ""), 10) * (/millar/i.test(v.nombre) ? 1000 : 1);
        if (o.valores.every((v) => num(v) > 0)) o.valores.sort((x, y) => num(x) - num(y));
      });
      p.familias = FAMILIAS.filter((f) => p.categorias.some((c) => f.cats.includes(c))).map((f) => f.id);
      const etq = p.etiquetas.map(norm);
      p.usos = USOS.filter((u) => p.categorias.some((c) => u.cats.includes(c)) || u.etiquetas.some((e) => etq.includes(norm(e)))).map((u) => u.id);
      // "Tipo": subcategorías con nombre útil (no medidas ni repetidas)
      const tipos = new Set();
      p.categorias.forEach((id) => {
        const c = CATS[id];
        if (!c || c.padre === 0 || /\d+\s*x\s*\d+/i.test(c.nombre) || /^carbon /i.test(c.nombre)) return;
        tipos.add(tituloBonito(c.nombre.replace(/\/comun/i, "").trim()));
      });
      p.tipos = [...tipos];
      // Precios por variante. Una variante sin precio no se puede comprar: se trata como agotada.
      p.variantes.forEach((v) => { if (!(v.precio > 0)) v.stock = false; });
      const vars = p.variantes.filter((v) => v.precio > 0);
      vars.forEach((v) => { v.piezas = piezasDe(p, v); v.porPieza = v.piezas ? v.precio / v.piezas : 0; v.foto = v.img ? v.img.replace(/-\d+x\d+(\.\w+)$/, "$1") : ""; });
      // Opciones agotadas: se esconden para no confundir (se avisa aparte)
      const disponibles = vars.filter((v) => v.stock);
      p.agotadas = [];
      if (p.tipo === "variable" && disponibles.length) {
        p.opciones.forEach((o) => {
          const usados = new Set(disponibles.map((v) => v.attrs[o.clave]));
          if (usados.has("") || usados.has(undefined)) return; // "cualquiera"
          o.valores.filter((x) => !usados.has(x.slug)).forEach((x) => p.agotadas.push(x.nombre));
          o.valores = o.valores.filter((x) => usados.has(x.slug));
        });
      }
      p.medidas = medidasDe(p);
      p.vmin = vars.length ? Math.min(...vars.map((v) => v.precio)) : p.precio;
      const conPieza = vars.filter((v) => v.porPieza);
      p.ppMin = conPieza.length ? Math.min(...conPieza.map((v) => v.porPieza)) : (piezasDe(p) ? p.precio / piezasDe(p) : 0);
      p.stockAlguno = p.tipo === "variable" ? vars.some((v) => v.stock) : p.stock;
      p.catNombres = p.categorias.map((id) => CATS[id] && CATS[id].nombre).filter(Boolean);
      p._nombre = norm(p.nombre);
      p._texto = norm([p.nombre, p.sku, p.catNombres.join(" "), p.etiquetas.join(" "), p.tipos.join(" "), p.resumen, p.descripcion].join(" "));
      p._grupos = norm([p.catNombres.join(" "), p.etiquetas.join(" "), p.tipos.join(" ")].join(" "));
    });
  }

  // ---------- Búsqueda ----------
  function puntaje(p, palabras) {
    let total = 0;
    for (const w of palabras) {
      const alternativas = [w, ...(SINONIMOS[w] || [])];
      let mejor = 0;
      for (const a of alternativas) {
        const peso = a === w ? 1 : 0.6;
        if (p._nombre.includes(a)) mejor = Math.max(mejor, (new RegExp("(^| )" + a).test(p._nombre) ? 6 : 4) * peso);
        else if (p._grupos.includes(a)) mejor = Math.max(mejor, 3 * peso);
        else if (p._texto.includes(a)) mejor = Math.max(mejor, 1 * peso);
      }
      if (!mejor) return 0; // todas las palabras deben aparecer
      total += mejor;
    }
    return total + (p.stockAlguno ? 0.5 : 0);
  }
  const VACIAS = new Set(["de", "para", "la", "el", "los", "las", "con", "y", "en", "un", "una", "bolsa", "bolsas"]);
  function buscar(q, lista = PRODUCTOS) {
    const n = norm(q);
    if (!n) return lista.map((p) => ({ p, s: 0 }));
    let palabras = n.split(" ").filter((w) => w && !VACIAS.has(w));
    if (!palabras.length) palabras = n.split(" ");
    return lista.map((p) => ({ p, s: puntaje(p, palabras) })).filter((r) => r.s > 0);
  }

  // ---------- Piezas visuales ----------
  function precioTarjeta(p) {
    const desde = p.tipo === "variable" && p.precioMax > p.vmin ? "<small>desde </small>" : "";
    return `<div class="precio">
      <div class="precio__monto">${desde}${pesos(p.vmin)} <small>+ IVA</small></div>
      <div class="precio__detalle">${pesos(conIva(p.vmin))} con IVA</div>
      ${p.ppMin ? `<div class="precio__pieza">${desde ? "desde " : ""}${pesos(p.ppMin, p.ppMin < 100 ? 2 : 2)} por pieza</div>` : ""}
    </div>`;
  }
  function tarjeta(p) {
    const resumenOps = p.opciones.map((o) => `${o.valores.length} ${o.valores.length === 1 ? "opción" : "opciones"} de ${nombreOpcion(o).toLowerCase()}`).join(" · ");
    return `<article class="tarjeta">
      <a class="tarjeta__foto" href="#/producto/${esc(p.slug)}" tabindex="-1" aria-hidden="true">
        <img loading="lazy" src="${esc(img(p.thumb))}" alt="">
        ${p.stockAlguno ? "" : '<span class="etiqueta etiqueta--agotado">Agotado</span>'}
      </a>
      <div class="tarjeta__cuerpo">
        <span class="tarjeta__tipo">${esc(p.tipos[0] || (FAMILIAS.find((f) => f.id === p.familias[0]) || {}).nombre || "")}</span>
        <a class="tarjeta__nombre" href="#/producto/${esc(p.slug)}">${esc(p.nombre)}</a>
        ${p.medidas ? `<span class="tarjeta__medidas">${esc(p.medidas.texto)}</span>` : ""}
        ${resumenOps ? `<span class="tarjeta__opciones">${esc(resumenOps)}</span>` : ""}
        ${precioTarjeta(p)}
        ${p.tipo === "variable"
          ? `<a class="boton boton--claro" href="#/producto/${esc(p.slug)}">Ver opciones</a>`
          : `<button class="boton" data-agregar="${p.id}" ${p.stockAlguno ? "" : "disabled"}>Agregar al carrito</button>`}
      </div>
    </article>`;
  }
  function avisar(html, ms = 4000) {
    const a = $("#aviso");
    a.innerHTML = html; a.hidden = false;
    clearTimeout(avisar.t); avisar.t = setTimeout(() => (a.hidden = true), ms);
  }
  const ICONOS = {
    camion: '<svg viewBox="0 0 24 24"><path d="M3 5h11v9h1.2l1.3-4H21l1 3v5h-2a2.5 2.5 0 0 1-5 0H9a2.5 2.5 0 0 1-5 0H2V6l1-1Zm14.5 13a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-11 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/></svg>',
    fabrica: '<svg viewBox="0 0 24 24"><path d="M2 21V10l6 3V9l6 3V4h3v17H2Zm4-4h2v-2H6v2Zm5 0h2v-2h-2v2Z"/></svg>',
    tarjeta: '<svg viewBox="0 0 24 24"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 4v2h16V9H4Zm0 5v3h6v-3H4Z"/></svg>',
    muestra: '<svg viewBox="0 0 24 24"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3L18.6 8 12 11.7 5.4 8 12 4.3Z"/></svg>',
  };

  // ---------- Bolsa kraft rasgada (ilustración de la portada) ----------
  function bolsaRasgada(foto) {
    // Orilla del rasgado: puntos alrededor de un óvalo con picos irregulares (siempre igual)
    let s = 11;
    const azar = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const cx = 212, cy = 300, pts = [];
    for (let a = 0; a < 360; a += 7 + azar() * 9) {
      const r = 1 + (azar() - 0.5) * 0.22 + (azar() < 0.2 ? 0.1 : 0);
      const rad = (a * Math.PI) / 180;
      pts.push([cx + Math.cos(rad) * 112 * r, cy + Math.sin(rad) * 96 * r]);
    }
    const poly = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const sierra = [];
    for (let x = 70; x <= 352; x += 9.4) sierra.push(`${x.toFixed(1)},130 ${(x + 4.7).toFixed(1)},${136 + azar() * 2}`);
    return `<svg class="bolsa-rasgada" viewBox="0 0 440 530" role="img" aria-label="Bolsa de papel kraft rasgada que deja ver nuestros productos">
      <defs>
        <filter id="grano" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" result="n"/>
          <feColorMatrix in="n" values="0 0 0 0 .25  0 0 0 0 .15  0 0 0 0 .05  0 0 0 .45 0" result="g"/>
          <feComposite in="g" in2="SourceGraphic" operator="in" result="g2"/>
          <feTurbulence type="fractalNoise" baseFrequency=".01 .3" numOctaves="2" seed="3" result="f"/>
          <feColorMatrix in="f" values="0 0 0 0 .3  0 0 0 0 .18  0 0 0 0 .08  0 0 0 1 -.45" result="f2"/>
          <feComposite in="f2" in2="SourceGraphic" operator="in" result="f3"/>
          <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g2"/><feMergeNode in="f3"/></feMerge>
        </filter>
        <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
        <clipPath id="hueco"><polygon points="${poly}"/></clipPath>
        <radialGradient id="adentro" cx="50%" cy="45%" r="60%"><stop offset="55%" stop-color="#2a1a0c" stop-opacity="0"/><stop offset="100%" stop-color="#2a1a0c" stop-opacity=".7"/></radialGradient>
        <linearGradient id="luz" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>
        <path id="circulo-sello" d="M 0,-34 a 34,34 0 1,1 -0.1,0"/>
      </defs>
      <ellipse cx="225" cy="508" rx="175" ry="12" fill="#3e2f20" opacity=".25" filter="url(#sombra)"/>
      <!-- asas -->
      <path d="M140 140 C 138 40, 286 40, 284 140" fill="none" stroke="#7d5a33" stroke-width="10" stroke-linecap="round"/>
      <path d="M140 140 C 138 40, 286 40, 284 140" fill="none" stroke="#a98052" stroke-width="4" stroke-dasharray="3 7" stroke-linecap="round"/>
      <!-- costado (fuelle) -->
      <polygon points="352,130 400,152 406,490 366,500" fill="#a77c4b" filter="url(#grano)"/>
      <polyline points="376,141 386,495" stroke="#8f6a3e" stroke-width="1.5" fill="none" opacity=".6"/>
      <!-- frente -->
      <polygon points="70,130 352,130 366,500 52,500" fill="#c99f6b" filter="url(#grano)"/>
      <polygon points="70,130 352,130 366,500 52,500" fill="url(#luz)"/>
      <polyline points="${sierra.join(" ")}" fill="none" stroke="#a98052" stroke-width="2"/>
      <line x1="69" y1="168" x2="354" y2="168" stroke="#b18757" stroke-width="2" opacity=".7"/>
      <line x1="54" y1="458" x2="364" y2="458" stroke="#a97f4f" stroke-width="2" opacity=".55"/>
      <circle cx="140" cy="150" r="5" fill="#6b4c2b"/><circle cx="284" cy="150" r="5" fill="#6b4c2b"/>
      <!-- rasgado: se ven los productos adentro -->
      <polygon points="${poly}" fill="#3b2816"/>
      <image href="${esc(foto)}" x="90" y="190" width="245" height="225" preserveAspectRatio="xMidYMid slice" clip-path="url(#hueco)"/>
      <polygon points="${poly}" fill="url(#adentro)"/>
      <polygon points="${poly}" fill="none" stroke="#f3e7d2" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="${poly}" fill="none" stroke="#8c6639" stroke-width="1.2" stroke-linejoin="round" opacity=".7" transform="translate(1.5 2)"/>
      <!-- pedazo de papel doblado hacia afuera -->
      <polygon points="118,238 166,214 150,262 112,300 96,276" fill="#3e2f20" opacity=".35" filter="url(#sombra)" transform="translate(6 10)"/>
      <polygon points="114,236 166,212 147,258 110,298 92,272 104,256" fill="#e3c89c" filter="url(#grano)"/>
      <polyline points="114,236 166,212 147,258 110,298 92,272 104,256 114,236" fill="none" stroke="#f6ecda" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- sello -->
      <g transform="translate(300 448) rotate(-14)" opacity=".8">
        <circle r="44" fill="none" stroke="#5b4630" stroke-width="2.5"/>
        <circle r="26" fill="none" stroke="#5b4630" stroke-width="1.5"/>
        <text font-family="Inter, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.6" fill="#5b4630"><textPath href="#circulo-sello">DIRECTO DE FÁBRICA · MONTERREY ·</textPath></text>
        <text y="-2" text-anchor="middle" font-family="Fraunces, serif" font-size="13" font-weight="700" fill="#5b4630">DESDE</text>
        <text y="12" text-anchor="middle" font-family="Fraunces, serif" font-size="13" font-weight="700" fill="#5b4630">2013</text>
      </g>
    </svg>`;
  }

  // ---------- Páginas ----------
  function paginaInicio() {
    const conFoto = PRODUCTOS.filter((p) => p.stockAlguno && p.thumb);
    const recomendados = [];
    ["bolsas-papel", "pouches", "comida", "cafe"].forEach((id) => {
      const p = conFoto.filter((x) => x.familias.includes(id) && !recomendados.includes(x)).sort((a, b) => b.variantes.length - a.variantes.length)[0];
      if (p) recomendados.push(p);
    });
    const fotoBolsa = (conFoto.find((p) => /pouch|stand ?up|stdup/i.test(p.nombre) && p.img) || conFoto[0] || {}).img;
    const usosInicio = ["restaurant", "panaderia", "cafe", "regalo", "botanas", "abarrotes"].map((id) => USOS.find((u) => u.id === id));
    const cuantos = (u) => PRODUCTOS.filter((p) => p.usos.includes(u.id)).length;

    main.innerHTML = `
    <section class="portada">
      <div class="contenedor portada__grid">
        <div class="portada__texto">
          <span class="sobretitulo">Fábrica de empaques en Monterrey</span>
          <h1>Empaques de papel que <em>sí</em> aguantan.</h1>
          <p>Bolsas kraft, pouches, bolsas para café y contenedores para comida. Precio de fábrica, con envío a todo México.</p>
          <form class="portada__busqueda" id="busqueda-portada">
            <input type="search" placeholder="¿Qué necesitas empacar?" aria-label="Buscar productos">
            <button class="boton boton--verde">Buscar</button>
          </form>
          <div class="portada__rapidos">
            <span>Lo más buscado:</span>
            ${["Bolsa para pan", "Pouch con ventana", "Caja almeja"].map((t) => `<a href="#/catalogo?q=${encodeURIComponent(t)}">${t}</a>`).join("")}
          </div>
        </div>
        <div class="portada__arte">${bolsaRasgada(img(fotoBolsa))}</div>
      </div>
    </section>

    <section class="kraft">
      <div class="contenedor">
        <div class="seccion__titulo"><h2>Compra por categoría</h2><a href="#/catalogo">Ver los ${PRODUCTOS.length} productos →</a></div>
        <div class="familias">
          ${(() => { const usadas = new Set(); return FAMILIAS.map((f) => {
            const ps = PRODUCTOS.filter((p) => p.familias.includes(f.id));
            const foto = (ps.find((p) => p.thumb && p.stockAlguno && !usadas.has(p.thumb)) || ps.find((p) => p.thumb) || {}).thumb;
            usadas.add(foto);
            return ps.length ? `<a class="familia" href="#/catalogo?familia=${f.id}"><img loading="lazy" src="${esc(img(foto))}" alt=""><div><b>${f.nombre}</b><span>${ps.length} productos</span></div></a>` : "";
          }).join(""); })()}
        </div>
      </div>
    </section>

    <div class="contenedor">
      <section class="seccion">
        <div class="seccion__titulo"><h2>¿Qué vas a empacar?</h2></div>
        <div class="usos-grid">
          ${usosInicio.map((u) => `<a class="uso" href="#/catalogo?uso=${u.id}"><b>${u.nombre}</b><span>${cuantos(u)} productos →</span></a>`).join("")}
        </div>
      </section>

      <section class="seccion">
        <div class="seccion__titulo"><h2>Los favoritos</h2><a href="#/catalogo">Ver catálogo →</a></div>
        <div class="rejilla rejilla--4">${recomendados.map(tarjeta).join("")}</div>
      </section>
    </div>

    <section class="kraft kraft--oscuro">
      <div class="contenedor confianza">
        <div>
          <h2>De nuestra fábrica a tu negocio</h2>
          <p>Desde 2013 fabricamos y vendemos empaques en Monterrey. Sin intermediarios: por eso el precio es de fábrica.</p>
        </div>
        <ul class="confianza__lista">
          <li><b>1–2 días</b><span>para surtir tu pedido</span></li>
          <li><b>Muestras</b><span>sin costo, solo pagas el envío</span></li>
          <li><b>3 formas</b><span>de pago: tarjeta, efectivo o transferencia</span></li>
          <li><b>Tu logo</b><span>impreso desde 250 bolsas</span></li>
        </ul>
      </div>
    </section>

    <div class="contenedor">
      <section class="seccion final">
        <div class="final__pasos">
          <h2>Comprar es así de fácil</h2>
          <ol class="lista-pasos">
            <li><b>Elige tus productos.</b> Ves el precio por paquete y por pieza.</li>
            <li><b>Revisa tu carrito.</b> El total con IVA, desde el principio. Mínimo $${C.compraMinima} + IVA.</li>
            <li><b>Paga</b> con tarjeta, en efectivo o por transferencia.</li>
            <li><b>Recibe</b> tu pedido con guía de rastreo.</li>
          </ol>
          <a href="#/como-comprar" class="enlace">Más detalles sobre pagos y envíos →</a>
        </div>
        <div class="final__logo">
          <span class="sobretitulo">Impresión personalizada</span>
          <h2>Tu marca en cada bolsa</h2>
          <p>Serigrafía desde 250 bolsas o impresión en máquina desde 5,000. Mándanos tu logo y te cotizamos.</p>
          <div class="acciones-banda">
            <a class="boton boton--wa" target="_blank" rel="noopener" href="${waLink("Hola, quiero cotizar bolsas con impresión personalizada.")}">Cotizar por WhatsApp</a>
            <a class="boton boton--borde" href="#/impresiones">Ver opciones</a>
          </div>
        </div>
      </section>
    </div>`;
    $("#busqueda-portada").addEventListener("submit", (e) => {
      e.preventDefault();
      location.hash = "#/catalogo?q=" + encodeURIComponent(e.target.querySelector("input").value);
    });
  }

  function pasosCompra() {
    return `<div class="pasos">
      <div class="paso"><b>Elige tus productos</b><p>Busca por nombre, medida o uso. Ves el precio por paquete y por pieza.</p></div>
      <div class="paso"><b>Revisa tu carrito</b><p>Ves el total con IVA desde el principio. Compra mínima: $${C.compraMinima} + IVA.</p></div>
      <div class="paso"><b>Paga</b><p>Con tarjeta, en efectivo en tiendas de conveniencia o por transferencia Banorte.</p></div>
      <div class="paso"><b>Recibe</b><p>Surtimos en 1–2 días hábiles y te mandamos la guía de rastreo.</p></div>
    </div>`;
  }

  // ----- Catálogo con filtros -----
  function leerFiltros(qs) {
    const p = new URLSearchParams(qs);
    return {
      q: p.get("q") || "", familia: p.get("familia") || "", uso: p.get("uso") || "",
      tipos: (p.get("tipo") || "").split("|").filter(Boolean), min: p.get("min") || "", max: p.get("max") || "",
      orden: p.get("orden") || "", disp: p.get("disp") === "1",
    };
  }
  function escribirFiltros(f) {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q); if (f.familia) p.set("familia", f.familia); if (f.uso) p.set("uso", f.uso);
    if (f.tipos.length) p.set("tipo", f.tipos.join("|")); if (f.min) p.set("min", f.min); if (f.max) p.set("max", f.max);
    if (f.orden) p.set("orden", f.orden); if (f.disp) p.set("disp", "1");
    const s = p.toString();
    history.replaceState(null, "", "#/catalogo" + (s ? "?" + s : ""));
  }
  function paginaCatalogo(qs) {
    const f = leerFiltros(qs);
    $("#buscar").value = f.q;
    const fam = FAMILIAS.find((x) => x.id === f.familia);
    const uso = USOS.find((x) => x.id === f.uso);
    main.innerHTML = `
    <div class="contenedor">
      <nav class="migas"><a href="#/">Inicio</a> › <a href="#/catalogo">Catálogo</a>${fam ? " › " + esc(fam.nombre) : ""}${uso ? " › " + esc(uso.nombre) : ""}</nav>
      <div class="catalogo">
        <aside class="filtros" id="filtros" aria-label="Filtros"></aside>
        <section>
          <div class="resultados__barra">
            <div><h1 id="titulo-catalogo"></h1><p id="conteo"></p></div>
            <div class="orden">
              <button class="boton boton--claro boton-filtros" id="abrir-filtros">Filtrar</button>
              <label for="orden" class="sr">Ordenar</label>
              <select id="orden">
                <option value="">Más relevantes</option>
                <option value="precio">Precio: menor a mayor</option>
                <option value="-precio">Precio: mayor a menor</option>
                <option value="pieza">Precio por pieza más bajo</option>
                <option value="nombre">Nombre (A-Z)</option>
              </select>
            </div>
          </div>
          <div class="filtros-activos" id="filtros-activos"></div>
          <div class="rejilla" id="rejilla"></div>
        </section>
      </div>
    </div>`;
    $("#orden").value = f.orden;
    const pintar = () => {
      escribirFiltros(f);
      // 1) búsqueda  2) filtros de grupo
      let res = buscar(f.q);
      const pasaBase = (p) => (!f.familia || p.familias.includes(f.familia)) && (!f.uso || p.usos.includes(f.uso));
      const pasaPrecio = (p) => (!f.min || p.vmin / 100 >= +f.min) && (!f.max || p.vmin / 100 <= +f.max);
      const pasaTipo = (p) => !f.tipos.length || f.tipos.some((t) => p.tipos.includes(t));
      const pasaDisp = (p) => !f.disp || p.stockAlguno;
      const base = res.filter((r) => pasaBase(r.p));
      const lista = base.filter((r) => pasaPrecio(r.p) && pasaTipo(r.p) && pasaDisp(r.p));
      const ord = {
        precio: (a, b) => a.p.vmin - b.p.vmin, "-precio": (a, b) => b.p.vmin - a.p.vmin,
        pieza: (a, b) => (a.p.ppMin || 1e12) - (b.p.ppMin || 1e12), nombre: (a, b) => a.p.nombre.localeCompare(b.p.nombre, "es"),
      }[f.orden] || ((a, b) => b.s - a.s || (b.p.stockAlguno - a.p.stockAlguno) || a.p.nombre.localeCompare(b.p.nombre, "es"));
      lista.sort(ord);

      $("#titulo-catalogo").textContent = f.q ? `Resultados para “${f.q}”` : fam ? fam.nombre : uso ? uso.nombre : "Todos los productos";
      $("#conteo").textContent = `${lista.length} ${lista.length === 1 ? "producto" : "productos"}`;

      // Conteos para los filtros
      const cuenta = (arr, fn) => { const m = {}; arr.forEach((r) => fn(r.p).forEach((k) => (m[k] = (m[k] || 0) + 1))); return m; };
      const porFamilia = cuenta(res.filter((r) => !f.uso || r.p.usos.includes(f.uso)), (p) => p.familias);
      const porUso = cuenta(res.filter((r) => !f.familia || r.p.familias.includes(f.familia)), (p) => p.usos);
      const porTipo = cuenta(base, (p) => p.tipos);
      const tiposOrden = Object.keys(porTipo).sort((a, b) => porTipo[b] - porTipo[a]);
      $("#filtros").innerHTML = `
        <div class="filtros__cerrar"><b>Filtros</b><button class="boton boton--claro" id="cerrar-filtros">Ver ${lista.length} productos</button></div>
        <div class="filtro"><h3>Tipo de producto</h3>
          <label><input type="radio" name="familia" value="" ${!f.familia ? "checked" : ""}> Todos</label>
          ${FAMILIAS.filter((x) => porFamilia[x.id]).map((x) => `<label><input type="radio" name="familia" value="${x.id}" ${f.familia === x.id ? "checked" : ""}> ${x.nombre}<small>${porFamilia[x.id]}</small></label>`).join("")}
        </div>
        <div class="filtro"><h3>Uso</h3>
          <label><input type="radio" name="uso" value="" ${!f.uso ? "checked" : ""}> Cualquiera</label>
          ${USOS.filter((x) => porUso[x.id]).map((x) => `<label><input type="radio" name="uso" value="${x.id}" ${f.uso === x.id ? "checked" : ""}> ${x.nombre}<small>${porUso[x.id]}</small></label>`).join("")}
        </div>
        ${tiposOrden.length ? `<div class="filtro"><h3>Estilo</h3>
          ${tiposOrden.map((t) => `<label><input type="checkbox" name="tipo" value="${esc(t)}" ${f.tipos.includes(t) ? "checked" : ""}> ${esc(t)}<small>${porTipo[t]}</small></label>`).join("")}
        </div>` : ""}
        <div class="filtro"><h3>Precio por paquete (sin IVA)</h3>
          <div class="filtro__precio"><input type="number" inputmode="numeric" min="0" placeholder="Mín." id="pmin" value="${esc(f.min)}"> – <input type="number" inputmode="numeric" min="0" placeholder="Máx." id="pmax" value="${esc(f.max)}"></div>
        </div>
        <div class="filtro"><label><input type="checkbox" id="disp" ${f.disp ? "checked" : ""}> Solo productos disponibles</label></div>`;

      // Filtros activos (para quitarlos con un clic)
      const activos = [];
      if (f.q) activos.push(["q", `Búsqueda: ${f.q}`]);
      if (fam) activos.push(["familia", fam.nombre]);
      if (uso) activos.push(["uso", uso.nombre]);
      f.tipos.forEach((t) => activos.push(["tipo:" + t, t]));
      if (f.min || f.max) activos.push(["precio", `Precio ${f.min || 0} – ${f.max || "∞"}`]);
      if (f.disp) activos.push(["disp", "Disponibles"]);
      $("#filtros-activos").innerHTML = activos.map(([k, t]) => `<button class="chip activo" data-quitar="${esc(k)}">${esc(t)} ✕</button>`).join("") +
        (activos.length > 1 ? `<button class="chip" data-quitar="todo">Quitar todos</button>` : "");

      $("#rejilla").innerHTML = lista.length ? lista.map((r) => tarjeta(r.p)).join("") : `
        <div class="vacio" style="grid-column:1/-1">
          <h2>No encontramos productos con esos datos</h2>
          <p>Prueba con otra palabra o quita algún filtro. Si no lo encuentras, pregúntanos: tenemos más medidas bajo pedido.</p>
          <a class="boton boton--wa" target="_blank" rel="noopener" href="${waLink("Hola, estoy buscando: " + (f.q || "un producto") + ". ¿Lo tienen?")}">Preguntar por WhatsApp</a>
        </div>`;
    };
    pintar();

    const filtros = $("#filtros");
    filtros.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "familia") { f.familia = t.value; f.tipos = []; }
      else if (t.name === "uso") f.uso = t.value;
      else if (t.name === "tipo") f.tipos = $$('input[name="tipo"]:checked', filtros).map((x) => x.value);
      else if (t.id === "disp") f.disp = t.checked;
      else if (t.id === "pmin" || t.id === "pmax") { f.min = $("#pmin").value; f.max = $("#pmax").value; }
      pintar();
    });
    filtros.addEventListener("click", (e) => { if (e.target.id === "cerrar-filtros") filtros.classList.remove("abierto"); });
    $("#abrir-filtros").addEventListener("click", () => filtros.classList.add("abierto"));
    $("#orden").addEventListener("change", (e) => { f.orden = e.target.value; pintar(); });
    $("#filtros-activos").addEventListener("click", (e) => {
      const k = e.target.dataset.quitar; if (!k) return;
      if (k === "todo") Object.assign(f, { q: "", familia: "", uso: "", tipos: [], min: "", max: "", disp: false });
      else if (k.startsWith("tipo:")) f.tipos = f.tipos.filter((t) => t !== k.slice(5));
      else if (k === "precio") { f.min = ""; f.max = ""; }
      else f[k] = k === "disp" ? false : "";
      if (k === "q" || k === "todo") $("#buscar").value = "";
      pintar();
    });
  }

  // ----- Producto -----
  const COLORES = [
    [/transparente\s*\/\s*plata|plata\s*\/\s*transp/i, "linear-gradient(90deg,#e9eef2 50%,#b9c0c7 50%)"],
    [/kraft|caf[eé]|natural|caoba/i, "#b88a55"], [/blanc/i, "#fff"], [/negr/i, "#222"], [/plata|metaliz/i, "linear-gradient(135deg,#eef1f4,#9aa3ab)"],
    [/oro|dorad/i, "linear-gradient(135deg,#f6e19a,#b8912f)"], [/transparente|cristal/i, "repeating-linear-gradient(45deg,#fff 0 4px,#e6eef4 4px 8px)"],
    [/roj/i, "#b3402a"], [/verde/i, "#4f7a34"], [/azul/i, "#2f5d9a"], [/rosa/i, "#e7a1b5"],
  ];
  const muestraColor = (nombre) => { const c = COLORES.find(([re]) => re.test(nombre)); return c ? `<i class="muestra" style="background:${c[1]}"></i>` : ""; };
  const etiquetaValor = (o, v, op) => (o === op && /^\d[\d,]*$/.test(v.nombre.trim()) ? Number(v.nombre.replace(/[^\d]/g, "")).toLocaleString("es-MX") + " piezas" : v.nombre);

  // Busca entre las fotos la que en su nombre de archivo menciona el color elegido (ej. "Pouch-plano-Tras-Plata.jpg")
  function fotoPorColor(p, sel) {
    const opColor = p.opciones.find((o) => /color/i.test(o.clave + o.nombre));
    if (!opColor) return "";
    const val = opColor.valores.find((x) => x.slug === sel[opColor.clave]);
    if (!val) return "";
    const claves = norm(val.nombre).split(/[ /]+/).filter((w) => w.length >= 3).map((w) => w.slice(0, 4));
    if (!claves.length) return "";
    let mejor = "", puntos = 0;
    [p.img, ...p.galeria].filter(Boolean).forEach((f) => {
      const archivo = norm(f.split("/").pop().replace(/[-_.]/g, " "));
      const n = claves.filter((k) => archivo.includes(k)).length;
      const extra = archivo.split(" ").filter((w) => /^(kraf|plat|oro|negr|blan|tras|trans|cafe)/.test(w) && !claves.some((k) => w.startsWith(k))).length;
      const s = n * 2 - extra;
      if (n && s > puntos) { puntos = s; mejor = f; }
    });
    return mejor;
  }

  function cotas(m) {
    if (!m) return "";
    const by = (n) => m.lista.find((x) => x.nombre === n);
    const h = by("Largo") || by("Ancho");
    const v = by("Alto") || (m.lista.length === 2 ? m.lista[1] : null);
    const f = m.lista.find((x) => x !== h && x !== v);
    const txt = (x) => `${x.nombre} <b>${fmtCm(x.cm)} cm</b> <small>(${fmtIn(x.cm)}″)</small>`;
    return `<div class="cotas" id="cotas" hidden>
      <div class="cota-caja" id="cota-caja"></div>
      ${h ? `<div class="cota cota--h" id="cota-h"><span>${txt(h)}</span></div>` : ""}
      ${v ? `<div class="cota cota--v" id="cota-v"><span>${txt(v)}</span></div>` : ""}
      ${f ? `<div class="cota cota--f" id="cota-f"><span>${txt(f)}</span></div>` : ""}
    </div>`;
  }
  // Ruta de la foto sin el dominio, para buscar su marca en data/marcas.json
  const rutaFoto = (src) => src.replace(C.tienda, "").replace(/^https?:\/\/[^/]+/, "");
  // Coloca las medidas encima de la bolsa marcada en la foto. Si la foto no tiene marca, no se dibujan.
  const marcaDe = (slug, ruta) => (MARCAS[slug] || {})[ruta];
  function colocarCotas(slug) {
    const foto = $("#foto-principal"), capa = $("#cotas"), boton = $("#boton-cotas");
    if (!foto || !capa) return;
    const caja = marcaDe(slug, rutaFoto(foto.src));
    if (boton) boton.hidden = !caja;
    if (!caja || !foto.naturalWidth) { capa.hidden = true; return; }
    capa.hidden = boton && boton.getAttribute("aria-pressed") !== "true";
    // Medidas reales de la foto dentro del recuadro (la foto se ajusta sin recortarse)
    const W = foto.clientWidth, H = foto.clientHeight, r = Math.min(W / foto.naturalWidth, H / foto.naturalHeight);
    const w = foto.naturalWidth * r, h = foto.naturalHeight * r;
    Object.assign(capa.style, { left: (W - w) / 2 + "px", top: (H - h) / 2 + "px", width: w + "px", height: h + "px", right: "auto", bottom: "auto" });
    const [x0, y0, x1, y1] = caja;
    const pon = (id, est) => { const el = $(id); if (el) Object.assign(el.style, est); };
    pon("#cota-caja", { left: x0 + "%", top: y0 + "%", width: x1 - x0 + "%", height: y1 - y0 + "%" });
    // Si la bolsa toca la orilla de abajo o la derecha, la línea va del otro lado para que no se corte
    const abajo = y1 > 84, derecha = x1 > 80, sinLugar = abajo && y0 < 14;
    pon("#cota-h", { left: x0 + "%", width: x1 - x0 + "%", top: sinLugar ? `calc(${y1}% - 14px)` : abajo ? `calc(${y0}% - 12px)` : `calc(${y1}% + 12px)`, right: "auto", bottom: "auto" });
    pon("#cota-v", { left: derecha ? `calc(${x0}% - 12px)` : `calc(${x1}% + 12px)`, top: y0 + "%", height: y1 - y0 + "%", right: "auto", bottom: "auto" });
    const ch = $("#cota-h"), cv = $("#cota-v");
    if (ch) ch.classList.toggle("cota--arriba", abajo);
    if (cv) cv.classList.toggle("cota--izq", derecha);
    pon("#cota-f", { left: x0 + "%", top: y0 + "%" });
  }

  function paginaProducto(slug) {
    const p = POR_SLUG[slug];
    if (!p) return paginaNoEncontrada();
    document.title = p.nombre + " | Bolsas y Artefactos";
    const fam = FAMILIAS.find((f) => f.id === p.familias[0]);
    const vars = p.variantes.filter((v) => v.precio > 0);
    const disponibles = vars.filter((v) => v.stock);
    const fotos = [p.img || p.thumb, ...p.galeria].filter(Boolean);
    // Opción elegida al entrar: la primera disponible
    const inicial = disponibles[0] || vars[0];
    const sel = inicial ? { ...inicial.attrs } : {};
    const op = p.opciones.find((o) => /presentacion|unidades|paquete/i.test(o.clave + o.nombre));
    const relacionados = PRODUCTOS.filter((x) => x !== p && x.familias.some((f) => p.familias.includes(f)) && x.tipos.some((t) => p.tipos.includes(t))).slice(0, 4);
    const m = p.medidas;

    main.innerHTML = `
    <div class="contenedor">
      <nav class="migas"><a href="#/">Inicio</a> › <a href="#/catalogo">Catálogo</a>${fam ? ` › <a href="#/catalogo?familia=${fam.id}">${fam.nombre}</a>` : ""} › ${esc(p.nombre)}</nav>
      <div class="producto">
        <div class="producto__fotos">
          <div class="producto__foto">
            <img id="foto-principal" src="${esc(img(fotos[0]))}" alt="${esc(p.nombre)}">
            <div class="dibujo" id="dibujo" hidden></div>
            ${cotas(m)}
            ${m ? `<button class="boton-cotas" id="boton-cotas" aria-pressed="true">Medidas</button>` : ""}
          </div>
          <div class="tu-eleccion" id="tu-eleccion" hidden></div>
          ${fotos.length > 1 || m ? `<div class="miniaturas">${m ? `<button class="mini-dibujo" data-dibujo="1" aria-pressed="false" title="Dibujo con medidas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.25 17.25 3 21 6.75 6.75 21H3v-3.75Zm3.1-1.2 1.4 1.4 1.1-1.1-1.4-1.4 1.1-1.1 2.1 2.1 1.1-1.1-2.1-2.1 1.1-1.1 1.4 1.4 1.1-1.1-1.4-1.4 1.1-1.1 2.1 2.1 1.1-1.1-2.1-2.1 1.1-1.1 1.4 1.4 1.1-1.1-2.5-2.5L5 16.95l1.1-.9Z"/></svg><span>Medidas</span></button>` : ""}${fotos.map((f, i) => `<button aria-pressed="false" data-foto="${esc(img(f))}"><img src="${esc(img(f))}" alt="Foto ${i + 1}"></button>`).join("")}</div>
          <p class="nota-fotos">Las fotos son de referencia y pueden mostrar otros colores o tamaños. Lo que compras es lo que dice <b>Tu elección</b>.</p>` : ""}
        </div>
        <div>
          <span class="tarjeta__tipo">${esc(p.tipos.join(" · ") || (fam && fam.nombre) || "")}</span>
          <h1>${esc(p.nombre)}</h1>
          ${m ? `<p class="ficha-medidas"><span>Medidas</span> <b>${esc(m.texto)}</b> <small>${esc(m.orden)}</small></p>`
            : /muestrario/i.test(p.nombre) ? `<p class="ficha-medidas"><span>Medidas</span> <b>Incluye bolsas de varios tamaños</b> <a href="#/guia-asa">Ver la guía de tamaños →</a></p>`
            : `<p class="ficha-medidas"><span>Medidas</span> <a target="_blank" rel="noopener" href="${waLink("Hola, ¿qué medidas tiene " + p.nombre + "?")}">Pregúntanos por WhatsApp →</a></p>`}
          <div id="opciones">${p.opciones.map((o) => `
            <div class="opcion" data-clave="${esc(o.clave)}">
              <h3>${esc(nombreOpcion(o))}</h3>
              <div class="opcion__valores">${o.valores.map((v) => `<button class="chip" data-valor="${esc(v.slug)}">${o === op ? "" : muestraColor(v.nombre)}${esc(etiquetaValor(o, v, op))}</button>`).join("")}</div>
            </div>`).join("")}
          </div>
          ${p.agotadas.length ? `<p class="aviso-agotado">Por ahora no hay: <b>${esc(p.agotadas.join(", "))}</b>. <a target="_blank" rel="noopener" href="${waLink("Hola, ¿cuándo tendrán " + p.nombre + " en " + p.agotadas.join(", ") + "?")}">Pregúntanos cuándo llega →</a></p>` : ""}
          <div class="compra" id="compra"></div>
          ${disponibles.length > 1 ? `
          <h2 style="font-size:20px;margin-top:28px">Compara precios</h2>
          <div class="tabla-scroll"><table class="tabla" id="tabla-precios">
            <thead><tr>${p.opciones.map((o) => `<th>${esc(nombreOpcion(o))}</th>`).join("")}<th class="num">Paquete (sin IVA)</th><th class="num">Por pieza</th><th></th></tr></thead>
            <tbody>${disponibles.slice().sort((a, b) => (a.porPieza || a.precio) - (b.porPieza || b.precio)).map((v) => `
              <tr data-vid="${v.id}">${p.opciones.map((o) => { const val = o.valores.find((x) => x.slug === v.attrs[o.clave]); return `<td>${esc(val ? etiquetaValor(o, val, op) : v.attrs[o.clave] || "Cualquiera")}</td>`; }).join("")}
              <td class="num">${pesos(v.precio)}</td><td class="num">${v.porPieza ? pesos(v.porPieza) : "—"}</td>
              <td><button data-elegir="${v.id}">Elegir</button></td></tr>`).join("")}
            </tbody></table></div>` : ""}
          ${p.descripcion ? `<details class="detalles" open><summary>Descripción</summary><div class="descripcion">${esc(p.descripcion)}</div></details>` : ""}
          <details class="detalles"><summary>Envíos, pagos y muestras</summary><div class="descripcion">Surtimos en 1 a 2 días hábiles y te mandamos la guía de rastreo.
El envío se calcula al pagar según tu dirección. También puedes elegir tu paquetería.
Pagos: tarjeta de crédito o débito, efectivo en tiendas de conveniencia, o transferencia Banorte.
¿Quieres probar antes? Pide una muestra sin costo (solo pagas el envío) a ${esc(C.correoServicio)}.</div></details>
          <details class="detalles"><summary>¿Cómo leo las medidas?</summary><div class="descripcion">Bolsas de papel: ancho × fuelle × alto. El fuelle es el doblez del costado.
Pouches: ancho × alto (y fondo, si se para solo).
Hojas y rollos: largo × ancho.
Puede haber pequeñas variaciones por tolerancias de fabricación.</div></details>
        </div>
      </div>
      ${relacionados.length ? `<section class="seccion"><div class="seccion__titulo"><h2>Productos parecidos</h2></div><div class="rejilla">${relacionados.map(tarjeta).join("")}</div></section>` : ""}
    </div>`;

    let qty = 1, fotoManual = false, modo = "foto";
    const colorElegido = () => {
      const oc = p.opciones.find((o) => /color/i.test(o.clave + o.nombre));
      const val = oc && oc.valores.find((x) => x.slug === sel[oc.clave]);
      return val ? val.nombre : "";
    };
    const mostrar = (nuevo) => {
      modo = nuevo;
      const dib = $("#dibujo"), foto = $("#foto-principal");
      if (modo === "dibujo") dib.innerHTML = window.dibujoProducto ? window.dibujoProducto(p, colorElegido()) : "";
      dib.hidden = modo !== "dibujo";
      foto.style.visibility = modo === "dibujo" ? "hidden" : "";
      $$(".miniaturas button").forEach((x) => x.setAttribute("aria-pressed", modo === "dibujo" ? !!x.dataset.dibujo : x.dataset.foto === foto.src));
      colocarCotas(p.slug);
      if (modo === "dibujo") { $("#cotas") && ($("#cotas").hidden = true); $("#boton-cotas") && ($("#boton-cotas").hidden = true); }
    };
    const varianteActual = () => p.tipo !== "variable" ? null :
      vars.find((v) => p.opciones.every((o) => !v.attrs[o.clave] || v.attrs[o.clave] === sel[o.clave])) || null;
    const pintarCompra = () => {
      // Marcar opciones elegidas y atenuar combinaciones que no existen
      $$(".opcion").forEach((div) => {
        const clave = div.dataset.clave;
        $$(".chip", div).forEach((b) => {
          b.setAttribute("aria-pressed", sel[clave] === b.dataset.valor);
          const prueba = { ...sel, [clave]: b.dataset.valor };
          const existe = disponibles.some((v) => p.opciones.every((o) => !v.attrs[o.clave] || v.attrs[o.clave] === prueba[o.clave]));
          b.classList.toggle("chip--otra", !existe);
          b.title = existe ? "" : "Al elegirlo cambiamos la otra opción a una disponible";
        });
      });
      const v = varianteActual();
      const precio = p.tipo === "variable" ? (v ? v.precio : 0) : p.precio;
      const stock = p.tipo === "variable" ? !!(v && v.stock) : p.stock;
      const piezas = p.tipo === "variable" ? (v && v.piezas) : piezasDe(p);
      // Foto de la opción elegida (si la tienda tiene una foto propia para esa opción)
      if (!fotoManual) {
        const propia = v && v.foto && v.img !== p.thumb ? v.foto : "";
        const porColor = fotoPorColor(p, sel);
        // Si hay una foto con la bolsa marcada (y del color elegido, si aplica), se prefiere esa
        const todas = [propia, porColor, p.img, ...p.galeria].filter(Boolean);
        const marcada = todas.find((f) => marcaDe(p.slug, f) && (!porColor || f === porColor || f === propia));
        const foto = marcada || propia || porColor || (p.img || p.thumb);
        $("#foto-principal").src = img(foto);
        // Sin foto marcada, se muestra el dibujo a escala para que siempre se vean las medidas
        mostrar(marcada || !m ? "foto" : "dibujo");
      } else if (modo === "dibujo") mostrar("dibujo");
      const partes = p.opciones.map((o) => { const val = o.valores.find((x) => x.slug === sel[o.clave]); return val ? (o === op ? "" : muestraColor(val.nombre)) + esc(etiquetaValor(o, val, op)) : ""; }).filter(Boolean);
      $("#tu-eleccion").innerHTML = partes.length ? `<small>Tu elección</small>${partes.join("<span>·</span>")}` : "";
      $("#tu-eleccion").hidden = !partes.length;
      $$("#tabla-precios tr[data-vid]").forEach((tr) => tr.classList.toggle("elegida", v && +tr.dataset.vid === v.id));
      $("#compra").innerHTML = precio ? `
        <div class="precio__monto">${pesos(precio)} <small>+ IVA por paquete</small></div>
        <div class="precio__detalle">${pesos(conIva(precio))} con IVA${piezas ? ` · <span class="precio__pieza">${pesos(precio / piezas)} por pieza</span> (${piezas.toLocaleString("es-MX")} piezas)` : ""}</div>
        <div class="compra__fila">
          <div class="cantidad"><button aria-label="Menos" data-q="-1">−</button><input id="qty" type="number" min="1" value="${qty}" aria-label="Cantidad de paquetes"><button aria-label="Más" data-q="1">+</button></div>
          <button class="boton boton--verde" id="agregar" ${stock ? "" : "disabled"}>${stock ? "Agregar al carrito" : "Agotado"}</button>
        </div>
        <p class="aviso-suave">Subtotal: <b>${pesos(precio * qty)}</b> + IVA = <b>${pesos(conIva(precio * qty))}</b>${piezas ? ` · ${(piezas * qty).toLocaleString("es-MX")} piezas` : ""}</p>
        ${stock ? "" : `<p class="aviso-suave"><a target="_blank" rel="noopener" href="${waLink("Hola, ¿cuándo tendrán disponible: " + p.nombre + "?")}">Pregúntanos cuándo llega →</a></p>`}`
        : `<p>Este producto está agotado por ahora. <a target="_blank" rel="noopener" href="${waLink("Hola, ¿cuándo tendrán disponible: " + p.nombre + "?")}">Pregúntanos cuándo llega →</a></p>`;
    };
    pintarCompra();
    $("#opciones").addEventListener("click", (e) => {
      const b = e.target.closest("[data-valor]"); if (!b) return;
      const clave = b.closest(".opcion").dataset.clave;
      sel[clave] = b.dataset.valor;
      if (!varianteActual() || !varianteActual().stock) {
        // Ajusta las otras opciones a una combinación que sí exista
        const alt = disponibles.find((v) => v.attrs[clave] === b.dataset.valor);
        if (alt) Object.assign(sel, alt.attrs);
      }
      fotoManual = false;
      pintarCompra();
    });
    const tabla = $("#tabla-precios");
    if (tabla) tabla.addEventListener("click", (e) => {
      const id = +e.target.dataset.elegir; if (!id) return;
      Object.assign(sel, vars.find((v) => v.id === id).attrs);
      fotoManual = false;
      pintarCompra();
      $(".producto__fotos").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("#compra").addEventListener("click", (e) => {
      const d = e.target.dataset.q;
      if (d) { qty = Math.max(1, qty + +d); pintarCompra(); }
      if (e.target.id === "agregar") {
        const v = varianteActual();
        carrito.agregar(p.id, v ? v.id : 0, qty);
        avisar(`Agregado al carrito ✓ <a href="#/carrito">Ver carrito</a>`);
      }
    });
    $("#compra").addEventListener("change", (e) => { if (e.target.id === "qty") { qty = Math.max(1, parseInt(e.target.value, 10) || 1); pintarCompra(); } });
    const bc = $("#boton-cotas");
    if (bc) bc.addEventListener("click", () => {
      const on = bc.getAttribute("aria-pressed") !== "true";
      bc.setAttribute("aria-pressed", on);
      colocarCotas(p.slug);
    });
    $("#foto-principal").addEventListener("load", () => mostrar(modo));
    window.onresize = () => mostrar(modo);
    const minis = $(".miniaturas");
    if (minis) minis.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      fotoManual = true;
      if (b.dataset.dibujo) { mostrar("dibujo"); return; }
      $("#foto-principal").src = b.dataset.foto;
      mostrar("foto");
    });
  }

  // ----- Carrito -----
  function lineas() {
    return carrito.leer().map((it, idx) => {
      const p = PRODUCTOS.find((x) => x.id === it.pid);
      if (!p) return null;
      const v = it.vid ? p.variantes.find((x) => x.id === it.vid) : null;
      if (it.vid && !v) return null;
      const precio = v ? v.precio : p.precio;
      const detalle = v ? p.opciones.map((o) => { const val = o.valores.find((x) => x.slug === v.attrs[o.clave]); return `${nombreOpcion(o)}: ${val ? val.nombre : v.attrs[o.clave] || "—"}`; }).join(" · ") : "";
      return { idx, it, p, v, precio, detalle, total: precio * it.qty, piezas: v ? v.piezas : piezasDe(p) };
    }).filter(Boolean);
  }
  function totales(ls) {
    const subtotal = ls.reduce((a, l) => a + l.total, 0);
    const seguro = Math.round(subtotal * C.seguroEnvio); // opcional: el cliente lo elige al pagar
    const iva = Math.round(subtotal * C.iva);
    return { subtotal, seguro, iva, total: subtotal + iva, faltante: Math.max(0, C.compraMinima * 100 - subtotal) };
  }
  function urlAgregar(l) {
    const u = new URL(C.tienda + "/carrito/");
    u.searchParams.set("add-to-cart", l.p.id);
    if (l.v) { u.searchParams.set("variation_id", l.v.id); Object.entries(l.v.attrs).forEach(([k, val]) => u.searchParams.set(k, val)); }
    u.searchParams.set("quantity", l.it.qty);
    return u.toString();
  }
  function textoWhatsApp(ls, t) {
    return "Hola, quiero hacer este pedido:\n\n" + ls.map((l) => `• ${l.it.qty} × ${l.p.nombre}${l.detalle ? " (" + l.detalle + ")" : ""} = ${pesos(l.total)}`).join("\n") +
      `\n\nSubtotal: ${pesos(t.subtotal)} + IVA\nTotal estimado: ${pesos(t.total)} (sin envío)\n\nMi código postal es: `;
  }
  function paginaCarrito() {
    const ls = lineas();
    const t = totales(ls);
    if (!ls.length) {
      main.innerHTML = `<div class="contenedor"><nav class="migas"><a href="#/">Inicio</a> › Carrito</nav>
        <div class="vacio"><h1>Tu carrito está vacío</h1><p>Busca lo que necesitas o explora el catálogo.</p><a class="boton" href="#/catalogo">Ver catálogo</a></div></div>`;
      return;
    }
    const pct = Math.min(100, (t.subtotal / (C.compraMinima * 100)) * 100);
    main.innerHTML = `
    <div class="contenedor">
      <nav class="migas"><a href="#/">Inicio</a> › Carrito</nav>
      <h1>Tu carrito</h1>
      <div class="carrito">
        <section id="lineas">
          ${ls.map((l) => `
          <div class="linea-carrito">
            <img src="${esc(img((l.v && l.v.img) || l.p.thumb))}" alt="">
            <div>
              <a href="#/producto/${esc(l.p.slug)}">${esc(l.p.nombre)}</a>
              ${l.detalle ? `<small>${esc(l.detalle)}</small>` : ""}
              <small>${pesos(l.precio)} + IVA por paquete${l.piezas ? ` · ${(l.piezas * l.it.qty).toLocaleString("es-MX")} piezas en total` : ""}</small>
            </div>
            <div class="linea-carrito__der">
              <div class="cantidad"><button aria-label="Menos" data-idx="${l.idx}" data-q="-1">−</button><input type="number" min="1" value="${l.it.qty}" data-idx="${l.idx}" aria-label="Cantidad"><button aria-label="Más" data-idx="${l.idx}" data-q="1">+</button></div>
              <b>${pesos(l.total)}</b>
              <button class="quitar" data-quitar="${l.idx}">Quitar</button>
            </div>
          </div>`).join("")}
          <a href="#/catalogo" style="color:var(--verde);font-weight:600;text-decoration:none">← Seguir comprando</a>
        </section>
        <aside class="resumen">
          <h2 style="font-size:22px">Resumen</h2>
          ${t.faltante ? `<div class="minimo">Te faltan <b>${pesos(t.faltante)}</b> para la compra mínima de $${C.compraMinima} + IVA.<div class="barra"><span style="width:${pct}%"></span></div></div>` : ""}
          <div class="resumen__fila"><span>Productos</span><span>${pesos(t.subtotal)}</span></div>
          <div class="resumen__fila"><span>IVA (${C.iva * 100}%)</span><span>${pesos(t.iva)}</span></div>
          <div class="resumen__fila"><span>Envío</span><span>Se calcula al pagar</span></div>
          <div class="resumen__fila resumen__fila--total"><span>Total estimado</span><span>${pesos(t.total)}</span></div>
          <p class="aviso-suave">Opcional al pagar: seguro de envío de ${pesos(t.seguro)} (${C.seguroEnvio * 100}%).</p>
          <button class="boton boton--verde boton--ancho" id="pagar" ${t.faltante ? "disabled" : ""}>Pagar en línea</button>
          <a class="boton boton--wa boton--ancho" target="_blank" rel="noopener" href="${waLink(textoWhatsApp(ls, t))}">Enviar pedido por WhatsApp</a>
          <div class="pagos"><span>Tarjeta de crédito/débito</span><span>Efectivo en tiendas</span><span>Transferencia Banorte</span></div>
          <p class="aviso-suave">El pago se hace en nuestra tienda segura, con tu cuenta de siempre. ¿Necesitas factura? Pon tu RFC al pagar.</p>
        </aside>
      </div>
    </div>`;
    const sec = $("#lineas");
    sec.addEventListener("click", (e) => {
      const d = e.target.dataset;
      if (d.q) { const it = carrito.leer()[+d.idx]; carrito.cambiar(+d.idx, it.qty + +d.q); paginaCarrito(); }
      if (d.quitar !== undefined) { carrito.cambiar(+d.quitar, 0); paginaCarrito(); }
    });
    sec.addEventListener("change", (e) => { if (e.target.dataset.idx) { carrito.cambiar(+e.target.dataset.idx, Math.max(1, parseInt(e.target.value, 10) || 1)); paginaCarrito(); } });
    $("#pagar").addEventListener("click", () => irAPagar(ls));
  }
  function irAPagar(ls) {
    if (C.modoPago === "directo") {
      const lista = ls.map((l) => `${l.v ? l.v.id : l.p.id}:${l.it.qty}`).join(",");
      location.href = `${C.tienda}/?bya_carrito=${encodeURIComponent(lista)}`;
      return;
    }
    // Modo manual: cada producto se agrega a la tienda en una pestaña nueva
    const m = document.createElement("div");
    m.className = "modal";
    m.innerHTML = `<div class="modal__caja" role="dialog" aria-modal="true" aria-labelledby="t-modal">
      <h2 id="t-modal">Pasa tus productos a la caja</h2>
      <p>Da clic en cada producto para agregarlo a la caja de pago (se abre en otra pestaña). Cuando termines, da clic en <b>Ir a pagar</b>.</p>
      <ul class="modal__lista">${ls.map((l, i) => `<li><span>${l.it.qty} × ${esc(l.p.nombre)}${l.detalle ? `<br><small style="color:var(--gris)">${esc(l.detalle)}</small>` : ""}</span>
        <a class="boton boton--claro" data-paso="${i}" target="_blank" rel="noopener" href="${esc(urlAgregar(l))}">Agregar</a></li>`).join("")}</ul>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <a class="boton boton--verde" target="_blank" rel="noopener" href="${esc(C.tienda)}/checkout/">Ir a pagar</a>
        <button class="boton boton--borde" data-cerrar>Cerrar</button>
      </div></div>`;
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.dataset.cerrar !== undefined) m.remove();
      if (e.target.dataset.paso !== undefined) { e.target.textContent = "Agregado ✓"; e.target.closest("li").classList.add("hecho"); }
    });
  }

  // ----- Páginas de información -----
  const PREGUNTAS = [
    ["¿Hay compra mínima?", `Sí. La compra mínima es de $${C.compraMinima} pesos más IVA.`],
    ["¿Hay compra máxima?", "Algunos artículos tienen topes. Si necesitas grandes volúmenes, contacta a un ejecutivo de ventas."],
    ["¿Puedo pedir muestras?", `Sí. La mayoría de los productos tiene muestras sin costo; solo pagas el envío. Pídelas a ${C.correoServicio}.`],
    ["¿Qué tan rápido surten mi pedido?", "Los pedidos se surten de 1 a 2 días hábiles después de recibir el pago. Te mandamos la guía para rastrear tu paquete. El tiempo en paquetería es aproximadamente: local hasta 7 días hábiles, nacional hasta 14 días hábiles."],
    ["¿Puedo escoger la paquetería?", "Sí, en la mayoría de los casos. Avísale a un ejecutivo al hacer tu pedido; sería flete por cobrar a domicilio."],
    ["¿Envían fuera de México?", "Sí. Los impuestos, aranceles y fletes corren por cuenta del cliente. Contacta a un representante para cotizarlo."],
    ["¿El IVA se cobra aunque no necesite factura?", "Sí. Sin factura te damos una nota de venta con IVA incluido. Por eso en este sitio te mostramos siempre el precio con IVA."],
    ["¿Cómo pido factura?", "Al pagar, llena tu RFC, razón social y uso de CFDI. Si ya tienes cuenta, se guardan para la próxima vez."],
    ["¿Qué formas de pago aceptan?", "Tarjeta de crédito o débito, efectivo en tiendas de conveniencia (imprimes un recibo y pagas en la tienda) y transferencia o depósito a Banorte."],
    ["¿Es seguro pagar en línea?", "Sí. El pago con tarjeta se procesa con Openpay de BBVA y el sitio usa conexión segura (SSL)."],
    ["¿Cómo leo las medidas de las bolsas?", "Si son 3 medidas: ancho × fuelle × alto. Si son 2: ancho × alto. En rollos de papel: largo × ancho. Puede haber pequeñas variaciones por tolerancias de fabricación."],
    ["¿Por qué varía un poco el color?", "Es normal que haya mínimas variaciones de tono entre lotes de fabricación. Los papeles impresos también pueden despintarse con roce, humedad o líquidos."],
    ["¿Venden con impresión personalizada?", "Sí. Ve la sección de Impresión personalizada o escríbenos para cotizar."],
    ["Recibí mi pedido dañado, ¿qué hago?", "Contáctanos y te damos instrucciones para resolverlo."],
    ["¿Puedo devolver mercancía?", "Ninguna mercancía puede devolverse para reemplazo o crédito sin autorización previa. Consulta los términos y condiciones."],
    ["¿Venden mis datos?", "No. No vendemos, compartimos ni rentamos tu información. Consulta el aviso de privacidad."],
  ];
  function paginaPreguntas() {
    main.innerHTML = `<div class="pagina"><nav class="migas"><a href="#/">Inicio</a> › Preguntas frecuentes</nav>
      <h1>Preguntas frecuentes</h1>
      <div class="acordeon">${PREGUNTAS.map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${esc(a)}</div></details>`).join("")}</div>
      <p>¿No encontraste tu respuesta? <a href="${waLink("Hola, tengo una pregunta:")}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a> o llámanos al ${C.telefonos.join(" o ")}.</p></div>`;
  }
  function datosBanco() {
    const b = C.banco;
    const fila = (t, v) => `<p class="dato-copiar"><span>${t}: <b>${v}</b></span><button data-copiar="${v}">Copiar</button></p>`;
    return `<div class="tarjeta-info"><h3>Transferencia o depósito</h3><p>${b.nombre} · ${b.titular}</p>${fila("RFC", b.rfc)}${fila("CLABE", b.clabe)}${fila("Cuenta", b.cuenta)}<p class="aviso-suave">Usa tu número de pedido como referencia.</p></div>`;
  }
  function paginaComoComprar() {
    main.innerHTML = `<div class="pagina"><nav class="migas"><a href="#/">Inicio</a> › Cómo comprar</nav>
      <h1>Cómo comprar</h1>
      ${pasosCompra()}
      <h2 style="margin-top:32px">Formas de pago</h2>
      <div class="tarjetas-info">
        <div class="tarjeta-info"><h3>Tarjeta de crédito o débito</h3><p>Visa, Mastercard y American Express. Pago seguro con Openpay de BBVA.</p></div>
        <div class="tarjeta-info"><h3>Efectivo en tiendas</h3><p>Al terminar tu pedido imprimes un recibo y pagas en una tienda de conveniencia. Te confirmamos por correo.</p></div>
        ${datosBanco()}
      </div>
      <h2>Otras formas de pedir</h2>
      <p>También puedes pedir por <a target="_blank" rel="noopener" href="${waLink("Hola, quiero hacer un pedido.")}">WhatsApp</a>, por teléfono al ${C.telefonos.join(" o ")}, o en mostrador en nuestra fábrica: ${esc(C.direccion)}.</p>
      <h2>Tu cuenta</h2>
      <p>Con una cuenta guardas tus datos de facturación y direcciones, y ves tus pedidos anteriores. Puedes crearla al pagar o desde <a target="_blank" rel="noopener" href="${esc(C.tienda)}/my-account/">Mi cuenta</a>.</p></div>`;
  }
  function paginaImpresiones() {
    main.innerHTML = `<div class="pagina"><nav class="migas"><a href="#/">Inicio</a> › Impresión personalizada</nav>
      <h1>Bolsas con tu logo</h1>
      <p>Tenemos dos formas de imprimir tus bolsas:</p>
      <div class="tarjetas-info">
        <div class="tarjeta-info"><h3>Bolsas con asa · Serigrafía</h3><p>Se imprime la bolsa ya fabricada.</p><p><b>Mínimo: 250 bolsas</b></p><p>De 1 color a 1 cara, hasta 4 colores a 2 caras.</p></div>
        <div class="tarjeta-info"><h3>Bolsas con asa · En máquina</h3><p>La bolsa se imprime al fabricarla.</p><p><b>Mínimo: 5,000 bolsas</b></p><p>1, 2 o 3 colores con cobertura completa.</p></div>
        <div class="tarjeta-info"><h3>Cintilla y pouches · Serigrafía</h3><p>Con o sin ventana. Se imprime la bolsa ya fabricada.</p><p><b>Mínimo: 500 bolsas</b></p><p>De 1 color a 1 cara, hasta 4 colores a 2 caras.</p></div>
        <div class="tarjeta-info"><h3>Cintilla y pouches · En máquina</h3><p>La bolsa se imprime al fabricarla.</p><p><b>Mínimo: 25,000 bolsas</b></p><p>De 1 a 4 colores con cobertura completa.</p></div>
      </div>
      <h2>Para cotizar</h2>
      <ol><li>Mándanos tu logo o diseño en <b>JPG</b>.</li><li>Dinos qué bolsa quieres y cuántas piezas.</li><li>Para imprimir, te pediremos el archivo editable en <b>Adobe Illustrator</b>.</li></ol>
      <p><a class="boton boton--wa" target="_blank" rel="noopener" href="${waLink("Hola, quiero cotizar bolsas con mi logo.")}">Cotizar por WhatsApp</a>
      <a class="boton boton--borde" href="mailto:${C.correoVentas}?subject=Cotización de impresión personalizada">Cotizar por correo</a></p></div>`;
  }
  function paginaContacto() {
    main.innerHTML = `<div class="pagina"><nav class="migas"><a href="#/">Inicio</a> › Contacto</nav>
      <h1>Contacto</h1>
      <div class="tarjetas-info">
        <div class="tarjeta-info"><h3>WhatsApp</h3><p>La forma más rápida.</p><a class="boton boton--wa" target="_blank" rel="noopener" href="${waLink("Hola, necesito información.")}">Escribir</a></div>
        <div class="tarjeta-info"><h3>Teléfono</h3>${C.telefonos.map((t) => `<p><a href="tel:+52${t.replace(/\D/g, "")}">${t}</a></p>`).join("")}<p class="aviso-suave">${C.horario}</p></div>
        <div class="tarjeta-info"><h3>Correo</h3><p><a href="mailto:${C.correoVentas}">${C.correoVentas}</a></p><p class="aviso-suave">Muestras: <a href="mailto:${C.correoServicio}">${C.correoServicio}</a></p></div>
        <div class="tarjeta-info"><h3>Fábrica y mostrador</h3><p>${esc(C.direccion)}</p><p><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Bolsas y Artefactos, " + C.direccion)}">Ver en Google Maps →</a></p></div>
        ${datosBanco()}
      </div></div>`;
  }
  const GUIA_ASA = [
    ["Asa torcida", "Gem", "5.25 × 3.25 × 8.38", "13.3 × 8.2 × 21.6", "Sí", "No"],
    ["Asa torcida", "Vino", "5.25 × 3.25 × 13", "13.3 × 8.2 × 33.6", "Sí", "No"],
    ["Asa torcida", "Tempo / Jade", "8 × 4.25 × 10.25", "20.3 × 12.0 × 26.0", "Sí", "No"],
    ["Asa torcida", "Missy", "10 × 5 × 13", "25.5 × 12.7 × 33.0", "Sí", "No"],
    ["Asa torcida", "Traveler", "13 × 6 × 16", "33.0 × 15.2 × 40.0", "Sí", "No"],
    ["Asa torcida", "Regal", "12 × 9 × 15.75", "30.5 × 23.0 × 40.0", "Sí", "Sí"],
    ["Asa torcida", "Nona", "14.2 × 9.85 × 11.82", "36.0 × 25.0 × 30.0", "Sí", "No"],
    ["Asa torcida", "Tote", "16 × 6 × 12", "40.6 × 15.2 × 30.5", "Sí", "No"],
    ["Asa torcida", "Debonair", "16 × 6 × 15.75", "40.6 × 15.2 × 40.0", "No", "Sí"],
    ["Asa torcida", "Downtowner", "16 × 6 × 19.25", "40.6 × 15.2 × 48.3", "Sí", "Sí"],
    ["Asa troquelada", "Chica recortada (tipo sobre)", "7 × 2.4 × 11.4", "18.0 × 6.0 × 29.0", "Sí", "No"],
    ["Asa troquelada", "Mediana recortada (tipo sobre)", "9.4 × 4 × 15.7", "24.0 × 10.0 × 40.0", "Sí", "No"],
    ["Asa troquelada", "Die cut (fondo cuadrado)", "11 × 6 × 11", "28.0 × 15.2 × 28.0", "Sí", "No"],
    ["Asa plana", "#29 asa doblada hacia adentro", "14.2 × 9.44 × 11.18", "36.0 × 24.0 × 29.0", "Sí", "No"],
  ];
  function paginaGuiaAsa() {
    main.innerHTML = `<div class="pagina"><nav class="migas"><a href="#/">Inicio</a> › Guía de tamaños</nav>
      <h1>Guía de tamaños de bolsas con asa</h1>
      <p>Medidas en ancho × fuelle × alto. Da clic en un modelo para ver precios.</p>
      <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Tipo</th><th>Modelo</th><th>Pulgadas</th><th>Centímetros</th><th>Kraft</th><th>Blanco</th></tr></thead>
      <tbody>${GUIA_ASA.map((r) => `<tr><td>${r[0]}</td><td><a href="#/catalogo?q=${encodeURIComponent("asa " + r[1].split(/[ (/]/)[0])}">${r[1]}</a></td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td></tr>`).join("")}</tbody></table></div>
      <p class="aviso-suave">Algunos modelos y colores pueden requerir confirmar existencias. <a target="_blank" rel="noopener" href="${esc(C.tienda)}/guia-tamanos-asa4-2025/">Ver la guía completa en la tienda</a>.</p></div>`;
  }
  function paginaNoEncontrada() {
    main.innerHTML = `<div class="contenedor"><div class="vacio" style="margin-top:32px"><h1>No encontramos esta página</h1><p>Puede que el producto ya no esté disponible.</p><a class="boton" href="#/catalogo">Ver catálogo</a></div></div>`;
  }

  // ---------- Buscador del encabezado con sugerencias ----------
  function iniciarBuscador() {
    const input = $("#buscar"), caja = $("#sugerencias");
    let elegido = -1;
    const cerrar = () => { caja.hidden = true; elegido = -1; };
    input.addEventListener("input", () => {
      const q = input.value.trim();
      if (q.length < 2) return cerrar();
      const res = buscar(q).sort((a, b) => b.s - a.s);
      caja.innerHTML = res.slice(0, 6).map((r) => `
        <a class="sugerencia" role="option" href="#/producto/${esc(r.p.slug)}">
          <img src="${esc(img(r.p.thumb))}" alt=""><span>${esc(r.p.nombre)}<small>${pesos(r.p.vmin)} + IVA${r.p.ppMin ? " · " + pesos(r.p.ppMin) + " por pieza" : ""}</small></span>
        </a>`).join("") + `<a class="sugerencia sugerencia--todas" href="#/catalogo?q=${encodeURIComponent(q)}">${res.length ? `Ver los ${res.length} resultados` : "Sin resultados exactos · buscar de todos modos"}</a>`;
      caja.hidden = false; elegido = -1;
    });
    input.addEventListener("keydown", (e) => {
      const ops = $$(".sugerencia", caja);
      if (caja.hidden || !ops.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        elegido = (elegido + (e.key === "ArrowDown" ? 1 : -1) + ops.length) % ops.length;
        ops.forEach((o, i) => o.setAttribute("aria-selected", i === elegido));
      } else if (e.key === "Enter" && elegido >= 0) { e.preventDefault(); location.hash = ops[elegido].getAttribute("href"); cerrar(); input.blur(); }
      else if (e.key === "Escape") cerrar();
    });
    $("#buscador").addEventListener("submit", (e) => {
      e.preventDefault(); cerrar();
      location.hash = "#/catalogo?q=" + encodeURIComponent(input.value.trim());
    });
    caja.addEventListener("click", () => { cerrar(); input.blur(); });
    document.addEventListener("click", (e) => { if (!e.target.closest("#buscador")) cerrar(); });
  }

  // ---------- Navegación ----------
  function ruta() {
    const h = location.hash.replace(/^#/, "") || "/";
    const [camino, qs = ""] = h.split("?");
    const partes = camino.split("/").filter(Boolean);
    document.title = "Bolsas y Artefactos | Bolsas de papel, pouches y empaques para comida";
    const fam = new URLSearchParams(qs).get("familia");
    $$("#menu a").forEach((a) => a.classList.toggle("activo", (partes[0] === "catalogo" && a.dataset.familia === fam) || (!partes[0] && a.dataset.familia === "inicio")));
    if (!partes.length) paginaInicio();
    else if (partes[0] === "catalogo") paginaCatalogo(qs);
    else if (partes[0] === "producto") paginaProducto(decodeURIComponent(partes[1] || ""));
    else if (partes[0] === "carrito") paginaCarrito();
    else if (partes[0] === "preguntas") paginaPreguntas();
    else if (partes[0] === "como-comprar") paginaComoComprar();
    else if (partes[0] === "impresiones") paginaImpresiones();
    else if (partes[0] === "contacto") paginaContacto();
    else if (partes[0] === "guia-asa") paginaGuiaAsa();
    else paginaNoEncontrada();
    if (partes[0] !== "catalogo" || !ruta.enCatalogo) window.scrollTo(0, 0);
    ruta.enCatalogo = partes[0] === "catalogo";
  }

  // ---------- Arranque ----------
  function iniciar() {
    $("#logo").src = C.tienda + "/wp-content/uploads/2015/11/krafto-bolsas-y-artefactos-logo-full.png";
    $("#logo").onerror = function () { this.replaceWith(Object.assign(document.createElement("b"), { textContent: "Bolsas y Artefactos", style: "font-family:Fraunces,serif;font-size:22px;color:#5b4630" })); };
    $("#link-cuenta").href = C.tienda + "/my-account/";
    $("#link-terminos").href = C.tienda + "/terminos-y-condiciones/";
    $("#link-privacidad").href = C.tienda + "/aviso-de-privacidad/";
    $("#wa-flotante").href = waLink("Hola Bolsas y Artefactos, necesito información.");
    $("#anio").textContent = new Date().getFullYear();
    $("#pie-contacto").innerHTML = `${esc(C.direccion)}<br>Tel. ${C.telefonos.join(" · ")}<br><a href="mailto:${C.correoVentas}">${C.correoVentas}</a><br>${C.horario}<br><a href="#/contacto">Más formas de contacto →</a>`;
    $("#menu").innerHTML = `<a href="#/" data-familia="inicio">Inicio</a>` +
      FAMILIAS.map((f) => `<a href="#/catalogo?familia=${f.id}" data-familia="${f.id}">${f.corto || f.nombre}</a>`).join("");
    main.innerHTML = `<div class="cargando">Cargando catálogo…</div>`;
    actualizarGlobo();
    iniciarBuscador();

    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-agregar]");
      if (b) { carrito.agregar(+b.dataset.agregar, 0, 1); avisar(`Agregado al carrito ✓ <a href="#/carrito">Ver carrito</a>`); }
      const c = e.target.closest("[data-copiar]");
      if (c) { navigator.clipboard && navigator.clipboard.writeText(c.dataset.copiar); c.textContent = "Copiado ✓"; }
    });
    window.addEventListener("storage", actualizarGlobo);
    // Si una foto no carga en la tienda, prueba la foto grande y luego un dibujo de reemplazo
    document.addEventListener("error", (e) => {
      const i = e.target;
      if (i.tagName !== "IMG") return;
      if (!i.dataset.f1 && /-\d+x\d+\.\w+$/.test(i.src)) { i.dataset.f1 = "1"; i.src = i.src.replace(/-\d+x\d+(\.\w+)$/, "$1"); }
      else if (!i.dataset.f2) { i.dataset.f2 = "1"; i.src = "img/icono.svg"; }
    }, true);

    const marcas = fetch("data/marcas.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const extra = fetch("data/medidas-extra.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    fetch("data/catalogo.json")
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(async (d) => { MARCAS = await marcas; MEDIDAS_EXTRA = await extra; preparar(d); window.addEventListener("hashchange", ruta); ruta(); })
      .catch(() => { main.innerHTML = `<div class="contenedor"><div class="vacio" style="margin-top:32px"><h1>No pudimos cargar el catálogo</h1><p>Intenta de nuevo en un momento.</p></div></div>`; });
  }
  iniciar();
})();
