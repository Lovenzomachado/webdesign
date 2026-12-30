/* MOTOR 3D: abre o modelo, monta a luz de estudio, cuida da camera e desenha quando algo muda.
   Onde o skate fica, a fisica, a sombra e o corrimao sao do hero.js, chamado a cada quadro. */
import {
  ACESFilmicToneMapping, AnimationMixer, BackSide, BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, DirectionalLight, FrontSide, Group, Mesh, MeshBasicMaterial, Matrix4,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SRGBColorSpace, Vector3, WebGLRenderer, WebGLRenderTarget
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

const raiz = document.documentElement;
const RODA = 0.027; /* raio da roda, em metros */
const COMPRIMENTO = 0.835;

/* estudio: sala escura com paineis de luz, que vira o reflexo dos materiais */
function estudio(gl) {
  const sala = new Scene(), cubo = new BoxGeometry(1, 1, 1);
  const peca = (cor, forca, x, y, z, l, a, p, lado = FrontSide) => {
    const m = new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca), side: lado });
    const o = new Mesh(cubo, m); o.position.set(x, y, z); o.scale.set(l, a, p); sala.add(o);
  };
  peca("#8f877c", 0.5, 0, 0, 0, 12, 12, 12, BackSide);
  peca("#fff3e2", 11, -4, 4.5, 2, 3.5, 0.1, 4);     /* painel principal, quente */
  peca("#ffffff", 5, 5.4, 1, 1, 0.1, 5, 2.4);       /* faixa lateral */
  peca("#dfe8ff", 3, -5.4, -1.5, -2, 0.1, 3, 3);    /* recorte frio */
  peca("#ffffff", 4, 0, 2, 5.4, 5, 1.1, 0.1);       /* faixa atras da camera */
  const pm = new PMREMGenerator(gl), alvo = pm.fromScene(sala, 0.03);
  pm.dispose(); cubo.dispose(); sala.children.forEach((o) => o.material.dispose());
  return alvo.texture;
}

