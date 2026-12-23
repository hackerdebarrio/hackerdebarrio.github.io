// Cuenta las visitas con GoatCounter: sin cookies y sin guardar la IP. El panel está en hackerdebarrio.goatcounter.com
// La página de privacidad promete que lo que se escribe en el buscador no sale del navegador, y la dirección de la
// página lo lleva (?q=…). Por eso aquí se quita de la dirección y del origen antes de mandar nada.
// Para no contar tus propias visitas en un navegador: abre una vez la web con #toggle-goatcounter al final.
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
