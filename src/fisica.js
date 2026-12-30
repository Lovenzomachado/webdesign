/* FISICA DO SKATE NA ABERTURA. Sem dependencias: recebe toques em metros e devolve posicao e rotacao.
   Eixos do chao: x = nose, y = largura, z = para fora do chao. Ajustes em config.js > "hero" > "fisica". */
(function (raiz) {
  var PI = Math.PI, V2 = PI * 2, RODA = 0.087;
  var lim = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var suave = function (a, b, x) { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  var sinal = function (x) { return x < 0 ? -1 : 1; };
  /* quaternio [x,y,z,w] */
  function mul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function norma(q) { var n = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / n, q[1] / n, q[2] / n, q[3] / n]; }
  function eixo(i, a) { var q = [0, 0, 0, Math.cos(a / 2)]; q[i] = Math.sin(a / 2); return q; }
  function vet(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function gira(q, v) { var t = vet(q, v); t = [2 * t[0], 2 * t[1], 2 * t[2]]; var c = vet(q, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; }
  function inverso(q) { return [-q[0], -q[1], -q[2], q[3]]; }
  function mistura(a, b, t) { var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d)); var o = Math.acos(d), n = Math.sin(o), i = n < 1e-3 ? 1 - t : Math.sin((1 - t) * o) / n, j = n < 1e-3 ? t : Math.sin(t * o) / n; return norma([0, 1, 2, 3].map(function (k) { return a[k] * i + b[k] * j * s; })); }
  /* pontos que tocam o chao: rodas, pontas e bordas */
  var PONTOS = [];
  [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { PONTOS.push([a * 0.215, b * 0.09, -RODA], [a * 0.412, b * 0.045, 0.045], [a * 0.2, b * 0.105, 0.004]); }); });
  var INERCIA = [0.0062, 0.047, 0.05]; /* por kg: girar no comprimento e muito mais facil */

  function Fisica(op) {
    var O = Object.assign({ gravidade: 9.8, altura: 1, giro: 1, cameraLenta: 0.5, ajuda: 0.3 }, op), F = this;
    F.estado = "chao"; F.p = [0, 0, 0]; F.q = [0, 0, 0, 1]; F.jogo = 0; F.ritmo = 1; F.ultimo = null;
    var z = 0, vz = 0, rx = 0, vx = 0, ry = 0, vy = 0, rz = 0, wz = 0, dx = 0, dy = 0, ux = 0, uy = 0; /* roll, pitch, yaw e deriva */
    var pegou = false, rot = [0, 0], w = [0, 0, 0], v = [0, 0, 0], tq = 0, tv = 0, de = null, pisa = 0, inclina = 0, alvoY = null, giroT = 0, tb = 0, resto = 0, parado = 0, roteiro = null;
    var lado = function () { return Math.cos(rz) < 0 ? -1 : 1; };
    var euler = function () { return mul(mul(eixo(2, rz), eixo(1, ry)), eixo(0, rx)); };
    var baixo = function (q) { var m = 9; for (var i = 0; i < PONTOS.length; i++) m = Math.min(m, gira(q, PONTOS[i])[2]); return m; };
    var avisa = function (n, d) { F.ultimo = n; if (F.aoEvento) F.aoEvento(n, d); };
    function tempoAr() { var g = O.gravidade; return Math.max(0.05, (vz + Math.sqrt(Math.max(0, vz * vz + 2 * g * Math.max(0, z)))) / g); }
    /* ajuda: puxa a velocidade do giro para fechar a volta na hora de cair */
    function fechar(ang, vel, T, passo) {
      if (Math.abs(vel) < 0.6) return vel;
      var fim = ang + vel * T, alvo = Math.round(fim / passo) * passo, ideal = (alvo - ang) / T;
      return vel + (ideal - vel) * O.ajuda;
    }
    /* x,y: onde o dedo raspou; a,b: velocidade dele (m/s) */
    function raspar(x, y, a, b, forca, noChao) {
      var ponta = suave(0.2, 0.36, Math.abs(x)), quina = suave(0.035, 0.09, Math.abs(y));
      var s = lado(), T = tempoAr(), n = lim(b, -4.2, 4.2) * O.giro * forca;
      if (!noChao) vx += -n * 5.3 * s * ((1 - ponta) + ponta * quina * 0.75);
      wz += n * 3.8 * sinal(x) * ponta;
      vx = lim(vx, -32, 32); wz = lim(wz, -20, 20);
      vx = fechar(rx, vx, T, V2); wz = fechar(rz, wz, T, PI);
      ux = lim(ux + a * 0.05, -0.3, 0.3); uy = lim(uy + b * 0.06, -0.3, 0.3);
    }
    F.pop = function (x, y, a, b) {
      if (F.preso || Math.abs(x) < 0.2) return false; /* preso: no cano da rampa nao da para dar o pop */
      if (F.estado === "volta" && tv > 0.45) { F.estado = "chao"; z = vz = rx = vx = ry = vy = wz = dx = dy = ux = uy = 0; } /* ja quase em pe: aceita outra */
      if (F.estado !== "chao" && F.estado !== "trilho") return false;
      var B = F.trilho, noFerro = F.estado === "trilho"; alvoY = noFerro ? 0 : B && B.ativo ? B.y : null; /* perto do corrimao o pop leva ate ele; em cima dele, tira */
      var vel = Math.hypot(a, b), u = suave(0.5, 3.4, vel), ponta = sinal(x) * suave(0.08, 0.3, Math.abs(x)), s = lado();
      vz = Math.sqrt(2 * O.gravidade * (0.17 + 0.36 * u) * O.altura); z = Math.max(z, 0); giroT = null;
      vy = ponta * s * (4.6 + 3.2 * u); F.estado = "ar"; pegou = false; pisa = 0; rot = [rx, rz];
      raspar(x, y, a, b, 1, true); avisa("pop", u); return true;
    };
    /* manobra pronta, que sempre fecha: flips e giros em voltas inteiras. nose = true sai pela frente */
    F.manobra = function (flips, giros, nose) {
      if (F.estado !== "chao" || !F.pop(nose ? 0.36 : -0.36, 0, 0, 0)) return false;
      vz = Math.sqrt(2 * O.gravidade * 0.46 * O.altura); vx = wz = ux = uy = 0;
      roteiro = { t: 0, T: tempoAr(), rx: rx, rz: rz, a: flips * V2 * lado(), b: giros * V2 }; return true;
    };
    F.toqueNoAr = function (x, y, a, b) { if (F.estado !== "ar" || pegou || roteiro) return false; raspar(x, y, a, b, 0.85); avisa("raspada"); return true; };
    F.pegar = function () {
      if (F.estado !== "ar" || pegou || roteiro) return false;
      if (Math.cos(rx) > 0.5) { pegou = true; vz -= 0.7; avisa("catch"); }
      else { vx *= 0.35; wz *= 0.5; vz -= 0.5; avisa("bateu"); } /* pisou no lado errado */
      return true;
    };
    /* dedo apoiado: nas pontas o skate empina */
    F.pisar = function (x, y) { pisa = x === null ? 0 : sinal(x) * suave(0.21, 0.3, Math.abs(x)); inclina = x === null ? 0 : lim(y / 0.1, -1, 1) * (1 - Math.abs(pisa)); };
    F.levantar = function () { if (F.estado === "queda") voltar(); };
    F.zerar = function () { if (F.estado === "chao" && Math.abs(rz) > 1e-3) { de = { p: F.p.slice(), q: F.q.slice() }; tv = 0; rz = 0; F.estado = "volta"; } };
    F.vivo = function () { return F.estado !== "chao" || pisa !== 0 || inclina !== 0 || F.jogo > 0.002 || Math.abs(z) + Math.abs(rx) + Math.abs(ry) + Math.abs(dx) + Math.abs(dy) > 1e-4 || Math.abs(vy) + Math.abs(vx) + Math.abs(vz) > 1e-3; };
    function voltar() { de = { p: F.p.slice(), q: F.q.slice() }; tv = 0; F.estado = "volta"; var f = gira(F.q, [1, 0, 0]); rz = f[0] < -0.2 ? PI : 0; }
    /* corrimao: y = lado, topo = altura do ferro acima do chao */
    function alturaFerro(k) { return F.trilho.topo - (k % 2 ? 0.082 : 0.03); }
    function cair() {
      F.estado = "queda"; tq = 0; parado = 0; v = [ux, uy, vz]; F.q = euler(); F.p = [dx, dy, z];
      var qz = eixo(2, rz), a = gira(qz, [0, vy, 0]), b = gira(mul(qz, eixo(1, ry)), [vx, 0, 0]); w = [a[0] + b[0], a[1] + b[1], a[2] + b[2] + wz];
      avisa("caiu");
    }
    function ferro() { /* devolve true se resolveu a descida no corrimao */
      var B = F.trilho; if (!B || !B.ativo || alvoY !== B.y || vz >= 0 || Math.abs(dy - B.y) > 0.13) return false;
      var k = Math.round(rz / (PI / 2)), zt = alturaFerro(k); if (z > zt) return false;
      var er = Math.abs(rx - Math.round(rx / V2) * V2), ey = Math.abs(rz - k * PI / 2);
      if (z < zt - 0.1 || er > 0.6 || ey > 0.6 || Math.abs(ry) > 0.6) { uy = sinal(-B.y) * 1.1; cair(); return true; } /* baixo demais ou torto: bate no ferro */
      rx -= Math.round(rx / V2) * V2; vx *= 0.15; vy *= 0.2; wz *= 0.1; giroT = k * PI / 2; z = zt; vz = 0; tb = 0; F.estado = "trilho"; avisa("trilho", { tipo: k % 2 ? "boardslide" : "50-50" }); return true;
    }
    function pousar() {
      roteiro = null;
      var er = Math.abs(rx - Math.round(rx / V2) * V2), ey = Math.abs(rz - Math.round(rz / PI) * PI), bate = -vz;
      if (er < 0.6 && ey < 0.65 && Math.abs(ry) < 0.6) {
        var voltas = [Math.round((rx - rot[0]) / V2), Math.round((rz - rot[1]) / PI)];
        rx -= Math.round(rx / V2) * V2; vx *= 0.12; vy *= 0.2; F.estado = "chao"; z = 0; vz = bate * (bate > 0.9 ? 0.2 : 0); wz *= 0.1;
        avisa("limpo", { flips: voltas[0], meias: voltas[1], perfeito: pegou || er < 0.15 });
      } else {
        cair();
      }
    }
    function mola(x, vel, alvo, k, c, h) { vel += ((alvo - x) * k - vel * c) * h; return [x + vel * h, vel]; }
    function corpo(h) { /* corpo rigido batendo no chao */
      v[2] -= O.gravidade * h; v[0] -= F.p[0] * 5 * h; v[1] -= F.p[1] * 5 * h;
      for (var i = 0; i < 3; i++) F.p[i] += v[i] * h;
      var a = Math.hypot(w[0], w[1], w[2]), i2, s = Math.sin(a * h / 2) / (a || 1);
      if (a > 1e-6) F.q = norma(mul([w[0] * s, w[1] * s, w[2] * s, Math.cos(a * h / 2)], F.q));
      var inv = inverso(F.q), fundo = 0;
      var angular = function (r, J) { var t = gira(inv, vet(r, J)); return gira(F.q, [t[0] / INERCIA[0], t[1] / INERCIA[1], t[2] / INERCIA[2]]); };
      for (i2 = 0; i2 < PONTOS.length; i2++) {
        var r = gira(F.q, PONTOS[i2]), prof = -RODA - (F.p[2] + r[2]); if (prof <= 0) continue; fundo = Math.max(fundo, prof);
        var c = vet(w, r), vn = v[2] + c[2]; if (vn >= 0) continue;
        var dn = angular(r, [0, 0, 1]), jn = -(1 + (vn < -0.6 ? 0.32 : 0)) * vn / (1 + vet(dn, r)[2]);
        v[2] += jn; w = [w[0] + dn[0] * jn, w[1] + dn[1] * jn, w[2] + dn[2] * jn];
        c = vet(w, r); var tx = v[0] + c[0], ty = v[1] + c[1], tt = Math.hypot(tx, ty); if (tt < 1e-4) continue;
        var dir = [-tx / tt, -ty / tt, 0], dt = angular(r, dir), k = vet(dt, r), jt = Math.min(0.38 * jn, tt / (1 + k[0] * dir[0] + k[1] * dir[1]));
        v[0] += dir[0] * jt; v[1] += dir[1] * jt; w = [w[0] + dt[0] * jt, w[1] + dt[1] * jt, w[2] + dt[2] * jt];
      }
      F.p[2] += fundo * 0.35; var am = Math.exp(-h * 0.9); w = [w[0] * am, w[1] * am, w[2] * am];
      parado = Math.hypot(v[0], v[1], v[2]) + 0.1 * Math.hypot(w[0], w[1], w[2]) < 0.28 ? parado + h : 0;
      tq += h; if (tq > 1.3 || parado > 0.16) voltar();
    }
    function passo(h) {
      var r;
      if (F.estado === "queda") { corpo(h); return; }
      if (F.estado === "volta") {
        tv = Math.min(1, tv + h / 0.6); var e = suave(0, 1, tv), alvo = eixo(2, rz);
        F.q = mistura(de.q, alvo, e); F.p = [de.p[0] * (1 - e), de.p[1] * (1 - e), de.p[2] * (1 - e) + Math.sin(PI * e) * 0.1];
        if (tv >= 1) { F.estado = "chao"; z = vz = rx = vx = ry = vy = wz = dx = dy = ux = uy = 0; }
        return;
      }
      if (F.estado === "ar") {
        vz -= O.gravidade * h; z += vz * h; dx += ux * h; if (alvoY !== null) { r = mola(dy, uy, alvoY, 95, 17, h); dy = r[0]; uy = r[1]; } else dy += uy * h; ux *= 1 - 1.5 * h; if (alvoY === null) uy *= 1 - 1.5 * h;
        r = mola(ry, vy, 0, 95, 13, h); ry = r[0]; vy = r[1];
        if (roteiro) { var rt = roteiro, k = suave(0.06, 0.84, (rt.t += h) / rt.T); rx = rt.rx + rt.a * k; rz = rt.rz + rt.b * k; vx = wz = 0; }
        else if (giroT !== null) { r = mola(rx, vx, 0, 900, 52, h); rx = r[0]; vx = r[1]; r = mola(rz, wz, giroT, 700, 46, h); rz = r[0]; wz = r[1]; }
        else if (pegou) { r = mola(rx, vx, Math.round(rx / V2) * V2, 900, 52, h); rx = r[0]; vx = r[1]; var pi = Math.round(rz / PI) * PI; if (Math.abs(rz - pi) < 0.95) { r = mola(rz, wz, pi, 420, 38, h); rz = r[0]; wz = r[1]; } else rz += wz * h; }
        else { rx += vx * h; rz += wz * h; }
        F.q = euler(); if (ferro()) { if (F.estado === "queda") return; } else if (vz < 0 && z + baixo(F.q) <= -RODA) { pousar(); if (F.estado === "queda") return; }
      } else if (F.estado === "trilho") {
        tb += h; if (!F.trilho || !F.trilho.ativo) { F.estado = "ar"; vz = 0; pegou = true; alvoY = 0; giroT = Math.floor(rz / PI + 0.5) * PI; avisa("saiu"); } /* acabou o ferro */
        else {
          z = alturaFerro(Math.round(giroT / (PI / 2)));
          r = mola(rx, vx, Math.sin(tb * 5.3) * 0.035, 500, 30, h); rx = r[0]; vx = r[1]; r = mola(ry, vy, pisa * lado() * 0.1, 420, 30, h); ry = r[0]; vy = r[1];
          r = mola(rz, wz, giroT + Math.sin(tb * 3.1) * 0.03, 300, 26, h); rz = r[0]; wz = r[1]; r = mola(dy, uy, F.trilho.y, 260, 30, h); dy = r[0]; uy = r[1]; r = mola(dx, ux, 0, 40, 11, h); dx = r[0]; ux = r[1];
        }
        F.q = euler();
      } else {
        vz -= O.gravidade * h; z += vz * h; if (z < 0) { z = 0; vz = vz < -0.5 ? -vz * 0.2 : 0; }
        var s = lado(), empina = pisa * s * 0.33;
        r = mola(ry, vy, empina, 420, 30, h); ry = r[0]; vy = r[1];
        r = mola(rx, vx, inclina * s * 0.1, 620, 27, h); rx = r[0]; vx = r[1];
        r = mola(rz, wz, Math.round(rz / PI) * PI, 260, 30, h); rz = r[0]; wz = r[1];
        r = mola(dx, ux, 0, 40, 11, h); dx = r[0]; ux = r[1]; r = mola(dy, uy, 0, 40, 11, h); dy = r[0]; uy = r[1];
        if (Math.abs(rz) > PI + 1 ) rz -= sinal(rz) * V2;
        F.q = euler();
      }
      /* as rodas nunca atravessam o chao: empinar gira em volta do eixo */
      F.p = [dx, dy, F.estado === "chao" ? z + Math.max(0, -RODA - baixo(F.q)) : z];
    }
    F.avancar = function (dt) {
      var ar = F.estado === "ar" && !pegou;
      F.ritmo += ((ar ? O.cameraLenta : 1) - F.ritmo) * (1 - Math.exp(-dt * (ar ? 16 : 10)));
      F.jogo += ((F.estado === "ar" || F.estado === "queda" ? 1 : 0) - F.jogo) * (1 - Math.exp(-dt * (F.estado === "ar" ? 7 : 2.6)));
      if (F.jogo < 0.002 && F.estado === "chao") F.jogo = 0;
      resto += Math.min(dt, 0.05) * F.ritmo; for (var h = 1 / 480; resto >= h; resto -= h) passo(h);
    };
  }
  raiz.FisicaSkate = Fisica;
  if (typeof module !== "undefined") module.exports = Fisica;
})(typeof window !== "undefined" ? window : globalThis);
