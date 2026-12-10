/* Dibujo a escala de cada producto con sus medidas.
   Se usa cuando no hay una foto donde se vea la bolsa de frente.
   window.dibujoProducto(producto, nombreDelColor) -> texto SVG */
(() => {
  "use strict";
  const VB_W = 520, VB_H = 440;
  const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString("es-MX", { maximumFractionDigits: 1 });
  const pulg = (cm) => fmt(cm / 2.54);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function colores(nombreColor, p) {
    const n = norm(nombreColor);
    if (/transparente\s*\/\s*plata/.test(n)) return { f: "#dfe6eb", l: "#8fa3b0", transp: false };
    if (/transp|cristal|clear/.test(n)) return { f: "rgba(214,228,238,.55)", l: "#8fa3b0", transp: true };
    if (/negr/.test(n)) return { f: "#34302c", l: "#14110f" };
    if (/blanc/.test(n)) return { f: "#f7f4ef", l: "#b9b0a2" };
    if (/oro|dorad/.test(n)) return { f: "#d9b960", l: "#9c7f2e" };
    if (/plata|metal|alumin/.test(n)) return { f: "#ccd3d9", l: "#8a959e" };
    if (/caoba|roj/.test(n)) return { f: "#8f4f33", l: "#5e3220" };
    if (/cana|bagazo/.test(n)) return { f: "#efe6d2", l: "#b7a789" };
    if (/kraft|natural|cafe/.test(n) || !n) {
      if (!n && p && p.familias.includes("pouches")) return { f: "#ccd3d9", l: "#8a959e" };
      if (!n && p && /alumin/.test(norm(p.nombre))) return { f: "#ccd3d9", l: "#8a959e" };
      return { f: "#c99f6b", l: "#8a6a42" };
    }
    return { f: "#c99f6b", l: "#8a6a42" };
  }

  function tipoDe(p) {
    const n = norm(p.nombre + " " + p.tipos.join(" ") + " " + (p.catNombres || []).join(" "));
    const k = p.medidas.lista.length;
    if (/plato/.test(n)) return k === 1 ? "plato" : "plato-rect";
    if (/rollo|waxflex/.test(n)) return "rollo";
    if (/bandeja|cesta/.test(n)) return "bandeja";
    if (/almeja|concha/.test(n)) return "caja";
    if (/saco/.test(n)) return k === 3 ? "saco" : "plana";
    if (p.familias.includes("hornear") || /hoja|tapa/.test(n)) return "hoja";
    if (/\basa\b/.test(n) && k === 3) return "asa";
    if (p.familias.includes("pouches") || p.familias.includes("cafe") || /pouch|stand ?up|stdup|sellos|vacio/.test(n)) return k === 3 ? "standup" : "pouch";
    return k === 3 ? "bolsa" : k === 1 ? "hoja" : "plana";
  }

  // Línea de medida con su etiqueta
  function cota(x1, y1, x2, y2, texto, lado, color = "#3e2f20") {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const nx = (-dy / L) * 7, ny = (dx / L) * 7;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const [lx, ly] = { abajo: [mx, my + 22], arriba: [mx, my - 22], izq: [mx - 12, my], der: [mx + 12, my], diag: [mx + 16, my - 16] }[lado];
    const ancho = texto.length * 7.4 + 20;
    const ax = lado === "izq" ? lx - ancho : lado === "der" || lado === "diag" ? lx : lx - ancho / 2;
    return `<g class="cota-svg">
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.6" stroke-dasharray="5 4"/>
      <line x1="${x1 - nx}" y1="${y1 - ny}" x2="${x1 + nx}" y2="${y1 + ny}" stroke="${color}" stroke-width="2"/>
      <line x1="${x2 - nx}" y1="${y2 - ny}" x2="${x2 + nx}" y2="${y2 + ny}" stroke="${color}" stroke-width="2"/>
      <rect x="${ax}" y="${ly - 13}" width="${ancho}" height="26" rx="13" fill="${color}"/>
      <text x="${ax + ancho / 2}" y="${ly + 5}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13.5" fill="#fff">${esc(texto)}</text>
    </g>`;
  }
  const etiqueta = (m) => `${m.nombre} ${fmt(m.cm)} cm (${pulg(m.cm)}″)`;

  window.dibujoProducto = function (p, nombreColor) {
    const med = p.medidas;
    if (!med) return "";
    const tipo = tipoDe(p);
    const c = colores(nombreColor, p);
    const by = (...ns) => med.lista.find((x) => ns.includes(x.nombre));
    const ventana = /ventana/.test(norm(p.nombre + " " + (nombreColor || "")));
    let cuerpo = "", cotas = "";

    if (tipo === "plato" || (tipo === "hoja" && med.lista.length === 1)) {
      const d = med.lista[0], r = 150;
      const cx = VB_W / 2, cy = VB_H / 2 - 10;
      cuerpo = tipo === "plato"
        ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c.f}" stroke="${c.l}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r * 0.78}" fill="none" stroke="${c.l}" stroke-width="1.2" opacity=".6"/>`
          + (/divis/.test(norm(p.nombre)) ? `<path d="M${cx - r * 0.78} ${cy} H${cx + r * 0.78} M${cx} ${cy} V${cy + r * 0.78}" stroke="${c.l}" stroke-width="2" opacity=".7"/>` : "")
        : `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="${c.f}" stroke="${c.l}" stroke-width="2"/>`;
      cotas = cota(cx - r, cy + r + 24, cx + r, cy + r + 24, etiqueta(d), "abajo");
      return envolver(cuerpo + cotas, p, tipo);
    }
    if (tipo === "rollo") {
      const d = med.lista[0], w = 300, h = 110, x = (VB_W - w) / 2, y = VB_H / 2 - h / 2 - 10;
      cuerpo = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.f}" stroke="${c.l}" stroke-width="2"/>
        <ellipse cx="${x}" cy="${y + h / 2}" rx="22" ry="${h / 2}" fill="${c.f}" stroke="${c.l}" stroke-width="2"/>
        <ellipse cx="${x}" cy="${y + h / 2}" rx="7" ry="16" fill="#8a7a63"/>
        <ellipse cx="${x + w}" cy="${y + h / 2}" rx="22" ry="${h / 2}" fill="${c.f}" stroke="${c.l}" stroke-width="2"/>
        <path d="M${x + w} ${y + h} q 40 10 70 40" fill="none" stroke="${c.l}" stroke-width="2"/>`;
      cotas = cota(x, y + h + 34, x + w, y + h + 34, etiqueta(d), "abajo");
      return envolver(cuerpo + cotas, p, tipo);
    }

    // Formas planas vistas de frente (2 medidas) o en 3D (3 medidas)
    let W, H, D = null;
    if ((tipo === "caja" || tipo === "bandeja") && med.lista.length === 2) { W = med.lista[0]; H = med.lista[1]; }
    else if (tipo === "caja" || tipo === "bandeja") { W = by("Largo", "Ancho"); H = by("Alto"); D = med.lista.find((x) => x !== W && x !== H); }
    else if (tipo === "hoja" || tipo === "plato-rect") { W = med.lista[0]; H = med.lista[1]; }
    else { W = by("Ancho") || med.lista[0]; H = by("Alto") || med.lista.find((x) => x !== W); D = med.lista.find((x) => x !== W && x !== H) || null; }
    if (!W || !H) return "";

    const k = 0.55, ang = Math.PI / 6;
    const ox0 = D ? D.cm * k * Math.cos(ang) : 0, oy0 = D ? D.cm * k * Math.sin(ang) : 0;
    const asa = tipo === "asa" ? H.cm * 0.32 : 0;
    const s = Math.min(300 / (W.cm + ox0), 290 / (H.cm + oy0 + asa));
    const w = W.cm * s, h = H.cm * s, ox = ox0 * s, oy = oy0 * s, ha = asa * s;
    const x0 = (VB_W - (w + ox)) / 2 - 10;
    const y0 = (VB_H + (h + oy + ha)) / 2 - 18; // base del frente
    const top = y0 - h;
    const linea = `stroke="${c.l}" stroke-width="2" stroke-linejoin="round"`;
    const sombra = `fill="rgba(0,0,0,.13)"`;

    if (D) {
      // costado (fuelle / fondo) y tapa
      cuerpo += `<polygon points="${x0 + w},${y0} ${x0 + w + ox},${y0 - oy} ${x0 + w + ox},${top - oy} ${x0 + w},${top}" fill="${c.f}" ${linea}/>`;
      cuerpo += `<polygon points="${x0 + w},${y0} ${x0 + w + ox},${y0 - oy} ${x0 + w + ox},${top - oy} ${x0 + w},${top}" ${sombra}/>`;
      if (tipo === "caja" || tipo === "bandeja") {
        cuerpo += `<polygon points="${x0},${top} ${x0 + w},${top} ${x0 + w + ox},${top - oy} ${x0 + ox},${top - oy}" fill="${c.f}" ${linea}/>`;
        if (tipo === "bandeja") cuerpo += `<polygon points="${x0 + 8},${top - 2} ${x0 + w - 6},${top - 2} ${x0 + w + ox - 10},${top - oy + 4} ${x0 + ox + 6},${top - oy + 4}" fill="rgba(0,0,0,.18)"/>`;
        else cuerpo += `<line x1="${x0}" y1="${top + h * 0.45}" x2="${x0 + w}" y2="${top + h * 0.45}" stroke="${c.l}" stroke-width="1.5"/>`;
      } else if (tipo === "bolsa" || tipo === "asa" || tipo === "saco") {
        cuerpo += `<polyline points="${x0 + w + ox / 2},${top - oy / 2} ${x0 + w + ox / 2},${y0 - oy / 2 - h * 0.12}" fill="none" stroke="${c.l}" stroke-width="1.2" opacity=".6"/>`;
      }
    }
    // frente
    if (tipo === "bandeja") {
      cuerpo += `<polygon points="${x0},${top} ${x0 + w},${top} ${x0 + w - w * 0.06},${y0} ${x0 + w * 0.06},${y0}" fill="${c.f}" ${linea}/>`;
    } else {
      const r = tipo === "pouch" || tipo === "standup" ? 6 : 1;
      cuerpo += `<rect x="${x0}" y="${top}" width="${w}" height="${h}" rx="${r}" fill="${c.f}" ${linea}/>`;
    }
    // detalles según el tipo
    if (tipo === "pouch" || tipo === "standup") {
      cuerpo += `<line x1="${x0 + 4}" y1="${top + h * 0.06}" x2="${x0 + w - 4}" y2="${top + h * 0.06}" stroke="${c.l}" stroke-width="1.2" opacity=".7"/>`;
      cuerpo += `<line x1="${x0 + 4}" y1="${top + h * 0.15}" x2="${x0 + w - 4}" y2="${top + h * 0.15}" stroke="${c.l}" stroke-width="2.5" opacity=".8"/>`;
      cuerpo += `<line x1="${x0 + 4}" y1="${top + h * 0.15 + 4}" x2="${x0 + w - 4}" y2="${top + h * 0.15 + 4}" stroke="${c.l}" stroke-width="1" opacity=".6"/>`;
      cuerpo += `<path d="M${x0} ${top + h * 0.1} l6 3 l-6 3 M${x0 + w} ${top + h * 0.1} l-6 3 l6 3" fill="none" stroke="${c.l}" stroke-width="1.2"/>`;
      if (tipo === "standup") cuerpo += `<path d="M${x0 + 4} ${y0 - h * 0.1} Q ${x0 + w / 2} ${y0 - h * 0.2} ${x0 + w - 4} ${y0 - h * 0.1}" fill="none" stroke="${c.l}" stroke-width="1.2" opacity=".7"/>`;
      if (/valvula|cafe/.test(norm(p.nombre))) cuerpo += `<circle cx="${x0 + w / 2}" cy="${top + h * 0.3}" r="${Math.max(5, w * 0.05)}" fill="none" stroke="${c.l}" stroke-width="1.6"/>`;
    }
    if (tipo === "bolsa" || tipo === "asa" || tipo === "plana" || tipo === "saco") {
      if (tipo !== "saco") cuerpo += `<path d="M${x0 + w / 2 - Math.min(18, w * 0.12)} ${top} a ${Math.min(18, w * 0.12)} ${Math.min(12, w * 0.08)} 0 0 0 ${2 * Math.min(18, w * 0.12)} 0" fill="#fbf8f3" stroke="${c.l}" stroke-width="1.5"/>`;
      if (tipo !== "plana") cuerpo += `<line x1="${x0}" y1="${y0 - h * 0.11}" x2="${x0 + w}" y2="${y0 - h * 0.11}" stroke="${c.l}" stroke-width="1.2" opacity=".6"/>`;
      if (tipo === "saco") cuerpo += `<line x1="${x0 + 4}" y1="${y0 - 8}" x2="${x0 + w - 4}" y2="${y0 - 8}" stroke="${c.l}" stroke-width="2" stroke-dasharray="4 4"/><line x1="${x0 + 4}" y1="${top + 8}" x2="${x0 + w - 4}" y2="${top + 8}" stroke="${c.l}" stroke-width="2" stroke-dasharray="4 4"/>`;
    }
    if (tipo === "asa") {
      const a1 = x0 + w * 0.3, a2 = x0 + w * 0.7;
      cuerpo += `<path d="M${a1} ${top + 6} C ${a1} ${top - ha * 1.25}, ${a2} ${top - ha * 1.25}, ${a2} ${top + 6}" fill="none" stroke="${c.l}" stroke-width="6" stroke-linecap="round"/>`;
    }
    if (tipo === "hoja") {
      const f = Math.min(w, h) * 0.14;
      cuerpo += `<polygon points="${x0 + w - f},${top} ${x0 + w},${top + f} ${x0 + w - f},${top + f}" fill="rgba(0,0,0,.12)" stroke="${c.l}" stroke-width="1.2"/>`;
      if (/cuadro|antigrasa|cera/.test(norm(p.nombre))) {
        for (let i = 1; i < 6; i++) cuerpo += `<line x1="${x0 + (w * i) / 6}" y1="${top}" x2="${x0 + (w * i) / 6}" y2="${y0}" stroke="${c.l}" stroke-width=".8" opacity=".35"/><line x1="${x0}" y1="${top + (h * i) / 6}" x2="${x0 + w}" y2="${top + (h * i) / 6}" stroke="${c.l}" stroke-width=".8" opacity=".35"/>`;
      }
    }
    if (ventana && (tipo === "pouch" || tipo === "standup" || tipo === "bolsa" || tipo === "plana")) {
      cuerpo += `<rect x="${x0 + w * 0.12}" y="${top + h * 0.48}" width="${w * 0.76}" height="${h * 0.16}" rx="4" fill="rgba(230,240,247,.85)" stroke="${c.l}" stroke-width="1.2"/>`;
    }

    // medidas
    cotas += cota(x0, y0 + 26, x0 + w, y0 + 26, etiqueta(W), "abajo");
    cotas += cota(x0 - 22, top, x0 - 22, y0, etiqueta(H), "izq");
    if (D) cotas += cota(x0 + w + 10, top - 8, x0 + w + ox + 10, top - oy - 8, etiqueta(D), "diag");
    return envolver(cuerpo + cotas, p, tipo);
  };

  function envolver(contenido, p, tipo) {
    return `<svg class="dibujo-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="Dibujo a escala de ${esc(p.nombre)}: ${esc(p.medidas.texto)} (${esc(p.medidas.orden)})">
      <rect width="${VB_W}" height="${VB_H}" fill="#fbf8f3"/>
      <text x="16" y="${VB_H - 14}" font-family="Inter, system-ui, sans-serif" font-size="12" fill="#6f675e">Dibujo a escala · ${esc(p.medidas.orden)}</text>
      ${contenido}
    </svg>`;
  }
})();
