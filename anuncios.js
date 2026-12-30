// Anuncios de la web. Se editan aquí, sin tocar app.js.
//
// · propios: tus anuncios. Salen dentro del catálogo, a todo el ancho, después de la ficha 6 y luego cada
//   24 fichas, siempre con la etiqueta «Anuncio». Con «imagen» se pintan como flyer; sin ella, como ficha.
//   Funcionan en cualquier sitio, también sin dominio.
// · adsense: se rellena cuando Google apruebe la web. «cliente» es tu ID de editor (ca-pub-…) y «banda»
//   el número del bloque de anuncios. publicar.mjs lo pone donde las plantillas llevan <!-- anuncio -->:
//   nunca en el catálogo de la portada, que se vuelve a pintar con cada letra que se busca (Google no permite
//   recargar anuncios así), ni en las guías, el juego o la página de error.
window.ANUNCIOS = {
  adsense: { cliente: "ca-pub-2062241775824823", banda: "4045088457" },
  propios: [
    {
      enVezDe: "pasarte horas editando",
      titulo: "Reels para tu negocio",
      texto: "Edito los vídeos que grabas o te los hago desde cero en 3D, con tu logo y tus colores.",
      boton: "Escríbeme REEL",
      nota: "Te mando 3 ideas para tu negocio, gratis",
      url: "https://ig.me/m/hackerdebarrio",
      imagen: {
        ancho: "anuncio/reels-ancho.webp",
        movil: "anuncio/reels-movil.webp",
        alt: "Un móvil en un trípode reproduce un reel hecho en 3D y, detrás, un portátil con el montaje del vídeo",
      },
    },
  ],
};
