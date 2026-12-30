/* PAGINA JOGAVEL: pose do skate, luz, sombra, corrimao, controle e transicoes.
   A pagina tem "vagas" (.vaga): retangulos do HTML onde o skate estaciona. A primeira e a abertura.
   Ajustes rapidos ficam em config.js, no bloco "hero". O motor (src/motor.js) chama HERO.pose, HERO.luz e HERO.sombra. */
(function () {
  var C = window.SITE && SITE.hero; if (!C) return;
  var raiz = document.documentElement, G = Math.PI / 180;
  var calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lim = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var suave = function (x) { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  var P, largura, altura, fundo;

  function medir() {
    largura = raiz.clientWidth; altura = window.innerHeight;
    P = Object.assign({}, C, largura < 810 ? C.celular : largura < altura * 1.15 ? C.tablet : null);
  }
  medir();

  /* ---------- fundo com o arco de sombra ---------- */
  function escala() { return P.tamanho / 0.74; }
  function arrumarFundo() {
    if (!fundo) return;
    var s = escala() * altura;
    fundo.style.setProperty("--w", 3.4 * s + "px"); fundo.style.setProperty("--h", 2 * s + "px");
    fundo.style.setProperty("--x", P.x * largura - 1.7 * s + "px"); fundo.style.setProperty("--y", P.y * altura - 0.86 * s + "px");
  }
  /* ---------- trechos: abertura clara, projetos no escuro e o resto claro ---------- */
  var inicioProj = 900, passoProj = 800, fimProj = 0, volta = 650, noite, projetos, ultimoR = -1;
  function medirTrechos() {
    noite = document.querySelector(".noite"); projetos = document.querySelector(".projetos");
    if (!noite || raiz.classList.contains("no-board")) { inicioProj = 1; fimProj = 0; volta = 1; noite = null; return; }
    passoProj = largura < 810 ? 560 : 800; fimProj = inicioProj + (noite.querySelectorAll(".projeto").length - 1) * passoProj + 380;
    projetos.style.height = fimProj + volta + altura + "px";
    api.trecho = { inicio: inicioProj, passo: passoProj, fim: fimProj };
  }
  /* 1 = claro, 0 = projetos */
  function alvo(y) { return noite ? lim(Math.max(1 - y / inicioProj, (y - fimProj) / volta), 0, 1) : 1; }
  /* um circulo escuro nasce no centro do arco, cobre a tela e depois se fecha */
  function transicao(H) {
    if (!noite) return;
    var s = escala() * altura, cx = P.x * largura + 0.545 * s, cy = P.y * altura + 0.54 * s, y = window.scrollY;
    var longe = Math.max(Math.hypot(cx, cy), Math.hypot(cx - largura, cy), Math.hypot(cx, cy - altura), Math.hypot(cx - largura, cy - altura)) + 4;
    var r = Math.pow(lim((0.97 - H) / 0.52, 0, 1), 1.35) * longe;
    raiz.classList.toggle("escuro", r > Math.hypot(cx - largura + 60, cy - 40)); raiz.classList.toggle("escuro-esq", r > Math.hypot(cx - 120, cy - 40));
    raiz.classList.toggle("skate-na-frente", r > 1);
    raiz.classList.toggle("abertura-passou", y > inicioProj);
    if (Math.abs(r - ultimoR) < 0.5) return; ultimoR = r;
    noite.style.visibility = r > 1 ? "visible" : "hidden"; noite.style.clipPath = r >= longe - 1 ? "none" : "circle(" + r + "px at " + cx + "px " + cy + "px)";
  }

  /* ---------- vagas: retangulos do HTML onde o skate fica; entre uma e outra ele rola ---------- */
  var vagas = [], pista = null, rampa = null, vagaPessoa = null;
  function medirVagas() {
    var y = window.scrollY; vagas = [];
    var trecho = function (c) { return c ? { el: c, topo: c.getBoundingClientRect().top + y, corre: c.offsetHeight - altura } : null; };
    pista = trecho(document.querySelector(".pista:not(.rampa)")); rampa = window.QUARTER ? trecho(document.querySelector(".rampa")) : null;
    if (!noite) vagas.push({ x: P.x * largura, y: P.y * altura, h: P.tamanho * altura, inc: 0 }); /* pagina sem projetos: a abertura tambem e uma vaga */
    document.querySelectorAll(".vaga").forEach(function (el) {
      var b = el.getBoundingClientRect(), preso = el.closest(".pista-tela"), t = preso ? preso.getBoundingClientRect().top : 0;
      vagas.push({ x: b.left + b.width / 2, y: b.top + b.height / 2 + (preso ? -t : y), h: b.height, preso: !preso ? null : rampa && rampa.el.contains(el) ? rampa : pista, inc: +el.dataset.inclinacao || 0 });
    });
    var g = document.querySelector(".pessoa"), gb = g && g.getBoundingClientRect(); vagaPessoa = gb && gb.height ? { x: gb.left + gb.width / 2, y: gb.top + gb.height / 2 + y, h: gb.height } : null;
  }
  function centro(v, y) { return v.preso ? v.y + v.preso.topo + lim(y - v.preso.topo, 0, v.preso.corre) - y : v.y - y; }
  function lugar(v, y) { var c = v.preso && y < v.preso.topo ? v.y : centro(v, y); return { x: v.x / largura, y: c / altura, tamanho: v.h / altura, inclinacao: P.inclinacao + (v.inc || 0), giro: P.giro, recuo: P.recuo }; }
  function estacao(y) {
    if (noite && y < (inicioProj + fimProj) / 2 || !vagas.length) return P;
    var i = 0, meio = altura * 0.5; while (i < vagas.length - 1 && centro(vagas[i + 1], y) < meio) i++;
    var a = lugar(vagas[i], y); if (i === vagas.length - 1) return a;
    var b = lugar(vagas[i + 1], y), by = centro(vagas[i + 1], y) / altura, t = suave(((meio / altura - a.y) / Math.max(0.01, by - a.y) - 0.3) / 0.4), m = {};
    for (var k in a) m[k] = a[k] + (b[k] - a[k]) * t; return m;
  }

  /* ---------- ponteiro: inclina de leve; arrastar gira ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" && !calmo) { tx = e.clientX / largura * 2 - 1; ty = e.clientY / altura * 2 - 1; }
  }, { passive: true, capture: true });

  var T = null, t0 = 0, t1 = 0, api = {};

  /* skate deitado na tela em L: x, y e tamanho em fracoes da janela; recuo = quanto a camera olha de tras */
  function descanso(L, cam, comp, p, q) {
    var e = cam.projectionMatrix.elements, inc = L.inclinacao * G, rec = L.recuo * G, vir = L.giro * G;
    T.x.set(-Math.sin(inc) * Math.cos(rec), Math.cos(inc) * Math.cos(rec), -Math.sin(rec));
    T.z.set(0, 0, 1).addScaledVector(T.x, -T.x.z).normalize();
    T.y.crossVectors(T.x, T.z).normalize();
    T.z.multiplyScalar(Math.cos(vir)).addScaledVector(T.y, Math.sin(vir)).normalize();
    T.y.crossVectors(T.z, T.x).normalize();
    q.setFromRotationMatrix(T.M.makeBasis(T.x, T.y, T.z));
    var nx = (L.x * 2 - 1 + e[8]) / e[0], ny = (1 - L.y * 2 + e[9]) / e[5], d = comp * Math.cos(rec) * Math.cos(inc) * e[5] / (L.tamanho * 2);
    /* fora do centro da tela a perspectiva entortaria o skate: vira ele para o olho */
    T.a.set(nx, 0, -1).normalize(); q.premultiply(T.qf.setFromUnitVectors(T.b.set(0, 0, -1), T.a));
    p.set(nx * d, ny * d, -d);
  }

  /* ---------- pista: rolar a pagina faz o skate andar; o corrimao vem de baixo e sobe junto com a pagina ---------- */
  var K = Object.assign({ metros: 7.2, comeca: 1.7, comprimento: 3, altura: 0.2, lado: -0.28 }, SITE.corrimao), ande = 0, andeAlvo = 0, grupo = null, mPista = [];
  function andarPista(m, y, dt) {
    if (!pista) return;
    andeAlvo = lim((y - pista.topo) / pista.corre, 0, 1) * K.metros;
    var antes = ande; ande += (andeAlvo - ande) * (1 - Math.exp(-dt * 11)); if (Math.abs(andeAlvo - ande) < 5e-4) ande = andeAlvo;
    if (F.estado === "chao" && api.h > 0.5) m.K.spin -= (ande - antes) / 0.027;
    var ali = y > pista.topo - 40 && y < pista.topo + pista.corre + 40 && api.h > 0.9;
    F.trilho = F.trilho || { y: K.lado, topo: K.altura };
    F.trilho.ativo = ali && ande > K.comeca - 0.16 && ande < K.comeca + K.comprimento + 0.16;
  }
  function porPista(m, cam) {
    if (!m.Malha || !pista || !vagas.length || !m.mats.size) return;
    if (!grupo) {
      var caixa = function (c, l, a, mat, x, y, z) { var o = new m.Malha(new m.Caixa(c, l, a), mat); o.position.set(x, y, z); grupo.add(o); return o; };
      grupo = new m.Grupo(); m.cena.add(grupo);
      /* metal simples: claro em cima com um fio de brilho, escuro nas laterais. Leve e rapido de compilar */
      var ferro = new m.Shader({ transparent: true, uniforms: { op: { value: 0 } }, vertexShader: "varying vec2 v; varying vec3 n; void main(){ v=uv; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
        fragmentShader: "varying vec2 v; varying vec3 n; uniform float op; void main(){ float c=n.z>0.5?0.53+0.2*smoothstep(0.55,0.75,v.y)*(1.0-smoothstep(0.82,0.96,v.y)):n.y>0.5?0.44:0.3; gl_FragColor=vec4(vec3(c)*vec3(1.0,0.975,0.94),op); }" }), sombra = function (o) { var q = new m.Basico({ color: 0x1b1713, transparent: true, depthWrite: false }); q.userData.o = o; return q; };
      mPista = []; var chao = -0.0872, c = K.comprimento, x0 = -K.comeca - c / 2;
      caixa(c, 0.045, 0.04, ferro, x0, K.lado, chao + K.altura - 0.02);
      for (var i = 0, n = Math.max(2, Math.round(c / 1.1) + 1); i < n; i++) { var x = -K.comeca - c + 0.12 + (c - 0.24) * i / (n - 1); caixa(0.035, 0.035, K.altura - 0.03, ferro, x, K.lado, chao + K.altura / 2 - 0.02); caixa(0.05, 0.14, 0.012, ferro, x, K.lado, chao + 0.006); }
      /* sombra do ferro: um plano so, com borda macia */
      var ms = new m.Shader({ transparent: true, depthWrite: false, uniforms: { op: { value: 0 }, tam: { value: [c + 0.3, 0.3] } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
        fragmentShader: "varying vec2 v; uniform float op; uniform vec2 tam; void main(){ vec2 d=min(v,1.0-v)*tam; float a=smoothstep(0.0,0.15,d.x)*smoothstep(0.0,0.14,d.y); gl_FragColor=vec4(0.105,0.09,0.075,a*0.34*op); }" });
      var sm = new m.Malha(new m.Plano(c + 0.3, 0.3), ms); sm.position.set(x0 - 0.04, K.lado - 0.075, chao); grupo.add(sm); grupo.sombra = ms; grupo.ferro = ferro;
      var junta = sombra(0.2); mPista.push(junta); for (var j = -1; j < 9; j++) caixa(0.008, 7, 0.0005, junta, -j * 1.3 - 0.6, 0, chao - 0.001);
      grupo.renderOrder = -10; grupo.quadros = 3;
    }
    var y = window.scrollY, op = suave((y - pista.topo + altura * 0.55) / (altura * 0.45)) * (1 - suave((y - pista.topo - pista.corre) / (altura * 0.45))), perto = y > pista.topo - altura && y < pista.topo + pista.corre + altura * 1.2;
    /* passa uns quadros transparente na frente da camera, para o navegador preparar o material antes da hora */
    if (grupo.quadros > 0) {
      grupo.quadros--; grupo.visible = true; grupo.sombra.uniforms.op.value = grupo.ferro.uniforms.op.value = 0; mPista.forEach(function (x) { x.opacity = 0; });
      grupo.traverse(function (o) { o.frustumCulled = grupo.quadros === 0; }); grupo.position.copy(m.W3.getWorldPosition(T.p)); return;
    }
    grupo.visible = perto && op > 0.01; if (!grupo.visible) return;
    grupo.sombra.uniforms.op.value = grupo.ferro.uniforms.op.value = op;
    mPista.forEach(function (x) { x.opacity = op * (x.userData.o || 1); });
    descanso(lugar(vagas.find(function (v) { return v.preso === pista; }), y), cam, m.comp, T.p, T.q); T.q.premultiply(T.qb).premultiply(T.ry); T.p.multiplyScalar(1 + 0.3 * F.jogo);
    grupo.position.set(ande, 0, 0).applyQuaternion(T.q).add(T.p).applyMatrix4(cam.matrixWorld); grupo.quaternion.copy(T.qa).multiply(T.q);
  }

  /* ---------- pessoa: o .glb animado da secao Sobre, no retangulo .pessoa do HTML ---------- */
  var U = SITE.pessoa, gente = null;
  function porPessoa(m, cam, y, dt) {
    if (!U || !vagaPessoa || !t0) return;
    if (!gente) { /* so baixa quando a pagina chega perto */
      if (y < vagaPessoa.y - altura * 5) return;
      gente = { op: 0 };
      m.abrirGlb(U.arquivo).then(function (g) {
        var eixo = new m.Grupo(), fora = []; g.scene.position.y = -U.altura / 2; eixo.add(g.scene); eixo.visible = false;
        gente.partes = []; g.scene.traverse(function (o) { if (!o.isMesh) return; gente.partes.push(o); o.frustumCulled = false; o.layers.enable(5);
          [].concat(o.material).forEach(function (x) { for (var k in x) if (x[k] && x[k].isTexture && fora.indexOf(x[k]) < 0) fora.push(x[k]); }); });
        m.cena.add(eixo); gente.eixo = eixo; gente.texturas = fora;
        gente.mixer = new m.Mixer(g.scene); if (g.animations[0]) gente.mixer.clipAction(g.animations[0]).play(); gente.mixer.update(0);
        var ok = function () { gente.pronto = true; gente.partes.forEach(function (o) { o.visible = false; }); gente.aquecer = gente.partes.slice(); };
        if (!m.gl.compileAsync) return ok();
        eixo.visible = true; var c = [m.gl.compileAsync(eixo, cam, m.cena)];
        if (S) { /* a silhueta da sombra tambem */
          var antes = gente.partes.map(function (o) { return o.material; }), alvoAntes = m.gl.getRenderTarget();
          gente.partes.forEach(function (o) { o.material = S.preto; }); m.gl.setRenderTarget(S.alvo); c.push(m.gl.compileAsync(eixo, S.cam, m.cena));
          m.gl.setRenderTarget(alvoAntes); gente.partes.forEach(function (o, i) { o.material = antes[i]; });
        }
        eixo.visible = false; Promise.all(c).then(ok, ok);
      }).catch(function (e) { console.warn("Pessoa 3D:", e); });
    }
    if (!gente.pronto) return;
    if (gente.texturas.length) { m.gl.initTexture(gente.texturas.pop()); return; } /* uma por quadro, para nao travar a rolagem */
    if (gente.aquecer) { /* desenha uma parte por quadro fora da tela: a primeira aparicao nao trava */
      gente.partes.forEach(function (o) { o.visible = false; });
      var parte = gente.aquecer.pop();
      if (parte) { parte.visible = true; gente.eixo.visible = true; gente.eixo.position.set(0, 0, -5).applyMatrix4(cam.matrixWorld); gente.eixo.scale.setScalar(1e-4); return; }
      gente.aquecer = null; gente.eixo.scale.setScalar(1); gente.partes.forEach(function (o) { o.visible = true; });
    }
    var v = vagaPessoa, cy = v.y - y;
    gente.eixo.visible = api.h > 0.5 && cy > -v.h * 0.6 && cy < altura + v.h * 0.6; if (!gente.eixo.visible) return;
    if (!calmo) gente.mixer.update(dt * (U.passo || 1));
    var e = cam.projectionMatrix.elements, nx = (v.x / largura * 2 - 1 + e[8]) / e[0], ny = (1 - cy / altura * 2 + e[9]) / e[5], d = U.altura * e[5] / (v.h / altura * 2);
    T.p.set(nx * d, ny * d, -d); T.q.setFromAxisAngle(T.X, 0.07); T.qf.setFromAxisAngle(T.Y, U.giro * G + mx * 0.25); T.q.multiply(T.qf);
    T.a.set(nx, 0, -1).normalize(); T.q.premultiply(T.qf.setFromUnitVectors(T.b.set(0, 0, -1), T.a));
    gente.eixo.position.copy(T.p).applyMatrix4(cam.matrixWorld); gente.eixo.quaternion.copy(cam.getWorldQuaternion(T.qa)).multiply(T.q);
  }

  api.pose = function (m) {
    var agora = performance.now(), dt = Math.min(0.05, t1 ? (agora - t1) / 1000 : 0.016); t1 = agora;
    var H = m.K.H; api.h = suave((H - 0.3) / 0.7); transicao(H);
    var W3 = m.W3, cam = m.cam;
    if (!T) {
      var V = W3.position.constructor, Q = W3.quaternion.constructor;
      T = { V: V, Q: Q, x: new V(), y: new V(), z: new V(), p: new V(), q: new Q(), qa: new Q(), qb: new Q(), rel: new Q(), qr: new Q(), qf: new Q(), qc: new Q(), pr: new V(), pc: new V(), a: new V(), b: new V(), ry: new Q(), pai: new Q(), M: new cam.matrixWorld.constructor(), E: W3.rotation.clone(), X: new V(1, 0, 0), Y: new V(0, 1, 0), Z: new V(0, 0, 1) };
    }
    if (!t0 && m.pronto) { t0 = agora; if (api.h > 0.5) m.tela.classList.add("hero-entra"); }
    mx += (tx - mx) * (1 - Math.exp(-dt * 5)); my += (ty - my) * (1 - Math.exp(-dt * 5));
    var y = window.scrollY, L = estacao(y); api.L = L; andarPista(m, y, dt);
    F.avancar(dt);

    var ent = !t0 ? 0 : calmo ? 1 : lim((agora - t0) / 1300, 0, 1), sobra = Math.pow(1 - ent, 3);
    var h = api.h; T.ry.setFromAxisAngle(T.Y, mx * 0.07 - sobra * 0.9); T.qb.setFromAxisAngle(T.X, my * 0.05);
    cam.updateMatrixWorld(); W3.parent.updateWorldMatrix(true, false);
    var e = cam.projectionMatrix.elements; T.e = e;
    cam.getWorldQuaternion(T.qa); W3.parent.getWorldQuaternion(T.pai);
    /* descanso nos projetos: o que o motor mandou, visto da camera */
    T.pr.copy(W3.position); W3.parent.localToWorld(T.pr); T.pr.applyMatrix4(cam.matrixWorldInverse);
    T.qr.copy(T.qa).invert().multiply(T.pai).multiply(W3.quaternion);
    var esc = W3.scale.x + (1 - W3.scale.x) * h;
    if (h > 1e-3) {
      descanso(L, cam, m.comp, T.p, T.q); T.q.premultiply(T.qb).premultiply(T.ry); T.p.y -= sobra * 0.12 * 2 * -T.p.z / e[5];
      T.p.multiplyScalar(1 + 0.3 * F.jogo * h);
      if (rampa) window.QUARTER.pose(m, T, F, rampa, vagas.find(function (v) { return v.preso === rampa; }), y, dt, [largura, altura], mx, my);
      T.pr.lerp(T.p, h); T.qr.slerp(T.q, h);
    }
    T.esc = esc;
    /* a fisica entra por cima do descanso, em qualquer parte da pagina */
    T.qc.copy(T.qr).multiply(T.qf.set(F.q[0], F.q[1], F.q[2], F.q[3]));
    T.pc.set(F.p[0], F.p[1], F.p[2]).multiplyScalar(esc).applyQuaternion(T.qr).add(T.pr);
    W3.position.copy(T.pc).applyMatrix4(cam.matrixWorld); W3.parent.worldToLocal(W3.position);
    T.pai.invert(); W3.quaternion.copy(T.pai).multiply(T.qa).multiply(T.qc); W3.scale.setScalar(esc);
    porPista(m, cam); porPessoa(m, cam, y, dt);
    api.entrada = ent;
    api.vivo = (t0 && ent < 1) || (rampa && window.QUARTER.anda) || (gente && gente.eixo && (gente.eixo.visible && !calmo || !gente.pronto || gente.texturas.length || gente.aquecer)) || Math.abs(andeAlvo - ande) > 1e-3 || F.vivo() || Math.abs(tx - mx) + Math.abs(ty - my) > 0.004;
  };

  /* no mundo claro o chao dos projetos e transparente: nem desenha */
  var chaoLigado = null;
  function chaoVisivel(m, sim) { if (sim === chaoLigado) return; chaoLigado = sim; m.chao.forEach(function (x) { if (x) x.layers.set(sim ? 0 : 31); }); }

  /* ---------- luz de estudio quente, so na abertura ---------- */
  api.luz = function (m) {
    var h = api.h, alto = Math.max(0, F.p[2]); if (h <= 1e-3) { chaoVisivel(m, true); if (alto > 0) m.chao.forEach(function (x) { if (x) x.material.opacity *= Math.exp(-alto * 5); }); return; }
    T.pai.copy(m.W3.parent.getWorldQuaternion(T.pai)).invert();
    var L = C.luz, mix = function (a, b) { return a + (b - a) * h; };
    var pos = function (luz, x, y, z) {
      T.p.set(x, y, z).applyQuaternion(m.cam.getWorldQuaternion(T.qa)).applyQuaternion(T.pai).add(m.W3.position);
      luz.position.lerp(T.p, h); luz.target.position.lerp(m.W3.position, h);
    };
    pos(m.sol, -1.5, 1.35, 1.05); pos(m.r1, 1.2, 0.5, 0.7); pos(m.r2, -1.3, -0.3, 0.5);
    m.sol.intensity = mix(m.sol.intensity, L.principal); m.r1.intensity = mix(m.r1.intensity, L.lateral); m.r2.intensity = mix(m.r2.intensity, L.preenchimento);
    m.cena.environmentIntensity = mix(m.cena.environmentIntensity, L.ambiente);
    m.mats.forEach(function (x) { x.envMapIntensity = mix(x.envMapIntensity, L.ambiente); });
    m.chao.forEach(function (x) { if (x) x.material.opacity *= 1 - h; });
    chaoVisivel(m, h < 0.999);
    if (m.reflexo && h > 0.02) m.reflexo.root.visible = false;
  };

  /* ---------- sombra viva: silhueta do skate, desfocada, projetada na parede e no chao ---------- */
  var S = null;
  api.sombra = function (m) {
    if (!T) return;
    var h = api.h, op = suave((h - 0.55) / 0.45) * suave((api.entrada || 0) * 1.3) * (rampa ? 1 - suave(window.QUARTER.peso * 1.6) : 1);
    if (!S) {
      if (op <= 0) return;
      var alvo = new m.Alvo(256, 256, { generateMipmaps: true, minFilter: 1008, depthBuffer: false });
      var cam = m.cam.clone(); cam.layers.set(5); m.W3.traverse(function (o) { if (o.isMesh && o !== m.caixa) o.layers.enable(5); });
      var mat = new m.Shader({ transparent: true, depthWrite: false, uniforms: { t: { value: alvo.texture }, op: { value: 0 }, asp: { value: 1 }, desl: { value: [0, 0] }, meio: { value: [0, 0, 1] }, meio2: { value: [0, 0, 0] }, bl: { value: 1 } },
        vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy*2.0,0.9999,1.0); }",
        fragmentShader: "varying vec2 v; uniform sampler2D t; uniform float op,asp; uniform vec2 desl; uniform vec3 meio,meio2; uniform float bl;\n" +
          "float borra(vec2 p,float r,float lod){ float s=0.0; for(int i=0;i<20;i++){ float f=(float(i)+0.5)/20.0; float a=float(i)*2.39996; s+=textureLod(t,p+vec2(cos(a)/asp,sin(a))*sqrt(f)*r,lod).r; } return s/20.0; }\n" +
          "void main(){ if(length((v-meio.xy)*vec2(asp,1.0))>meio.z && length((v-meio2.xy)*vec2(asp,1.0))>meio2.z) discard;\n" + /* so calcula perto do skate e da pessoa */
          "float a=borra(v-desl,0.06*bl,2.6+bl*0.5)*0.40/sqrt(bl)+borra(v-desl*0.4,0.022*bl,1.8+bl*0.4)*0.30/bl; gl_FragColor=vec4(0.105,0.09,0.075,a*op); }" });
      var malha = new m.Malha(new m.Plano(1, 1), mat); malha.frustumCulled = false; malha.renderOrder = -50; m.cena.add(malha);
      S = { alvo: alvo, cam: cam, mat: mat, malha: malha, preto: new m.Basico({ color: 16777215, toneMapped: false }), v: new T.V() };
    }
    S.malha.visible = op > 0.002 && m.W3.visible; if (!S.malha.visible) return;
    var c = S.cam, g = m.gl; c.fov = m.cam.fov; c.aspect = m.cam.aspect; c.near = m.cam.near; c.far = m.cam.far; c.updateProjectionMatrix();
    m.cam.updateMatrixWorld(); m.cam.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.updateMatrixWorld();
    var velho = g.getRenderTarget(), fundoCena = m.cena.background, mo = m.cena.overrideMaterial, auto = g.shadowMap.autoUpdate, cor = S.cor || (S.cor = m.mats.size ? m.mats.values().next().value.color.clone() : null), alfa = g.getClearAlpha();
    if (cor) g.getClearColor(cor);
    m.cena.background = null; m.cena.overrideMaterial = S.preto; g.shadowMap.autoUpdate = false;
    g.setRenderTarget(S.alvo); g.setClearColor(0, 1); g.clear(); g.render(m.cena, c);
    m.cena.background = fundoCena; m.cena.overrideMaterial = mo; g.shadowMap.autoUpdate = auto; g.setRenderTarget(velho); if (cor) g.setClearColor(cor, alfa);
    /* quanto mais alto o skate, mais longe e mais difusa a sombra */
    var u = S.mat.uniforms, s = api.L.tamanho / 0.74, alto = Math.max(0, F.p[2]), asp = m.cam.aspect, lx = 0.028 + 0.34 * alto, ly = 0.02 + 0.26 * alto;
    S.v.setFromMatrixPosition(m.W3.matrixWorld).project(m.cam);
    u.asp.value = asp; u.op.value = op; u.bl.value = 1 + 3.2 * alto; u.desl.value = [lx * s / asp, -ly * s];
    u.meio.value = [(S.v.x + 1) / 2 + lx * s / asp, (S.v.y + 1) / 2 - ly * s, 0.6 * s + 0.12];
    var vp = gente && gente.eixo && gente.eixo.visible ? vagaPessoa : null; u.meio2.value = vp ? [vp.x / largura, 1 - (vp.y - window.scrollY) / altura, vp.h / altura * 0.56 + 0.08] : [0, 0, 0];
  };
  /* ---------- controle: o ponteiro e o pe ----------
     ponta (nose/tail): apoiar empina, raspar da o pop.  meio: so apoia o peso.
     no ar: raspar de lado faz flip, encostar segura (catch). */
  var F = new FisicaSkate(C.fisica), dedos = new Map();
  F.aoEvento = function (n, d) {
    if (navigator.vibrate && !calmo && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(n === "caiu" ? 22 : n === "raspada" ? 5 : 10);
    var nota = document.querySelector(".pista-nota"), t = SITE.corrimao && SITE.corrimao.falas || {};
    if (nota && F.trilho && F.trilho.ativo) { var f = n === "trilho" ? t[d.tipo] : n === "caiu" ? t.caiu : null; if (f) nota.textContent = f; }
    if (api.aoEvento) api.aoEvento(n, d);
  };
  function pisar() { var x = null, y = 0; dedos.forEach(function (d) { if (!d.gasto && !d.ar) { x = d.x0; y = d.y0; } }); F.pisar(x, y); }
  function soltarTudo() { dedos.clear(); F.pisar(null); }
  /* ponto da tela no plano de descanso do skate, em metros */
  function noChao(X, Y, f) { /* f: usa o plano de quando o dedo encostou */
    var Q = f ? f.q : T.qr, O = f ? f.o : T.pr;
    var q = raio(X, Y), n = T.a.set(0, 0, 1).applyQuaternion(Q), deLado = f ? f.lado : ehLado(q, n);
    if (deLado) { /* visto de lado (projetos): comprimento na horizontal, altura da tela na vertical */
      q.multiplyScalar(-O.z).sub(O); var ex = T.a.set(1, 0, 0).applyQuaternion(Q); ex.z = 0; ex.normalize(); return [q.dot(ex) / T.esc, q.y / T.esc];
    }
    var k = O.dot(n) / q.dot(n); q.multiplyScalar(k).sub(O);
    var z = n, y = q.dot(z.set(0, 1, 0).applyQuaternion(Q)), x = q.dot(z.set(1, 0, 0).applyQuaternion(Q));
    return [x / T.esc, y / T.esc];
  }
  function raio(X, Y) { return T.b.set((X / largura * 2 - 1 + T.e[8]) / T.e[0], (1 - Y / altura * 2 + T.e[9]) / T.e[5], -1); }
  function naRampa() { return !!rampa && window.QUARTER.peso > 0.5; }
  function ehLado(q, n) { return naRampa() || Math.abs(q.dot(n)) / q.length() < 0.45; }
  /* o dedo esta sobre o skate? devolve o ponto no comprimento/largura vistos de cima */
  function acerta(X, Y, folga) {
    if (!T || !T.e || !t0) return null;
    var melhor = 9, g = raio(X, Y), gx = g.x, gy = g.y, d = T.b;
    for (var i = -8; i <= 8; i++) {
      d.set(i / 8 * 0.36 * T.esc, 0, 0).applyQuaternion(T.qc).add(T.pc); var w = -d.z;
      melhor = Math.min(melhor, Math.hypot(d.x / w - gx, d.y / w - gy) * w);
    }
    return melhor < (0.105 + folga) * T.esc ? noChao(X, Y) : null;
  }
  function livre(e) { return !(e.target.closest && e.target.closest("a,button,input,textarea,select,summary,dialog,.aviso")) && !raiz.classList.contains("janela-aberta"); }
  function velocidade(d) {
    var a = d.r, u = a[a.length - 1], i = a.length - 1; while (i > 0 && u[2] - a[i - 1][2] < 55) i--;
    var t = Math.max(0.012, (u[2] - a[i][2]) / 1000); return [(u[0] - a[i][0]) / t, (u[1] - a[i][1]) / t];
  }
  function comer(e) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); }
  function golpe(d) { /* raspou rapido o bastante? no chao, so nas pontas */
    if (F.estado !== "ar" && !d.ponta) return false;
    if (d.toque && dedo && dedo.r !== 2) return false;
    var k = C.fisica && C.fisica.sensibilidade || 1.5, v = velocidade(d).map(function (x) { return x * k; }), n = Math.hypot(v[0], v[1]), andou = Math.hypot(d.x - d.mx, d.y - d.my);
    var cru = v; if (d.lado && F.estado !== "ar") v = [v[1], v[0]]; /* de lado, puxar para baixo e o pop; para o lado, shove */
    if (naRampa() && F.estado !== "ar") { var px = d.px - d.sx, py = d.py - d.sy; v = Math.abs(px) < Math.abs(py) * 0.55 ? [n, 0] : [n * 0.6, (px < 0 ? -1 : 1) * n * 0.6]; } /* na curva: para baixo, pop reto; na diagonal, shove */
    if (n < 0.6 || andou < (F.estado === "ar" ? 0.045 : 0.08)) return false;
    var ok = F.estado !== "ar" ? d.ponta && F.pop(d.x0, d.y0, v[0], v[1]) : F.toqueNoAr(d.x0, d.y0, v[0], v[1]);
    if (ok) { d.gasto = true; d.dir = [cru[0] / n, cru[1] / n]; pisar(); }
    return ok;
  }
  var no = { capture: true, passive: false }, noSkate = false;
  addEventListener("pointerdown", function (e) {
    noSkate = false; if (e.button || !livre(e)) return;
    var h = acerta(e.clientX, e.clientY, e.pointerType === "touch" ? 0.035 : 0.01); if (!h) return;
    noSkate = true; e.stopImmediatePropagation(); if (e.pointerType === "mouse") e.preventDefault();
    F.levantar();
    var lado = ehLado(raio(e.clientX, e.clientY), T.a.set(0, 0, 1).applyQuaternion(T.qr));
    var d = { lado: lado, q: T.qr.clone(), o: T.pr.clone(), toque: e.pointerType === "touch", id: e.pointerId, x0: lim(h[0], -0.42, 0.42), y0: lado ? 0 : lim(h[1], -0.11, 0.11), x: h[0], y: h[1], mx: h[0], my: h[1], px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY, r: [[h[0], h[1], e.timeStamp]], ar: F.estado === "ar", ponta: Math.abs(h[0]) > 0.24 };
    dedos.set(d.id, d); pisar();
    if (d.ar) setTimeout(function () { if (dedos.get(d.id) === d && !d.gasto && Math.hypot(d.px - d.sx, d.py - d.sy) < 12) { d.gasto = true; F.pegar(); } }, 85);
    if (e.pointerType === "mouse") raiz.style.cursor = "grabbing";
  }, no);
  addEventListener("pointermove", function (e) {
    var d = dedos.get(e.pointerId); if (!d) return; e.stopImmediatePropagation();
    var lista = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!lista.length) lista = [e];
    lista.forEach(function (c) { var h = noChao(c.clientX, c.clientY, d); d.x = h[0]; d.y = h[1]; d.r.push([h[0], h[1], c.timeStamp]); });
    if (d.r.length > 24) d.r.splice(0, d.r.length - 24);
    d.px = e.clientX; d.py = e.clientY;
    if (d.gasto) { /* mesmo dedo, sem soltar: mudou de direcao no ar = outra raspada */
      if (F.estado !== "ar" || !d.dir) return;
      var v = velocidade(d), n = Math.hypot(v[0], v[1]);
      if (n > 1 && acerta(d.px, d.py, 0.02) && (v[0] * d.dir[0] + v[1] * d.dir[1]) / n < 0.5) { d.gasto = false; d.mx = d.x; d.my = d.y; d.x0 = lim(d.x, -0.42, 0.42); d.y0 = d.lado ? 0 : lim(d.y, -0.11, 0.11); d.r = d.r.slice(-2); }
      return;
    }
    if (d.ponta || F.estado === "ar") { golpe(d); return; }
  }, no);
  function fim(e) {
    var d = dedos.get(e.pointerId); if (!d) return; e.stopImmediatePropagation();
    if (e.type === "pointerup" && !d.gasto) {
      var solto = e.timeStamp - d.r[d.r.length - 1][2] > 120; /* parou antes de soltar: nao e raspada */
      if ((solto || !golpe(d)) && d.ar && Math.hypot(d.px - d.sx, d.py - d.sy) < 12) F.pegar();
    }
    dedos.delete(d.id); pisar(); raiz.style.cursor = "";
  }
  addEventListener("pointerup", fim, no); addEventListener("pointercancel", fim, no); addEventListener("blur", soltarTudo);
  addEventListener("click", function (e) { if (noSkate || T && livre(e) && acerta(e.clientX, e.clientY, 0)) { e.stopImmediatePropagation(); e.preventDefault(); } noSkate = false; }, true); /* manobra que termina fora do skate nao clica no que esta atras */
  /* no celular a vertical continua rolando a pagina; so o tail puxado para baixo (pop) e gestos de lado ficam com o skate */
  /* projetos no celular: arrastar para o lado troca de projeto. O gesto vira rolagem, que e o que move a galeria (projetos.js).
     As pontas do skate, e o skate no ar, continuam sendo das manobras. */
  var lateral = null;
  function rolarAte(p, comp) { /* p = posicao na galeria (1.5 = entre o 2o e o 3o); desfaz a suavizacao do projetos.js para a foto seguir o dedo */
    var R = api.trecho, i = Math.floor(p + 1e-4), f = Math.max(0, p - i);
    window.scrollTo({ top: R.inicio + (f < 1e-3 ? i : i + 0.22 + 0.56 * (0.5 - Math.sin(Math.asin(1 - 2 * f) / 3))) * R.passo, behavior: comp });
  }
  function soltarLateral(parado) {
    var l = lateral; lateral = null; if (!l || !l.r) return;
    var a = l.p, u = a[a.length - 1], v = (u[0] - a[0][0]) / Math.max(16, u[1] - a[0][1]), para = Math.round(l.agora);
    if (!parado && para === l.de && Math.abs(v) > 0.3 && v * (u[0] - l.x) > 0) para += v < 0 ? 1 : -1;
    rolarAte(lim(para, 0, l.max), calmo ? "instant" : "smooth");
  }
  addEventListener("touchstart", function (e) {
    if (e.touches.length > 1) { soltarLateral(true); return; }
    lateral = null;
    var y = window.scrollY, t = e.touches[0], R = api.trecho;
    if (!noite || !R || alvo(y) > 0.5 || y > R.fim || raiz.classList.contains("no-board") || raiz.classList.contains("janela-aberta") || e.target.closest && e.target.closest("button,input,textarea,select,dialog,.aviso")) return;
    var h = acerta(t.clientX, t.clientY, 0.035); if (h && (F.estado === "ar" || Math.abs(h[0]) >= 0.24)) return;
    var max = noite.querySelectorAll(".projeto").length - 1, de = lim(Math.round((y - R.inicio) / R.passo), 0, max);
    lateral = { x: t.clientX, y: t.clientY, de: de, agora: de, max: max, r: false, p: [] };
  }, no);
  addEventListener("touchmove", function (e) {
    var l = lateral; if (!l) return;
    var t = e.touches[0], dx = t.clientX - l.x;
    if (!l.r) {
      var ex = Math.abs(dx), ey = Math.abs(t.clientY - l.y);
      if (ex + ey < 4) { comer(e); return; }
      if (ex <= ey || !e.cancelable) { lateral = null; return; } /* vertical: a pagina rola normal */
      l.r = true; soltarTudo();
    }
    comer(e);
    l.p.push([t.clientX, e.timeStamp]); while (l.p.length > 2 && e.timeStamp - l.p[0][1] > 100) l.p.shift();
    l.agora = lim(l.de - dx / largura, Math.max(0, l.de - 1), Math.min(l.max, l.de + 1));
    rolarAte(l.agora, "instant");
  }, no);
  addEventListener("touchend", function (e) { var l = lateral; soltarLateral(!!(l && l.r && e.timeStamp - l.p[l.p.length - 1][1] > 120)); }, true);
  addEventListener("touchcancel", function () { soltarLateral(true); }, true);
  var dedo = null;
  addEventListener("touchstart", function (e) {
    if (!livre(e)) { dedo = null; return; }
    var t = e.changedTouches[0], h = acerta(t.clientX, t.clientY, 0.035);
    if (!h) { if (e.touches.length === 1) dedo = null; return; }
    if (F.estado === "ar" || e.touches.length > 1) { dedo = { r: 2 }; comer(e); return; }
    if (Math.abs(h[0]) < 0.24) { dedo = { r: 1 }; e.stopImmediatePropagation(); return; }
    dedo = { x: t.clientX, y: t.clientY, r: 0, tail: h[0] < 0 }; e.stopImmediatePropagation();
  }, no);
  addEventListener("touchmove", function (e) {
    if (!dedo) return;
    if (!dedo.r) {
      var t = e.touches[0], ex = Math.abs(t.clientX - dedo.x), ey = t.clientY - dedo.y;
      if (ex + Math.abs(ey) < 4) { comer(e); return; }
      dedo.r = Math.abs(ey) > ex * 1.2 && !(ey > 0 && (dedo.tail || window.scrollY < 2)) ? 1 : 2;
      if (dedo.r === 1) soltarTudo();
    }
    if (dedo.r === 2) comer(e); else e.stopImmediatePropagation();
  }, no);
  addEventListener("touchend", function (e) { if (!e.touches.length) dedo = null; }, true);
  api.fisica = F; api.alvo = alvo; api.escuroPronto = function () { return !noite || ultimoR >= 0; };
  api.naTela = function (u) { var q = T.a.set(u * T.esc, 0, 0).applyQuaternion(F.estado === "ar" ? T.qc : T.qr).add(T.pc), e = T.e; return [((q.x * e[0] / -q.z - e[8]) + 1) / 2 * largura, (1 - (q.y * e[5] / -q.z - e[9])) / 2 * altura]; }; /* ponto do skate na tela, para testes */
  Object.defineProperty(api, "pista", { get: function () { return { ande: ande, vagas: vagas, pista: pista }; } });
  window.HERO = api;

  /* ---------- montagem ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    fundo = document.querySelector(".hero-fundo"); arrumarFundo(); medirTrechos(); transicao(alvo(window.scrollY)); medirVagas();
    if (document.fonts) document.fonts.ready.then(medirVagas);
    var corpo = document.querySelector("main"); if (corpo && window.ResizeObserver) new ResizeObserver(medirVagas).observe(corpo);
    /* barra do topo: some ao descer e volta ao subir */
    var yAntes = window.scrollY;
    addEventListener("scroll", function () {
      var y = window.scrollY; raiz.classList.toggle("rolou", y > altura * 0.5);
      if (y < altura * 0.5) raiz.classList.remove("topo-some"); else if (Math.abs(y - yAntes) > 6) raiz.classList.toggle("topo-some", y > yAntes);
      yAntes = y;
    }, { passive: true });
    /* links internos */
    addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute("href").slice(1), el = document.getElementById(id), y = id === "top" ? 0 : id === "projects" && noite ? inicioProj + 10 : id === "corrimao" && pista ? pista.topo + 4 : el ? el.getBoundingClientRect().top + window.scrollY : null;
      if (y === null) return; e.preventDefault();
      var j = a.closest("dialog"); if (j) j.close();
      history.replaceState(null, "", id === "top" ? location.pathname + location.search : "#" + id);
      window.scrollTo({ top: y, behavior: Math.abs(y - window.scrollY) > altura * 3 || calmo ? "instant" : "smooth" });
    });
    addEventListener("resize", function () { medir(); medirTrechos(); medirVagas(); arrumarFundo(); ultimoR = -1; transicao(alvo(window.scrollY)); });
  });
})();
