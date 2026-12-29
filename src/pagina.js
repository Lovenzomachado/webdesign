/* PAGINA: textos do config.js, menu, formulario do WhatsApp e barra do topo. */
(function () {
  var S = window.SITE || {}, raiz = document.documentElement;

  /* troca os textos editados no config.js */
  var T = S.textos || {}, anda = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
  while ((n = anda.nextNode())) { var de = n.nodeValue.trim(), para = T[de]; if (para && para !== de) n.nodeValue = n.nodeValue.replace(de, para); }

  function janela(id) {
    var d = document.getElementById(id), volta = null; if (!d) return null;
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-fecha]")) d.close(); });
    d.addEventListener("close", function () { raiz.classList.remove("janela-aberta"); if (volta) volta.focus({ preventScroll: true }); volta = null; });
    return { el: d, abre: function (quem) { volta = quem; raiz.classList.add("janela-aberta"); d.showModal(); } };
  }
  var menu = janela("menu"), pedido = janela("pedido");
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-menu]"), b = e.target.closest("[data-pedido]");
    if (a && menu) menu.abre(a); else if (b && pedido) pedido.abre(b);
  });

  /* a mensagem sai pronta no WhatsApp */
  var f = document.getElementById("form-pedido");
  if (f) f.addEventListener("submit", function (e) {
    e.preventDefault();
    var linhas = []; new FormData(f).forEach(function (v, k) { v = String(v).trim(); if (v) linhas.push(k + ": " + v); });
    var fone = String(S.whatsapp || "").replace(/\D/g, "");
    if (!fone) console.warn('Falta o numero em "whatsapp", no config.js');
    window.open("https://wa.me/" + fone + "?text=" + encodeURIComponent("Olá, Lorenzo! Quero um orçamento.\n\n" + linhas.join("\n")), "_blank", "noopener");
    if (window.dataLayer) window.dataLayer.push({ event: "pedido_whatsapp" });
  });
})();