function iniciar() {
  const tela = document.querySelector(".palco3d"), H = window.HERO, C = window.SITE;
  if (!tela || !H || !C || raiz.classList.contains("no-board")) return;
  const semSkate = (e) => { if (e) console.warn("Skate 3D:", e); tela.remove(); raiz.classList.add("no-board"); };

  let gl;
  try { gl = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { return semSkate(e); }
  gl.outputColorSpace = SRGBColorSpace; gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1;
  gl.setClearColor(0, 0); tela.appendChild(gl.domElement);

  const cena = new Scene(), cam = new PerspectiveCamera(26, 1, 0.05, 60);
  cena.environment = estudio(gl); cena.add(cam);
  const luz = (cor) => { const l = new DirectionalLight(cor, 0); cena.add(l, l.target); return l; };
  const sol = luz("#fff0dc"), lateral = luz("#ffffff"), preenche = luz("#e4ecff");
  const skate = new Group(); skate.visible = false; cena.add(skate);

  const draco = new DRACOLoader().setDecoderPath("3d/draco/"), abre = new GLTFLoader().setDRACOLoader(draco);
  const mats = new Map(), rodas = [], K = { H: 1, spin: 0 };
  let pronto = false, larg = 0, alt = 0, sujo = 2, yAntes = window.scrollY, xAntes = 0, antes = 0, balanco = 0;

  function medir() {
    larg = raiz.clientWidth; alt = window.innerHeight;
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, larg < 810 ? 1.75 : 2)); gl.setSize(larg, alt);
    cam.aspect = larg / alt; cam.updateProjectionMatrix(); sujo = 2;
  }
  medir();

  /* pose dos projetos: de perfil, com as rodas no chao do palco (--chao no css) */
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M = new Matrix4();
  function perfil() {
    const e = cam.projectionMatrix.elements, cel = larg < 810, frente = cel ? 0.74 : Math.min(0.34, alt * 0.62 / larg), chao = cel ? 0.76 : 0.83, sobe = 0.15;
    const d = COMPRIMENTO * e[0] / (2 * frente), giro = balanco;
    X.set(Math.cos(giro), 0, Math.sin(giro)); Z.set(0, Math.cos(sobe), Math.sin(sobe)); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z).normalize();
    skate.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); skate.scale.setScalar(1);
    skate.position.set(0, (1 - 2 * chao) / e[5] * d + 0.0872 * Math.cos(sobe), -d);
    return larg * frente / COMPRIMENTO; /* px por metro */
  }
  function luzDaNoite() {
    sol.position.set(-1.2, 2.4, 0.6).add(skate.position); lateral.position.set(2.2, 0.9, -1.4).add(skate.position); preenche.position.set(-2.2, 0.5, 1.8).add(skate.position);
    for (const l of [sol, lateral, preenche]) l.target.position.copy(skate.position);
    sol.intensity = 5; lateral.intensity = 4; preenche.intensity = 1.6; cena.environmentIntensity = 0.75;
  }

  /* o que o hero.js recebe */
  const m = {
    gl, cena, cam, W3: skate, K, mats, tela, comp: COMPRIMENTO, chao: [], reflexo: null, sol, r1: lateral, r2: preenche, pronto: false,
    abrirGlb: (url) => abre.loadAsync(url),
    Malha: Mesh, Geo: BufferGeometry, Atr: Float32BufferAttribute, Caixa: BoxGeometry, Plano: PlaneGeometry, Grupo: Group, Basico: MeshBasicMaterial, Shader: ShaderMaterial, Alvo: WebGLRenderTarget, Mixer: AnimationMixer
  };

  function quadro() {
    requestAnimationFrame(quadro);
    if (!pronto || !(sujo > 0 || H.vivo || H.fisica.vivo())) return; /* o toque no skate nao chega aqui: quem acorda o desenho e a fisica */
    sujo--;
    const agora = performance.now(), dt = Math.min(0.05, (agora - antes) / 1000); antes = agora;
    const y = window.scrollY, x = window.PROJETOS ? window.PROJETOS.x : 0, alvo = H.alvo(y);
    K.H += (alvo - K.H) * (1 - Math.exp(-dt * 9)); if (Math.abs(alvo - K.H) < 1e-3) K.H = alvo; else sujo = 2;
    const metro = perfil(), claro = K.H;
    K.spin += ((x - xAntes) / metro * (1 - claro) - (y - yAntes) / alt * 1.1 * claro * (window.QUARTER ? 1 - window.QUARTER.peso : 1)) / RODA;
    const quer = Math.max(-0.22, Math.min(0.22, (x - xAntes) / Math.max(dt, 0.008) / 9000)); balanco += (quer - balanco) * (1 - Math.exp(-dt * 6)); if (Math.abs(balanco) > 1e-3) sujo = Math.max(sujo, 1);
    yAntes = y; xAntes = x;
    luzDaNoite(); m.pronto = pronto; H.pose(m); H.luz(m); if (window.PROJETOS) window.PROJETOS.sombra();
    for (const r of rodas) r.rotation.y = K.spin;
    H.sombra(m); gl.render(cena, cam);
  }

  const op = C.options, leve = larg < 810 && op.modelMobileUrl;
  abre.loadAsync(leve || op.modelUrl).then(async (g) => {
    skate.add(g.scene);
    const nit = Math.min(8, gl.capabilities.getMaxAnisotropy());
    g.scene.traverse((o) => {
      if (/^wheel_/.test(o.name)) rodas.push(o);
      if (!o.isMesh) return;
      /* lixa fosca e escura: quase nao reflete o estudio */
      if (o.material.name === "lixa") { o.material.color.setScalar(0.3); o.material.specularIntensity = 0.35; }
      mats.set(o.material.uuid, o.material); if (o.material.map) o.material.map.anisotropy = nit;
    });
    skate.visible = true;
    if (gl.compileAsync) await gl.compileAsync(cena, cam);
    pronto = true; raiz.classList.add("skate-pronto"); sujo = 3;
  }).catch(semSkate);

  const mexeu = () => { sujo = 2; };
  addEventListener("scroll", mexeu, { passive: true });
  addEventListener("resize", medir);
  for (const n of ["pointermove", "pointerdown", "pointerup", "touchstart"]) addEventListener(n, mexeu, { passive: true, capture: true });
  if (window.ResizeObserver) new ResizeObserver(mexeu).observe(document.body);
  gl.domElement.addEventListener("webglcontextlost", () => { pronto = false; semSkate("contexto perdido"); });
  requestAnimationFrame(quadro);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
