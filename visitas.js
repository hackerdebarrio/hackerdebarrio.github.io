// Cuenta las visitas con GoatCounter: sin cookies y sin guardar la IP. El panel está en hackerdebarrio.goatcounter.com
// La página de privacidad promete que lo que se escribe en el buscador no sale del navegador, y la dirección de la
// página lo lleva (?q=…). Por eso aquí se quita de la dirección y del origen antes de mandar nada.
// Para no contar tus propias visitas en un navegador: abre la web con #no-contarme al final. #contarme lo deshace.
(() => {
  "use strict";
  const PANEL = "https://hackerdebarrio.goatcounter.com/count";
  // Versión fija con su huella: si alguien cambiara el archivo, el navegador no lo ejecuta
  const GUION = "https://gc.zgo.at/count.v5.js";
  const HUELLA = "sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ";
  const DE_CAMPANA = new Set(["ref", "utm_source", "utm_campaign"]);

  const soloCampana = (busqueda) => {
    const limpios = [...new URLSearchParams(busqueda)].filter(([clave]) => DE_CAMPANA.has(clave));
    return limpios.length ? `?${new URLSearchParams(limpios)}` : "";
  };
  const origenExterno = (origen) => {
    try { return new URL(origen).host === location.host ? "" : origen; } catch { return ""; }
  };
  const limpiar = (datos) => ({
    ...datos,
    p: String(datos.p).split("?")[0],
    q: soloCampana(datos.q),
    r: origenExterno(datos.r),
    s: window.screen.width,
  });

  const cuandoSeVea = (accion) => {
    if (document.visibilityState === "visible") return accion();
    const mirar = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", mirar);
      accion();
    };
    document.addEventListener("visibilitychange", mirar);
  };

  // El interruptor de GoatCounter solo se mira al cargar la página, avisa en inglés y cambia cada vez que se abre.
  // Este vale también con la web ya abierta o con un bloqueador, y abrirlo dos veces no lo deshace.
  const NO_CONTAR = "skipgc"; // La clave que lee GoatCounter
  const ORDENES = { "#no-contarme": false, "#toggle-goatcounter": false, "#contarme": true };

  const guardarEleccion = (contar) => {
    try {
      if (contar) localStorage.removeItem(NO_CONTAR);
      else localStorage.setItem(NO_CONTAR, "t");
      return true;
    } catch { return false; }
  };
  const boton = (texto, principal, accion) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.style.cssText = "height:44px;padding:0 16px;border-radius:10px;font-family:inherit;font-size:16px;font-weight:500;cursor:pointer;" +
      (principal ? "border:0;background:#F3F2EC;color:#15171A" : "border:1px solid rgba(243,242,236,.2);background:transparent;color:#F3F2EC");
    b.addEventListener("click", accion);
    return b;
  };
  const avisar = (contar, guardado) => {
    document.getElementById("aviso-visitas")?.remove();
    const caja = document.createElement("div");
    caja.id = "aviso-visitas";
    caja.setAttribute("role", "alert");
    caja.style.cssText = "position:fixed;z-index:9999;left:16px;right:16px;top:16px;max-width:440px;margin:0 auto;padding:20px;" +
      "border-radius:14px;border:1px solid rgba(243,242,236,.2);background:#23262B;color:#F3F2EC;font:400 17px/1.45 'Bricolage Grotesque',system-ui,sans-serif";
    const texto = document.createElement("p");
    texto.style.cssText = "margin:0 0 16px";
    texto.textContent = !guardado ? "Este navegador no deja guardar la elección. Prueba sin el modo privado."
      : contar ? "Tus visitas vuelven a contar en este navegador."
        : "Listo. Tus visitas ya no cuentan en este navegador.";
    const fila = document.createElement("div");
    fila.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    fila.append(boton("Entendido", true, () => caja.remove()));
    if (guardado) fila.append(boton(contar ? "No contarme" : "Volver a contarme", false, () => elegir(!contar)));
    caja.append(texto, fila);
    document.body.append(caja);
  };
  const elegir = (contar) => avisar(contar, guardarEleccion(contar));
  const mirarOrden = () => {
    const orden = location.hash;
    if (!Object.hasOwn(ORDENES, orden)) return;
    // Se quita de la dirección para que vuelva a funcionar si se abre otra vez
    history.replaceState(history.state, "", location.pathname + location.search);
    elegir(ORDENES[orden]);
  };
  mirarOrden();
  window.addEventListener("hashchange", mirarOrden);

  window.goatcounter = { no_onload: true, endpoint: PANEL };
  const guion = document.createElement("script");
  guion.async = true;
  guion.crossOrigin = "anonymous";
  guion.integrity = HUELLA;
  guion.src = GUION;
  guion.addEventListener("load", () => {
    const original = window.goatcounter.get_data;
    // Sin poder limpiar los datos no se manda nada
    if (typeof original !== "function") return;
    window.goatcounter.get_data = (vars) => limpiar(original(vars));
    cuandoSeVea(() => window.goatcounter.count());
  });
  document.head.append(guion);
})();
