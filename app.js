// Buscador de la página principal. Los datos vienen de datos.js (generado por datos/generar.mjs).
// La portada enseña solo una selección; el resto del catálogo aparece al buscar o al elegir un tema.
(() => {
  const herramientas = window.HERRAMIENTAS || [];
  const temas = window.CATEGORIAS || [];
  const DESTACADOS = "Destacados";
  const POR_PAGINA = 24;
  const MAX_CONSULTA = 80;
  // Palabras que no ayudan a encontrar nada: «programa gratis para editar vídeo» se queda en «editar vídeo»
  const PALABRAS_VACIAS = new Set(("de del la el los las lo un una unos unas y o u e en a al para por con sin que " +
    "mi mis tu tus su sus me se algo como quiero busco necesito hay otro otra mejor programa programas app apps " +
    "aplicacion aplicaciones gratis gratuito gratuita gratuitos alternativa alternativas software herramienta " +
    "herramientas libre codigo abierto").split(" "));
  // Dónde aparece la palabra buscada: en el nombre o en lo que sustituye pesa más que en la descripción
  const PESOS = { nombre: 4, enVezDe: 3, claves: 2, hace: 1, categoria: 1 };

  const $ = (selector) => document.querySelector(selector);
  const rejilla = $("[data-rejilla]");
  const filtros = $(".filtros");
  const contador = $(".contador");
  const vacio = $("[data-vacio]");
  const termino = $("[data-termino]");
  const mas = $("[data-mas]");
  const seccion = document.getElementById("programas");
  const entradas = [document.getElementById("busqueda"), document.getElementById("busqueda-catalogo")];

  const normal = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const palabras = (t) => normal(t).split(/[^a-z0-9]+/).filter(Boolean);
  const raiz = (p) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p);
  const miles = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
  const indice = herramientas.map((h) => ({
    h, campos: Object.entries(PESOS).map(([campo, peso]) => ({ peso, palabras: palabras(h[campo] || "") })),
  }));
  const destacados = (window.DESTACADOS || []).map((n) => herramientas.find((h) => h.nombre === n)).filter(Boolean);
  const esDestacado = (h) => (destacados.includes(h) ? 1 : 0);

  // p: un programa concreto, cuando se entra con un enlace como ?p=localsend
  let estado = { tema: DESTACADOS, q: "", p: null, visibles: POR_PAGINA };
  const porId = (id) => herramientas.find((h) => h.id === id);

  document.querySelectorAll("[data-fecha]").forEach((n) => (n.textContent = window.FECHA_ESTRELLAS || ""));
  document.querySelectorAll("[data-total]").forEach((n) => (n.textContent = String(herramientas.length)));
  entradas[1].placeholder = `Buscar entre ${herramientas.length} programas`;

  const terminos = (q) => {
    const todos = palabras(q).filter((p) => !PALABRAS_VACIAS.has(p));
    const utiles = todos.filter((p) => p.length > 1);
    return (utiles.length ? utiles : todos).map(raiz);
  };

  const puntosEnCampo = (campo, t) => campo.palabras.reduce((max, w) => {
    if (w === t) return Math.max(max, campo.peso + 1);
    // «foto» encaja con «fotos» de lleno; con «fotografía» o «word» con «wordpress», a medias
    if (w.startsWith(t)) return Math.max(max, w.length - t.length <= 3 ? campo.peso : campo.peso / 2);
    if (t.length > 3 && w.includes(t)) return Math.max(max, campo.peso / 2);
    return max;
  }, 0);
  const puntos = (entrada, t) => Math.max(...entrada.campos.map((c) => puntosEnCampo(c, t)));

  // Primero los que tienen todas las palabras; si no hay ninguno, los que tienen alguna
  const buscar = (ts, lista) => {
    const puntuados = lista.map((e) => {
      const p = ts.map((t) => puntos(e, t));
      return { h: e.h, aciertos: p.filter(Boolean).length, total: p.reduce((a, b) => a + b, 0) };
    }).filter((r) => r.aciertos > 0);
    const completos = puntuados.filter((r) => r.aciertos === ts.length);
    const elegidos = [...(completos.length ? completos : puntuados)]
      .sort((a, b) => b.aciertos - a.aciertos || b.total - a.total
        || esDestacado(b.h) - esDestacado(a.h) || b.h.estrellas - a.h.estrellas);
    return { lista: elegidos.map((r) => r.h), parecidos: !completos.length && elegidos.length > 0 };
  };

  // El programa del enlace primero y detrás los de su mismo tema, por si busca algo parecido
  const delEnlace = (h) => [h, ...herramientas.filter((x) => x.categoria === h.categoria && x !== h)
    .sort((a, b) => b.estrellas - a.estrellas)];

  const resultados = () => {
    const elegido = estado.p && porId(estado.p);
    if (elegido) return { lista: delEnlace(elegido), modo: "programa" };
    const conTema = estado.tema && estado.tema !== DESTACADOS;
    const delTema = conTema ? indice.filter((e) => e.h.categoria === estado.tema) : indice;
    const ts = terminos(estado.q);
    if (ts.length) return { ...buscar(ts, delTema), modo: "busqueda" };
    if (conTema) return { lista: delTema.map((e) => e.h).sort((a, b) => b.estrellas - a.estrellas), modo: "tema" };
    return { lista: destacados, modo: "destacados" };
  };

  const textoContador = ({ lista, modo, parecidos }, mostrados) => {
    if (modo === "destacados") return `${lista.length} de ${herramientas.length} · busca o elige un tema`;
    if (modo === "programa") return `${lista[0].nombre} y ${lista.length - 1} más de ${lista[0].categoria}`;
    const cuantos = mostrados < lista.length ? `${mostrados} de ${lista.length}` : String(lista.length);
    const tema = estado.tema && estado.tema !== DESTACADOS ? ` · ${estado.tema}` : "";
    if (modo === "tema") return `${cuantos} programas${tema}`;
    const q = estado.q.trim();
    if (parecidos) return `Sin coincidencia exacta · ${cuantos} parecidos a «${q}»${tema}`;
    return `${cuantos} ${lista.length === 1 ? "programa" : "programas"} para «${q}»${tema}`;
  };

  const ICONO_COMPARTIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>';

  const ficha = (h, elegida = false) => {
    const a = document.createElement("article");
    a.className = elegida ? "ficha ficha--elegida" : "ficha";
    a.innerHTML = `
      <p class="ficha__vez">En vez de <s></s></p>
      <h3></h3>
      <p class="ficha__hace"></p>
      <div class="ficha__pie"><span></span><div class="ficha__acciones">
        <button class="ficha__compartir" type="button">${ICONO_COMPARTIR}</button>
        <a target="_blank" rel="noopener noreferrer">Ver en GitHub</a></div></div>`;
    a.querySelector("s").textContent = h.enVezDe;
    a.querySelector("h3").textContent = h.nombre;
    a.querySelector(".ficha__hace").textContent = h.hace;
    a.querySelector(".ficha__pie span").textContent = `${miles.format(h.estrellas)} estrellas`;
    const enlace = a.querySelector(".ficha__pie a");
    enlace.href = h.url;
    enlace.setAttribute("aria-label", `Ver en GitHub: ${h.nombre}`);
    const compartir = a.querySelector(".ficha__compartir");
    Object.assign(compartir.dataset, { compartir: `/?p=${h.id}`, titulo: h.nombre,
      texto: `${h.nombre}: ${h.hace}. Gratis y de código abierto, en vez de ${h.enVezDe}.` });
    compartir.setAttribute("aria-label", `Compartir ${h.nombre}`);
    compartir.title = "Compartir";
    return a;
  };

  // Anuncios (se editan en anuncios.js): los propios van dentro del catálogo; AdSense, solo en la banda fija
  const anuncios = window.ANUNCIOS || {};
  const propios = (anuncios.propios || []).filter((x) => /^https:\/\//.test(x.url || ""));
  const PRIMER_ANUNCIO = 6;
  const turno = Math.floor(Math.random() * Math.max(propios.length, 1));

  const RUTA_IMAGEN = /^[\w\-/]+\.(webp|jpg|png)$/;
  const conImagen = (x) => x.imagen && RUTA_IMAGEN.test(x.imagen.ancho || "") && RUTA_IMAGEN.test(x.imagen.movil || "");

  // Flyer: foto de la escena a todo el ancho y el texto en la parte oscura que se dejó libre para él
  const flyer = (x) => {
    const a = document.createElement("aside");
    a.className = "anuncio anuncio--flyer";
    a.setAttribute("aria-label", "Anuncio");
    a.innerHTML = `
      <picture class="anuncio__foto"><source media="(max-width: 1143px)"><img loading="lazy" decoding="async" width="2400" height="800"></picture>
      <div class="anuncio__cuerpo">
        <p class="anuncio__etiqueta">Anuncio</p>
        <p class="ficha__vez">En vez de <s></s></p>
        <h3></h3>
        <p class="anuncio__texto"></p>
        <div class="anuncio__accion"><a class="boton boton--principal" target="_blank" rel="noopener noreferrer"></a><span class="anuncio__nota"></span></div>
      </div>`;
    a.querySelector("source").srcset = x.imagen.movil;
    const foto = a.querySelector("img");
    foto.src = x.imagen.ancho;
    foto.alt = x.imagen.alt || "";
    a.querySelector("s").textContent = x.enVezDe || "";
    a.querySelector(".ficha__vez").hidden = !x.enVezDe;
    a.querySelector("h3").textContent = x.titulo;
    a.querySelector(".anuncio__texto").textContent = x.texto;
    a.querySelector(".anuncio__nota").textContent = x.nota || "";
    const enlace = a.querySelector(".anuncio__accion a");
    enlace.textContent = x.boton;
    enlace.href = x.url;
    return a;
  };

  const anuncioPropio = (n) => {
    const x = propios[(turno + n) % propios.length];
    if (conImagen(x)) return flyer(x);
    const a = document.createElement("aside");
    a.className = "anuncio";
    a.setAttribute("aria-label", "Anuncio");
    a.innerHTML = `
      <p class="anuncio__etiqueta">Anuncio</p>
      <h3></h3>
      <p class="anuncio__texto"></p>
      <div class="anuncio__pie"><a target="_blank" rel="noopener noreferrer sponsored"></a></div>`;
    a.querySelector("h3").textContent = x.titulo;
    a.querySelector(".anuncio__texto").textContent = x.texto;
    const enlace = a.querySelector(".anuncio__pie a");
    enlace.textContent = x.boton;
    enlace.href = x.url;
    return a;
  };

  // Uno tras la ficha 6 y luego uno por cada página de 24; nunca al final de la lista.
  // El flyer ocupa toda la fila: la rejilla rellena con las fichas siguientes los huecos que deje (grid dense)
  const conAnuncios = (fichas) => (propios.length ? fichas.flatMap((f, i) => {
    const pos = i + 1 - PRIMER_ANUNCIO;
    const toca = pos >= 0 && pos % POR_PAGINA === 0 && i < fichas.length - 1;
    return toca ? [f, anuncioPropio(pos / POR_PAGINA)] : [f];
  }) : fichas);

  const ponerAdsense = ({ cliente = "", banda = "" } = {}) => {
    const hueco = document.querySelector("[data-banda-anuncio]");
    if (!hueco || !/^ca-pub-\d{10,20}$/.test(cliente) || !/^\d{6,20}$/.test(banda)) return;
    // publicar.mjs ya pone el código de AdSense en el <head> de la web publicada; aquí solo si falta
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      const guion = document.createElement("script");
      guion.async = true;
      guion.crossOrigin = "anonymous";
      guion.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${cliente}`;
      document.head.append(guion);
    }
    const ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    Object.entries({ "data-ad-client": cliente, "data-ad-slot": banda, "data-ad-format": "auto", "data-full-width-responsive": "true" })
      .forEach(([clave, valor]) => ins.setAttribute(clave, valor));
    hueco.querySelector("[data-hueco]").append(ins);
    hueco.hidden = false;
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  };

  const pintar = () => {
    const r = resultados();
    const mostrados = Math.min(estado.visibles, r.lista.length);
    const quedan = r.lista.length - mostrados;
    rejilla.replaceChildren(...conAnuncios(r.lista.slice(0, mostrados).map((h, i) => ficha(h, r.modo === "programa" && i === 0))));
    contador.textContent = r.lista.length ? textoContador(r, mostrados) : "";
    vacio.hidden = r.lista.length > 0;
    termino.textContent = estado.q.trim();
    mas.hidden = quedan <= 0;
    mas.textContent = `Ver ${Math.min(quedan, POR_PAGINA)} más`;
    filtros.querySelectorAll(".filtro").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tema === estado.tema)));
  };

  const actualizar = (cambios) => {
    estado = { ...estado, visibles: POR_PAGINA, p: null, ...cambios };
    pintar();
  };
  const ponerTexto = (texto) => entradas.forEach((e) => { if (e.value !== texto) e.value = texto; });

  const escribir = (texto) => {
    const q = texto.slice(0, MAX_CONSULTA);
    ponerTexto(q);
    const tema = q.trim() ? (estado.tema === DESTACADOS ? null : estado.tema) : (estado.tema || DESTACADOS);
    actualizar({ q, tema });
  };

  const elegirTema = (t) => {
    if (t === DESTACADOS) {
      ponerTexto("");
      actualizar({ tema: DESTACADOS, q: "" });
      return;
    }
    const otraVez = estado.tema === t;
    actualizar({ tema: otraVez ? (estado.q.trim() ? null : DESTACADOS) : t });
  };

  [DESTACADOS, ...temas].forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filtro";
    b.textContent = t;
    b.dataset.tema = t;
    b.addEventListener("click", () => elegirTema(t));
    filtros.append(b);
  });

  mas.addEventListener("click", () => {
    const antes = estado.visibles;
    estado = { ...estado, visibles: antes + POR_PAGINA };
    pintar();
    rejilla.querySelectorAll(".ficha")[antes]?.querySelector("a")?.focus({ preventScroll: true });
  });

  const irAlCatalogo = (suave) => {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    seccion.scrollIntoView({ behavior: suave && !quieto ? "smooth" : "auto" });
  };
  document.querySelectorAll("[data-buscador]").forEach((form) => form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const entrada = form.querySelector("input");
    escribir(entrada.value);
    entrada.blur();
    if (entrada === entradas[0]) irAlCatalogo(true);
  }));
  entradas.forEach((e) => e.addEventListener("input", () => escribir(e.value)));

  // Exportar a Markdown desde el visor de artifacts: el catálogo entero, no solo lo que se ve
  addEventListener("claude:export", (e) => e.detail.setRows(".rejilla", herramientas.map((x) => ({
    Programa: x.nombre, "En vez de": x.enVezDe, "Qué hace": x.hace, Tema: x.categoria, Estrellas: x.estrellas, GitHub: x.url,
  }))));

  ponerAdsense(anuncios.adsense);

  // Un enlace como ?q=photoshop abre la web con esa búsqueda hecha y ?p=localsend con ese programa
  // primero (útil para mandarlo por Instagram)
  const parametros = new URLSearchParams(location.search);
  const inicial = parametros.get("q");
  const programa = porId(parametros.get("p") || "");
  if (programa) {
    actualizar({ p: programa.id, tema: null, q: "" });
    requestAnimationFrame(() => irAlCatalogo(false));
  } else if (inicial && inicial.trim()) {
    escribir(inicial);
    requestAnimationFrame(() => irAlCatalogo(false));
  } else {
    pintar();
  }
})();
