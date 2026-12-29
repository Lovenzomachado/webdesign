/* PROJETOS: a tela trava e a rolagem leva os projetos de lado. O nome anda mais rapido que a foto.
   O motor le PROJETOS.x (quanto o skate andou, em px) para girar as rodas. */
(function () {
  var raiz = document.documentElement, H = window.HERO, noite = document.querySelector(".noite");
  if (!noite || !H || raiz.classList.contains("no-board")) return;
  var itens = [].map.call(noite.querySelectorAll(".projeto"), function (el) { return { el: el, foto: el.querySelector(".proj-foto"), nome: el.querySelector("h3"), info: el.querySelector(".proj-info") }; });
  var chao = noite.querySelector(".noite-sombra"), calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, atual = -1;
  var MANOBRAS = [[1, 0], [1, 1]]; /* a cada troca: kickflip, 360 flip, e repete. [flips, giros] */
  var api = window.PROJETOS = { x: 0 };
  function suave(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }

  function mover() {
    var R = H.trecho, y = window.scrollY, larg = raiz.clientWidth, n = itens.length;
    var bruto = Math.min(n - 1, Math.max(0, (y - R.inicio) / R.passo)), i = Math.floor(bruto), p = i + suave((bruto - i - 0.22) / 0.56); /* descansa em cada projeto */
    /* antes do primeiro e depois do ultimo o skate continua andando um pouco */
    api.x = p * larg + Math.min(0, y - R.inicio) * 0.5 + Math.max(0, y - R.fim) * 0.5;
    itens.forEach(function (o, k) {
      var d = k - p, longe = Math.abs(d) > 1.25; o.el.style.visibility = longe ? "hidden" : ""; if (longe) return;
      o.foto.style.transform = "translate3d(" + d * larg + "px,0,0)";
      o.nome.style.transform = "translate3d(" + d * larg * 1.45 + "px,0,0)";
      o.info.style.opacity = Math.max(0, 1 - Math.abs(d) * 3.2).toFixed(3);
    });
    var novo = Math.round(p);
    if (novo !== atual) {
      var antes = atual; atual = novo;
      itens.forEach(function (o, k) { o.el.classList.toggle("ativo", k === novo); });
      noite.style.setProperty("--tom", itens[novo].el.dataset.tom);
      if (antes >= 0 && !calmo && y > R.inicio && y < R.fim) { var m = MANOBRAS[Math.min(novo, antes) % MANOBRAS.length]; H.fisica.manobra(m[0], m[1], novo < antes); }
    }
  }
  api.sombra = function () { if (chao) { var z = Math.max(0, H.fisica.p[2]); chao.style.opacity = Math.max(0, 1 - z * 2.6).toFixed(3); chao.style.scale = (1 + z * 0.8).toFixed(3); } };
  /* teclado: focar um projeto leva a pagina ate ele */
  itens.forEach(function (o, k) { o.el.addEventListener("focusin", function () { if (k !== atual) window.scrollTo({ top: H.trecho.inicio + k * H.trecho.passo, behavior: "instant" }); }); });
  document.addEventListener("DOMContentLoaded", function () { addEventListener("scroll", mover, { passive: true }); addEventListener("resize", mover); mover(); });
})();
