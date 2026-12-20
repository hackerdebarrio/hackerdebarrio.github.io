// La ficha de un programa, igual en todas las páginas: la pinta app.js en el navegador y la escribe
// paginas.mjs al publicar. Los datos vienen de datos.js; todo texto se escapa y solo se enlaza a https.
(function (raiz) {
  const SISTEMAS = {
    windows: "Windows", mac: "Mac", linux: "Linux", android: "Android", iphone: "iPhone",
    navegador: "Navegador", servidor: "Servidor",
  };
  const ICONO_COMPARTIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>';
  const ICONO_SALIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
  const miles = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const segura = (url) => (/^https:\/\/[^\s"'<>]+$/.test(url || "") ? url : "");
  const ruta = (h) => `/programas/${h.id}/`;
  const sistemas = (h) => (h.sistemas || []).filter((s) => SISTEMAS[s]).map((s) => SISTEMAS[s]);

  // De dónde se descarga, de más a menos directo: la página de descarga oficial comprobada,
  // la web oficial que el proyecto pone en GitHub o, si publica instaladores, su última versión en GitHub
  function oficial(h) {
    if (segura(h.descargaOficial)) return { url: h.descargaOficial, texto: "Descarga oficial", ayuda: `Descarga oficial de ${h.nombre}` };
    if (segura(h.web)) return { url: h.web, texto: "Web oficial", ayuda: `Web oficial de ${h.nombre}` };
    if (h.descarga) return { url: `${h.url}/releases/latest`, texto: "Descargar", ayuda: `Descargar ${h.nombre}: última versión en GitHub` };
    return null;
  }

  function html(h, { elegida = false } = {}) {
    if (!/^[a-z0-9-]+$/.test(h.id || "")) throw new Error(`Identificador no válido: ${h.nombre}`);
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(h.url || "")) throw new Error(`Enlace no válido: ${h.nombre}`);
    const texto = `${h.nombre}: ${h.hace}. Gratis y de código abierto, en vez de ${h.enVezDe}.`;
    const so = sistemas(h);
    const o = oficial(h);
    const boton = o ? `<a class="ficha__boton ficha__boton--oficial" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(o.ayuda)}">${esc(o.texto)}${ICONO_SALIR}</a>` : "";
    return `<article class="ficha${elegida ? " ficha--elegida" : ""}">
          <p class="ficha__vez">En vez de <s>${esc(h.enVezDe)}</s></p>
          <h3><a class="ficha__nombre" href="${ruta(h)}">${esc(h.nombre)}</a></h3>
          <p class="ficha__hace">${esc(h.hace)}</p>
          <div class="ficha__pie"><span>${miles.format(h.estrellas)} estrellas${so.length ? ` · ${esc(so.join(", "))}` : ""}</span>
            <button class="ficha__compartir" type="button" data-compartir="${ruta(h)}" data-titulo="${esc(h.nombre)}" data-texto="${esc(texto)}" aria-label="Compartir ${esc(h.nombre)}" title="Compartir">${ICONO_COMPARTIR}</button></div>
          <div class="ficha__botones">${boton}<a class="ficha__boton" href="${esc(h.url)}" target="_blank" rel="noopener noreferrer" aria-label="Ver ${esc(h.nombre)} en GitHub">GitHub${ICONO_SALIR}</a></div>
        </article>`;
  }

  raiz.FICHA = { SISTEMAS, html, oficial, sistemas, ruta, esc, segura, miles };
})(typeof window !== "undefined" ? window : globalThis);
