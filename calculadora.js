// Cuentas de la página /calculadora/. Suma lo marcado (pasando lo mensual a anual) y lo pinta.
// No guarda nada ni lo manda a ningún sitio.
(() => {
  const formulario = document.querySelector("[data-calculadora]");
  if (!formulario) return;
  const MESES = 12;
  const ANOS = 5;
  const MAXIMO = 10000;
  const euros = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
  const centimos = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" });
  const pintar = (selector, texto) => { document.querySelector(selector).textContent = texto; };

  const anualDe = (fila) => {
    const campo = fila.querySelector("[data-precio]");
    const precio = Math.min(Math.max(Number(String(campo.value).replace(",", ".")) || 0, 0), MAXIMO);
    return campo.dataset.periodo === "mes" ? precio * MESES : precio;
  };

  const calcular = () => {
    const filas = [...formulario.querySelectorAll(".calc__fila")];
    filas.forEach((f) => f.classList.toggle("calc__fila--activa", f.querySelector("[data-marca]").checked));
    const anual = filas.filter((f) => f.querySelector("[data-marca]").checked).reduce((suma, f) => suma + anualDe(f), 0);
    pintar("[data-anual]", euros.format(anual));
    pintar("[data-mensual]", centimos.format(anual / MESES));
    pintar("[data-cinco]", euros.format(anual * ANOS));
    document.querySelector("[data-vacio]").hidden = anual > 0;
    const compartir = document.querySelector(".calc__resultado [data-compartir]");
    compartir.dataset.texto = anual > 0
      ? `Me salían ${euros.format(anual)} € al año en programas que tienen alternativa gratis. Calcula lo tuyo:`
      : "Calcula cuánto pagas al año en programas y qué alternativa gratis hace lo mismo:";
  };

  // Escribir un precio marca la fila: si lo cambias es porque lo pagas
  formulario.addEventListener("input", (ev) => {
    if (ev.target.matches("[data-precio]")) ev.target.closest(".calc__fila").querySelector("[data-marca]").checked = true;
    calcular();
  });
  formulario.addEventListener("submit", (ev) => ev.preventDefault());
  calcular();
})();
