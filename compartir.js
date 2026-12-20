// Botón «Compartir» de cada programa. En el móvil abre su menú de compartir (WhatsApp, Instagram…);
// donde no lo hay, copia el enlace. No manda nada a ningún sitio por su cuenta.
(() => {
  // El aviso que se ve y, aparte, uno que siempre está en la página para que el lector de pantalla lo lea
  const aviso = document.createElement("p");
  aviso.className = "aviso";
  aviso.setAttribute("aria-hidden", "true");
  aviso.hidden = true;
  const voz = document.createElement("p");
  voz.className = "oculto";
  voz.setAttribute("role", "status");
  document.body.append(aviso, voz);
  let reloj = 0;

  const avisar = (texto) => {
    aviso.textContent = texto;
    aviso.hidden = false;
    // Vaciar y volver a escribir hace que repita el aviso aunque el texto sea el mismo
    voz.textContent = "";
    setTimeout(() => (voz.textContent = texto), 60);
    clearTimeout(reloj);
    reloj = setTimeout(() => (aviso.hidden = true), 2600);
  };

  const copiar = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      avisar("Enlace copiado. Pégalo donde quieras");
    } catch {
      avisar(`Copia este enlace: ${url}`);
    }
  };

  document.addEventListener("click", async (ev) => {
    const boton = ev.target.closest("[data-compartir]");
    if (!boton) return;
    const url = new URL(boton.dataset.compartir, location.href).href;
    const datos = { title: boton.dataset.titulo || document.title, text: boton.dataset.texto || "", url };
    if (!navigator.share) return copiar(url);
    try {
      await navigator.share(datos);
    } catch (error) {
      // Cerrar el menú sin elegir nada no es un fallo; cualquier otra cosa, copiamos el enlace
      if (error.name !== "AbortError") copiar(url);
    }
  });
})();
