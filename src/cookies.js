/* COOKIES: Analytics (pelo GTM) e Clarity so carregam depois do "Aceitar".
   Links com data-cookies reabrem o aviso. */
(function () {
  var GTM = "GTM-PNNVG8DD", CLARITY = "100nv2rb5l9", CHAVE = "cookies-medicao", ligado = false, caixa = null;
  function le() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function grava(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }
  function script(url) { var s = document.createElement("script"); s.async = true; s.src = url; document.head.appendChild(s); }

  function ligar() {
    if (ligado) return; ligado = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    gtag("js", new Date());
    script("https://www.googletagmanager.com/gtm.js?id=" + GTM);
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    script("https://www.clarity.ms/tag/" + CLARITY);
  }
  function apagar() {
    var partes = location.hostname.split("."), dominios = [""];
    for (var i = 0; i < partes.length - 1; i++) dominios.push(";domain=." + partes.slice(i).join("."));
    document.cookie.split(";").forEach(function (c) {
      var nome = c.split("=")[0].trim(); if (!/^(_ga|_gid|_clck|_clsk)/.test(nome)) return;
      dominios.forEach(function (d) { document.cookie = nome + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + d; });
    });
  }
  function escolher(sim) {
    grava(sim ? "sim" : "nao"); if (caixa) { caixa.remove(); caixa = null; }
    if (sim) ligar(); else { apagar(); if (ligado) location.reload(); }
  }
  function mostrar(foco) {
    if (!caixa) {
      caixa = document.createElement("section"); caixa.className = "aviso"; caixa.setAttribute("aria-label", "Cookies");
      caixa.innerHTML = '<p>Uso cookies para medir as visitas e gravar como as pessoas navegam no site. Só com a sua permissão. <a href="privacidade.html">Política de privacidade</a></p><div><button type="button" data-v="nao">Recusar</button><button type="button" data-v="sim">Aceitar</button></div>';
      caixa.addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (b) escolher(b.dataset.v === "sim"); });
      document.body.appendChild(caixa);
    }
    if (foco) caixa.querySelector("button").focus();
  }
  document.addEventListener("click", function (e) { if (e.target.closest("[data-cookies]")) mostrar(true); });
  var v = le(); if (v === "sim") ligar(); else if (v !== "nao") mostrar(false);
})();
