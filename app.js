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
  const vacioFiltro = $("[data-vacio-filtro]");
  const mas = $("[data-mas]");
  const seccion = document.getElementById("programas");
  const entradas = [document.getElementById("busqueda"), document.getElementById("busqueda-catalogo")];

  const normal = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const palabras = (t) => normal(t).split(/[^a-z0-9]+/).filter(Boolean);
  const raiz = (p) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p);
  const indice = herramientas.map((h) => ({
    h, campos: Object.entries(PESOS).map(([campo, peso]) => ({ peso, palabras: palabras(h[campo] || "") })),
  }));
  const destacados = (window.DESTACADOS || []).map((n) => herramientas.find((h) => h.nombre === n)).filter(Boolean);
  const esDestacado = (h) => (destacados.includes(h) ? 1 : 0);

  // p: un programa concreto, cuando se entra con un enlace como ?p=localsend; so: un sistema (windows, mac…)
  let estado = { tema: DESTACADOS, q: "", so: "", p: null, visibles: POR_PAGINA };
  const porId = (id) => herramientas.find((h) => h.id === id);
  const SISTEMAS = (window.FICHA && window.FICHA.SISTEMAS) || {};
  const filtrosSistema = $("[data-sistemas]");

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

  // Al filtrar por sistema solo quedan los que lo tienen comprobado; los que no tienen dato no se dan por buenos
  const delSistema = (h) => !estado.so || (h.sistemas || []).includes(estado.so);
  const resultados = () => {
    const elegido = estado.p && porId(estado.p);
    if (elegido) return { lista: delEnlace(elegido), modo: "programa" };
    const conTema = estado.tema && estado.tema !== DESTACADOS;
    const base = indice.filter((e) => delSistema(e.h) && (!conTema || e.h.categoria === estado.tema));
    const ts = terminos(estado.q);
    if (ts.length) return { ...buscar(ts, base), modo: "busqueda" };
    if (conTema || estado.so) return { lista: base.map((e) => e.h).sort((a, b) => b.estrellas - a.estrellas), modo: "tema" };
    return { lista: destacados, modo: "destacados" };
  };

  const textoContador = ({ lista, modo, parecidos }, mostrados) => {
    if (modo === "destacados") return `${lista.length} de ${herramientas.length} · busca o elige un tema`;
    if (modo === "programa") return `${lista[0].nombre} y ${lista.length - 1} más de ${lista[0].categoria}`;
    const cuantos = mostrados < lista.length ? `${mostrados} de ${lista.length}` : String(lista.length);
    const tema = (estado.tema && estado.tema !== DESTACADOS ? ` · ${estado.tema}` : "") +
      (estado.so ? ` · ${SISTEMAS[estado.so]}` : "");
    if (modo === "tema") return `${cuantos} programas${tema}`;
    const q = estado.q.trim();
    if (parecidos) return `Sin coincidencia exacta · ${cuantos} parecidos a «${q}»${tema}`;
    return `${cuantos} ${lista.length === 1 ? "programa" : "programas"} para «${q}»${tema}`;
  };

  // La ficha es la misma que escribe paginas.mjs al publicar (ficha.js): todo el texto va escapado
  const molde = document.createElement("template");
  const ficha = (h, elegida = false) => {
    molde.innerHTML = window.FICHA.html(h, { elegida });
    return molde.content.firstElementChild;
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
    // Sin resultados por culpa de un filtro: se ofrece quitarlo en vez de decir que no existe
    const conFiltro = Boolean(estado.so) || Boolean(estado.tema && estado.tema !== DESTACADOS);
    vacio.hidden = r.lista.length > 0 || conFiltro;
    if (vacioFiltro) vacioFiltro.hidden = r.lista.length > 0 || !conFiltro;
    termino.textContent = estado.q.trim();
    mas.hidden = quedan <= 0;
    mas.textContent = `Ver ${Math.min(quedan, POR_PAGINA)} más`;
    filtros.querySelectorAll(".filtro").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tema === estado.tema)));
    filtrosSistema?.querySelectorAll(".filtro").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.so === estado.so)));
  };

  // La dirección de la página siempre describe lo que se ve, para poder copiarla y mandarla:
  // ?q=photoshop&tema=diseno-y-3d&so=windows. Se cambia sin crear historial y como mucho cada 400 ms
  const aRuta = (t) => normal(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const temaDeRuta = (r) => temas.find((t) => aRuta(t) === r);
  let relojDireccion = 0;
  const guardarDireccion = () => {
    clearTimeout(relojDireccion);
    relojDireccion = setTimeout(() => {
      const p = new URLSearchParams();
      if (estado.p) p.set("p", estado.p);
      if (estado.q.trim()) p.set("q", estado.q.trim());
      if (estado.tema && estado.tema !== DESTACADOS) p.set("tema", aRuta(estado.tema));
      if (estado.so) p.set("so", estado.so);
      const busqueda = p.toString();
      const nueva = `${location.pathname}${busqueda ? `?${busqueda}` : ""}${location.hash}`;
      if (nueva !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(history.state, "", nueva);
    }, 400);
  };

  const actualizar = (cambios) => {
    estado = { ...estado, visibles: POR_PAGINA, p: null, ...cambios };
    pintar();
    guardarDireccion();
  };
  const ponerTexto = (texto) => entradas.forEach((e) => { if (e.value !== texto) e.value = texto; });

  // Sin tema elegido: la selección de la portada si no se busca nada ni se filtra por sistema; si no, todos los temas
  const temaPorDefecto = (tema, q, so) => (tema && tema !== DESTACADOS ? tema : (q.trim() || so ? null : DESTACADOS));

  const escribir = (texto) => {
    const q = texto.slice(0, MAX_CONSULTA);
    ponerTexto(q);
    actualizar({ q, tema: temaPorDefecto(estado.tema, q, estado.so) });
  };

  const elegirTema = (t) => {
    if (t === DESTACADOS) {
      ponerTexto("");
      actualizar({ tema: DESTACADOS, q: "", so: "" });
      return;
    }
    const otraVez = estado.tema === t;
    actualizar({ tema: otraVez ? temaPorDefecto(null, estado.q, estado.so) : t });
  };

  $("[data-quitar-filtros]")?.addEventListener("click", () =>
    actualizar({ tema: temaPorDefecto(null, estado.q, ""), so: "" }));

  [DESTACADOS, ...temas].forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filtro";
    b.textContent = t;
    b.dataset.tema = t;
    b.addEventListener("click", () => elegirTema(t));
    filtros.append(b);
  });

  // Sistemas: «Todos» y los que tienen al menos un programa comprobado
  const elegirSistema = (so) => {
    const nuevo = estado.so === so ? "" : so;
    actualizar({ so: nuevo, tema: temaPorDefecto(estado.tema, estado.q, nuevo) });
  };
  if (filtrosSistema) {
    const conDato = Object.keys(SISTEMAS).filter((so) => herramientas.some((h) => (h.sistemas || []).includes(so)));
    [["", "Todos"], ...conDato.map((so) => [so, SISTEMAS[so]])].forEach(([so, nombre]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "filtro";
      b.textContent = nombre;
      b.dataset.so = so;
      b.addEventListener("click", () => elegirSistema(so));
      filtrosSistema.append(b);
    });
  }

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
    Programa: x.nombre, "En vez de": x.enVezDe, "Qué hace": x.hace, Tema: x.categoria, Estrellas: x.estrellas,
    Sistemas: window.FICHA.sistemas(x).join(", "), "Web oficial": x.descargaOficial || x.web || "", GitHub: x.url,
  }))));

  ponerAdsense(anuncios.adsense);

  // Un enlace como ?q=photoshop abre la web con esa búsqueda hecha, ?p=localsend con ese programa primero
  // (útil para mandarlo por Instagram) y ?tema=ia o ?so=mac con ese tema o sistema elegido. Se pueden juntar.
  const parametros = new URLSearchParams(location.search);
  const inicial = (parametros.get("q") || "").slice(0, MAX_CONSULTA);
  const programa = porId(parametros.get("p") || "");
  const temaInicial = temaDeRuta(parametros.get("tema") || "");
  const soInicial = SISTEMAS[parametros.get("so")] ? parametros.get("so") : "";
  if (programa) {
    estado = { ...estado, p: programa.id, tema: null, q: "" };
    pintar();
    requestAnimationFrame(() => irAlCatalogo(false));
  } else if (inicial.trim() || temaInicial || soInicial) {
    ponerTexto(inicial);
    estado = { ...estado, q: inicial, so: soInicial, tema: temaPorDefecto(temaInicial, inicial, soInicial) };
    pintar();
    requestAnimationFrame(() => irAlCatalogo(false));
  } else {
    pintar();
  }

  // La Bombona del taller parpadea de vez en cuando. Es un recorte de pocos KB con los ojos cerrados que se
  // coloca justo encima de sus ojos, sea cual sea el tamaño de la pantalla, y se carga cuando ya ha cargado
  // todo lo demás. Si el sistema pide menos movimiento, no se carga.
  const parpadeo = $(".hero__parpadeo");
  const fondo = $(".hero__imagen img");
  const enMovil = matchMedia("(max-aspect-ratio: 4/5)");
  const leerRecorte = (texto) => {
    const [src, ...n] = (texto || "").split(" ");
    const [x, y, w, h, ancho, alto] = n.map(Number);
    return /^hero\/[\w-]+\.webp$/.test(src) && [x, y, w, h, ancho, alto].every((v) => v >= 0) ? { src, x, y, w, h, ancho, alto } : null;
  };
  const colocarParpadeo = () => {
    const r = leerRecorte(enMovil.matches ? parpadeo.dataset.movil : parpadeo.dataset.escritorio);
    if (!r) return;
    // El fondo usa object-fit: cover; se calcula la misma escala y el mismo desplazamiento
    const W = fondo.clientWidth;
    const H = fondo.clientHeight;
    const escala = Math.max(W / r.ancho, H / r.alto);
    const [px, py] = getComputedStyle(fondo).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
    const dx = (W - r.ancho * escala) * (Number.isFinite(px) ? px : 0.5);
    const dy = (H - r.alto * escala) * (Number.isFinite(py) ? py : 0.5);
    Object.assign(parpadeo.style, { left: `${dx + r.x * escala}px`, top: `${dy + r.y * escala}px`,
      width: `${r.w * escala}px`, height: `${r.h * escala}px` });
    if (parpadeo.getAttribute("src") !== r.src) parpadeo.src = r.src;
  };
  if (parpadeo && fondo && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const empezar = () => {
      colocarParpadeo();
      parpadeo.hidden = false;
      new ResizeObserver(colocarParpadeo).observe(fondo);
      enMovil.addEventListener("change", colocarParpadeo);
    };
    if (document.readyState === "complete") empezar();
    else addEventListener("load", empezar, { once: true });
  }
})();

// Los vídeos de la portada se mueven solo mientras se ven, y nunca si el sistema pide menos movimiento
(() => {
  const videos = document.querySelectorAll("[data-giro]");
  if (!videos.length || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const vigia = new IntersectionObserver((entradas) => entradas.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  }), { threshold: 0.25 });
  videos.forEach((video) => vigia.observe(video));
})();
