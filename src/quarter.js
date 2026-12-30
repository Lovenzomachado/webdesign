/* QUARTER: rampa em arco de circulo, em metros, na mesma escala do skate. Rolar a pagina sobe, faz o rock to fakie e volta.
   Medidas em config.js > "quarter". Eixos da rampa: x = para a plataforma, y = para cima, z = largura; x 0 e onde a curva comeca.
   A geometria e feita aqui: nada para baixar, 2 desenhos por quadro. O hero.js chama QUARTER.pose. */
(function (raiz) {
  var PE = 0.3048, POL = 0.0254, lim = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var suave = function (x) { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, mix = function (a, b, t) { return a + (b - a) * t; };
  /* skate, medido no 3d/skate.glb */
  var EIXO = 0.2224, RODA = 0.0271, ALTO = 0.06, FUNDO = 0.0077; /* meio entre-eixos, raio da roda, eixo da roda abaixo da origem, fundo do shape */

  function medidas(op) {
    var Q = Object.assign({ altura: 3 * PE, raio: 6 * PE, largura: 4 * PE, plataforma: 2 * PE, cano: 2.375 * POL, canoAcima: 0.25 * POL, canoFora: 0.375 * POL, chapa: 1 * PE }, op);
    var R = Q.raio, rc = Q.cano / 2, dist = R - Q.canoFora + rc, cy = Q.altura + Q.canoAcima - rc, cx = Math.sqrt(dist * dist - (R - cy) * (R - cy));
    Q.rc = rc; Q.c = [cx, cy];
    /* a madeira da curva acaba onde encontra o cano; a plataforma comeca do outro lado dele */
    var meio = Math.atan2(cx, R - cy), abre = Math.acos(lim((R * R + dist * dist - rc * rc) / (2 * R * dist), -1, 1)); Q.fim = meio - abre;
    Q.x1 = cx + Math.sqrt(Math.max(0, rc * rc - (Q.altura - cy) * (Q.altura - cy))); Q.x2 = Q.x1 + Q.plataforma; Q.topo = meio;
    return Q;
  }

  /* onde fica o skate. s = distancia andada pelas rodas de tras na superficie; 0 = comeco da curva */
  function caminho(Q) {
    var R = Q.raio, C = Q.c;
    function roda(s) { if (s <= 0) return [s, RODA]; var a = s / R; return [(R - RODA) * Math.sin(a), R - (R - RODA) * Math.cos(a)]; }
    function acha(f, a, b) { var fa = f(a) > 0; for (var i = 0; i < 48; i++) { var m = (a + b) / 2; if (f(m) > 0 === fa) a = m; else b = m; } return (a + b) / 2; }
    function frente(s) { var a = roda(s); return acha(function (f) { var b = roda(f); return Math.hypot(b[0] - a[0], b[1] - a[1]) - 2 * EIXO; }, s, s + 3 * EIXO); }
    function angulo(s) { var a = roda(s), b = roda(frente(s)); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
    function pose(s, fi) { var a = roda(s), c = Math.cos(fi), n = Math.sin(fi); return { s: s, fi: fi, x: a[0] + EIXO * c - ALTO * n, y: a[1] + EIXO * n + ALTO * c }; }
    function local(p, q) { var dx = q[0] - p.x, dy = q[1] - p.y, c = Math.cos(p.fi), n = Math.sin(p.fi); return [dx * c + dy * n, dy * c - dx * n]; }
    /* rodas da frente quase no cano: hora de levantar o nose */
    var bate = acha(function (s) { var b = roda(frente(s)); return Math.hypot(b[0] - C[0], b[1] - C[1]) - Q.rc - RODA; }, 0, R * Q.topo - 2 * EIXO + 0.05), s1 = bate - 0.05, f1 = angulo(s1);
    /* rock: rodas de tras na curva e o fundo do shape deitado no cano, 10 cm a frente do meio */
    var encosta = function (s) { return acha(function (fi) { return local(pose(s, fi), C)[1] + FUNDO + Q.rc; }, -0.2, 1.5); };
    var sR = acha(function (s) { return local(pose(s, encosta(s)), C)[0] - 0.1; }, s1 - 0.1, R * Q.topo - 0.12), fR = encosta(sR);
    var s0 = -Q.embalo;
    /* u: 0 a 1, da rolagem */
    function em(u) {
      var t, sobe = u < 0.5; u = sobe ? u : 1 - u; /* volta de fakie pelo mesmo caminho */
      if (u < 0.36) { t = u / 0.36; var s = mix(s0, s1, 1 - Math.pow(1 - t, 1.5)); return Object.assign(pose(s, angulo(s)), { solto: true }); } /* perde velocidade subindo */
      t = suave((u - 0.36) / 0.09); var p = pose(mix(s1, sR, t), mix(f1, fR, t) + Math.sin(Math.PI * t) * Q.levanta); p.rock = t; return p;
    }
    return { em: em, roda: roda, frente: frente, local: local, s1: s1, sR: sR, f1: f1, fR: fR };
  }

  if (typeof module !== "undefined") { module.exports = { medidas: medidas, caminho: caminho, EIXO: EIXO, RODA: RODA, ALTO: ALTO, FUNDO: FUNDO }; return; }

  var Q = medidas(Object.assign({ embalo: 1.45, levanta: 0.3 }, raiz.SITE && raiz.SITE.quarter)), K = caminho(Q), api = raiz.QUARTER = { peso: 0, solto: true };
  var grupo = null, mat, chao, u = 0, sAntes = null, V = null, falou = false;

  /* rampa inteira numa malha so. t = parte: 0 curva, 1 lateral, 2 plataforma, 3 cano, 4 boca do cano, 5 costas */
  function malha(m) {
    var P = [], N = [], U = [], I = [], L = Q.largura / 2, R = Q.raio, i, n;
    function v(x, y, z, a, b, c, p, q, t) { P.push(x, y, z); N.push(a, b, c); U.push(p, q, t); return P.length / 3 - 1; }
    function faixa(a, b, c, d) { I.push(a, b, c, b, d, c); }
    for (i = 0, n = 40; i <= n; i++) { var a = Q.fim * i / n, x = R * Math.sin(a), y = R - R * Math.cos(a), k = [-Math.sin(a), Math.cos(a)]; v(x, y, L, k[0], k[1], 0, R * a, L, 0); v(x, y, -L, k[0], k[1], 0, R * a, -L, 0); if (i) { var j = P.length / 3 - 4; faixa(j, j + 2, j + 1, j + 3); } }
    [1, -1].forEach(function (z) { /* laterais */
      for (i = 0, n = 41; i <= n; i++) { var a = Q.fim * Math.min(i, 40) / 40, x = i > 40 ? Q.x1 : R * Math.sin(a), y = i > 40 ? Q.altura : R - R * Math.cos(a); v(x, 0, z * L, 0, 0, z, x, 0, 1); v(x, y, z * L, 0, 0, z, x, y, 1); if (i) { var j = P.length / 3 - 4; if (z > 0) faixa(j, j + 2, j + 1, j + 3); else faixa(j, j + 1, j + 2, j + 3); } }
      var j = P.length / 3 - 2; v(Q.x2, 0, z * L, 0, 0, z, Q.x2, 0, 1); v(Q.x2, Q.altura, z * L, 0, 0, z, Q.x2, Q.altura, 1); if (z > 0) faixa(j, j + 2, j + 1, j + 3); else faixa(j, j + 1, j + 2, j + 3);
    });
    i = v(Q.x1 - 0.01, Q.altura, L, 0, 1, 0, 0, L, 2); v(Q.x2, Q.altura, L, 0, 1, 0, Q.plataforma, L, 2); v(Q.x1 - 0.01, Q.altura, -L, 0, 1, 0, 0, -L, 2); v(Q.x2, Q.altura, -L, 0, 1, 0, Q.plataforma, -L, 2); faixa(i, i + 1, i + 2, i + 3);
    i = v(Q.x2, 0, L, 1, 0, 0, 0, L, 5); v(Q.x2, 0, -L, 1, 0, 0, 0, -L, 5); v(Q.x2, Q.altura, L, 1, 0, 0, Q.altura, L, 5); v(Q.x2, Q.altura, -L, 1, 0, 0, Q.altura, -L, 5); faixa(i, i + 1, i + 2, i + 3);
    var Lc = L + 0.004;
    for (i = 0, n = 28; i <= n; i++) { var b = i / n * Math.PI * 2, c = Math.cos(b), s = Math.sin(b); v(Q.c[0] + c * Q.rc, Q.c[1] + s * Q.rc, Lc, c, s, 0, b, L, 3); v(Q.c[0] + c * Q.rc, Q.c[1] + s * Q.rc, -Lc, c, s, 0, b, -L, 3); if (i) { var j = P.length / 3 - 4; faixa(j, j + 1, j + 2, j + 3); } }
    [1, -1].forEach(function (z) { var o = v(Q.c[0], Q.c[1], z * Lc, 0, 0, z, 0, 0, 4); for (i = 0; i <= n; i++) { var b = i / n * Math.PI * 2; v(Q.c[0] + Math.cos(b) * Q.rc, Q.c[1] + Math.sin(b) * Q.rc, z * Lc, 0, 0, z, Q.rc, 0, 4); if (i) { var j = P.length / 3; if (z > 0) I.push(o, j - 2, j - 1); else I.push(o, j - 1, j - 2); } } });
    var g = new m.Geo(); g.setAttribute("position", new m.Atr(P, 3)); g.setAttribute("normal", new m.Atr(N, 3)); g.setAttribute("info", new m.Atr(U, 3)); g.setIndex(I); return g;
  }
  /* sombra do skate na superficie: k = [distancia na curva, altura, -, forca] */
  var SOMBRA = "uniform vec4 k; float skate(vec2 p){ float b=0.035+k.y*0.5; vec2 d=abs(p-vec2(k.x+k.y*0.35,-0.02-k.y*0.15))-vec2(0.33,0.075); float a=length(max(d,0.0))+min(max(d.x,d.y),0.0); return (1.0-smoothstep(-b,b,a))*k.w/(1.0+k.y*3.0); }\n";
  function montar(m) {
    grupo = new m.Grupo(); m.cena.add(grupo);
    mat = new m.Shader({ transparent: true, uniforms: { op: { value: 0 }, k: { value: [0, 0, 0, 0] }, q: { value: [Q.raio, Q.chapa, Q.largura / 2, Q.altura] } },
      vertexShader: "attribute vec3 info; varying vec3 i,n; void main(){ i=info; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "varying vec3 i,n; uniform float op; uniform vec4 q;\n" + SOMBRA +
        "float fio(float x,float e){ float w=fwidth(x); return (1.0-smoothstep(e,e+w,abs(x)))*min(1.0,2.0*e/w); }\n" +
        "float veio(vec2 p){ return sin(p.x*7.0+sin(p.y*31.0)*0.7+sin(p.x*2.3+p.y*90.0)*0.9)*0.5+0.5; }\n" +
        /* parafuso escareado a cada 20 cm na curva e 38 cm na largura */
        "float parafuso(vec2 p){ vec2 c=vec2(mod(p.x-0.42,0.203)-0.1015,mod(p.y+0.19,0.38)-0.19); float w=max(fwidth(p.x),fwidth(p.y)); return (1.0-smoothstep(0.0035,0.0035+w,length(c)))*min(1.0,0.007/w); }\n" +
        "void main(){ int t=int(i.z+0.5); vec3 N=normalize(n), L=normalize(vec3(-0.5,0.78,0.52)); float luz=0.5+0.52*max(dot(N,L),0.0); vec3 c; vec2 p=i.xy;\n" +
        "if(t==0){ c=mix(vec3(0.80,0.69,0.54),vec3(0.84,0.74,0.60),veio(p)); c*=1.0-0.35*parafuso(p)*step(q.y+0.03,p.x);\n" +
        "  if(p.x<q.y){ c=vec3(0.66,0.655,0.64)+0.05*sin(p.y*420.0)*sin(p.y*137.0); vec2 f=vec2(p.x-q.y+0.035,mod(p.y+0.1,0.2)-0.1); c*=1.0-0.45*(1.0-smoothstep(0.005,0.008,length(f))); }\n" +
        "  c*=1.0-0.5*fio(p.x-q.y,0.0015); luz*=1.0-0.1*smoothstep(0.05,0.0,q.z-abs(p.y)); luz*=1.0-0.62*skate(p); }\n" +
        "else if(t==1){ c=mix(vec3(0.825,0.73,0.59),vec3(0.84,0.75,0.615),veio(p*vec2(0.5,1.6)+3.0)); float d=length(p-vec2(0.0,q.x))-q.x; if(p.x>q.x*0.99||p.y>q.w-0.0005) d=9.0;\n" + /* folhas do compensado na borda da curva */
        "  float topo=q.w-p.y; d=min(d,p.x>0.0&&topo<0.03&&length(p-vec2(0.0,q.x))>q.x+0.03?topo:9.0); c*=1.0-0.4*fio(d-0.0063,0.0009)-0.4*fio(d-0.0158,0.0009)-0.4*fio(d-0.0253,0.0009); luz*=0.94-0.16*smoothstep(0.35,0.0,p.y); }\n" +
        "else if(t==2){ c=mix(vec3(0.80,0.69,0.54),vec3(0.84,0.74,0.60),veio(p.yx)); c*=1.0-0.35*parafuso(p+vec2(0.36,0.0)); luz*=1.0-0.25*smoothstep(0.05,0.0,p.x); }\n" +
        "else if(t==3){ float r=max(dot(N,normalize(vec3(-0.42,0.85,0.3))),0.0); c=vec3(0.50,0.495,0.485)+0.42*pow(r,14.0)+0.1*pow(max(-N.x,0.0),3.0); luz=0.62+0.42*max(N.y,0.0); }\n" +
        "else if(t==4){ c=i.x>0.0246?vec3(0.62,0.61,0.59):vec3(0.10,0.09,0.08); luz=0.95; }\n" + /* parede de 5,5 mm */
        "else c=vec3(0.62,0.53,0.42); gl_FragColor=vec4(c*luz,op); }" });
    var r = new m.Malha(malha(m), mat); r.renderOrder = -9; r.frustumCulled = false; grupo.add(r);
    /* chao: so sombras e as juntas do piso, sobre o papel da pagina */
    chao = new m.Shader({ transparent: true, depthWrite: false, uniforms: { op: { value: 0 }, k: { value: [0, 0, 0, 0] }, q: { value: [Q.x2, Q.largura / 2, Q.altura, 0] } },
      vertexShader: "varying vec2 p; void main(){ vec4 w=vec4(position,1.0); p=vec2(w.x,-w.y); gl_Position=projectionMatrix*modelViewMatrix*w; }",
      fragmentShader: "varying vec2 p; uniform float op; uniform vec4 q;\n" + SOMBRA +
        "float cx(vec2 p,vec2 a,vec2 b,float r){ vec2 d=abs(p-(a+b)*0.5)-(b-a)*0.5; return 1.0-smoothstep(-r,r,length(max(d,0.0))+min(max(d.x,d.y),0.0)); }\n" +
        "void main(){ float a=0.34*cx(p,vec2(1.45,-q.y-0.35),vec2(q.x+0.4,q.y-0.3),0.3)+0.4*cx(p,vec2(0.35,-q.y+0.02),vec2(q.x,q.y),0.05)+0.62*skate(p)*step(p.x,0.02);\n" +
        "float w=fwidth(p.x), j=abs(mod(p.x+0.5,1.3)-0.65); a+=0.16*(1.0-smoothstep(0.003,0.003+w,j))*min(1.0,0.006/w)*smoothstep(1.9,0.7,abs(p.y))*step(p.x,0.0);\n" +
        "gl_FragColor=vec4(0.105,0.09,0.075,min(a,0.8)*op); }" });
    var f = new m.Malha(new m.Plano(12, 7), chao); f.rotation.x = -Math.PI / 2; f.renderOrder = -11; f.frustumCulled = false; grupo.add(f);
  }

  /* chamado a cada quadro. sec = trecho da pagina, lug = centro da vaga (0 a 1 na tela), T.p/T.q = pose de onde o skate vem */
  api.pose = function (m, T, F, sec, vaga, y, dt, tela, mx, my) {
    var alt = tela[1], larg = tela[0], a = lim((y - sec.topo) / sec.corre, 0, 1), fora = y < sec.topo ? sec.topo - y : y > sec.topo + sec.corre ? sec.topo + sec.corre - y : 0;
    var perto = Math.abs(fora) < alt * 1.15; api.peso = suave(1 - (Math.abs(fora) / alt - 0.08) / 0.55); api.anda = false;
    if (!grupo) { if (Math.abs(fora) > alt * 3) return; montar(m); grupo.quadros = 3; }
    if (grupo.quadros > 0) { grupo.quadros--; grupo.visible = true; mat.uniforms.op.value = chao.uniforms.op.value = 0; grupo.position.set(0, 0, -6).applyMatrix4(m.cam.matrixWorld); if (!perto) return; } /* compila antes de aparecer */
    grupo.visible = perto; if (!perto) { sAntes = null; u = a; return; }
    u += (a - u) * (1 - Math.exp(-dt * 10)); if (Math.abs(a - u) < 2e-4) u = a; else api.anda = true;
    var p = K.em(u), e = m.cam.projectionMatrix.elements; api.solto = !!p.solto; api.p = p; F.preso = api.peso > 0.5 && !p.solto;
    if (sAntes !== null && F.estado === "chao") m.K.spin += (p.s - sAntes) / RODA * api.peso; sAntes = p.s;
    if (!V) V = { p: new T.V(), q: new T.Q(), r: new T.Q(), s: new T.V(), sq: new T.Q(), M: new T.M.constructor() };
    /* camera: de frente para a lateral, um pouco do lado da curva e do alto; acompanha o skate */
    var cel = larg < 810, vista = cel ? Q.vistaCelular || 2.15 : Math.min(Q.vista || 4.3, (Q.vistaAlta || 2.7) * larg / alt), d = vista * e[0] / 2;
    var foco = cel ? mix(0.42, p.x, 0.62) : mix(0.98, p.x, 0.3), giro = (cel ? 0.5 : 0.52) + mx * 0.05, cai = 0.2 + my * 0.02;
    V.q.setFromAxisAngle(T.X, cai).multiply(V.r.setFromAxisAngle(T.Y, giro));
    V.p.set((vaga.x / larg * 2 - 1) / e[0] * d, ((1 - (vaga.y + fora) / alt * 2)) / e[5] * d, -d).sub(V.s.set(foco, 0.42, 0).applyQuaternion(V.q));
    grupo.position.copy(V.p).applyMatrix4(m.cam.matrixWorld); grupo.quaternion.copy(T.qa).multiply(V.q);
    /* skate: nose para a rampa, largura ao longo do cano */
    var c = Math.cos(p.fi), n = Math.sin(p.fi);
    V.sq.setFromRotationMatrix(V.M.makeBasis(T.x.set(c, n, 0), T.y.set(0, 0, -1), T.z.set(-n, c, 0))).premultiply(V.q);
    V.s.set(p.x, p.y, 0).applyQuaternion(V.q).add(V.p);
    T.p.lerp(V.s, api.peso); T.q.slerp(V.sq, api.peso);
    var alto = Math.max(0, F.p[2]), meio = p.s + EIXO, ks = [meio, alto + (p.rock || 0) * 0.03, 0, suave((api.peso - 0.85) / 0.15)];
    mat.uniforms.k.value = chao.uniforms.k.value = ks; mat.uniforms.op.value = chao.uniforms.op.value = 1;
    var nota = document.querySelector(".rampa .pista-nota"), diz = p.rock > 0.98 && api.peso > 0.9;
    if (diz && !falou && nota && Q.fala) nota.textContent = Q.fala; falou = diz;
  };
})(typeof window !== "undefined" ? window : globalThis);
