/* HEXORA — 3D scenes (Three.js). Bundled into assets/js/hx3d.js:
     cd tools/hx3d && npm ci && npm run build   (three and esbuild versions are pinned in package.json)
   main.js loads the bundle only when a 3D spot is about to be seen and WebGL works; otherwise the picture fallback stays.
   HX3D.mount(el, { kind: "mark" })                → the Hexora mark (simple H)
   HX3D.mount(el, { kind: "logo" })                → the logo's own H, solid (home page hero; outline from the Higgsfield 3D model)
   HX3D.mount(el, { kind: "tile", icon: "<path…>" }) → a glass hex tile carrying a service's line icon (service pages)
   Each scene draws only while it is on screen, pauses when the tab is hidden, and draws one still frame for "reduce motion". */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, Path, ExtrudeGeometry, Mesh, MeshPhysicalMaterial, MeshBasicMaterial,
  PlaneGeometry, ShapeGeometry, CanvasTexture, TextureLoader, SRGBColorSpace, ACESFilmicToneMapping, NoToneMapping, PMREMGenerator, DirectionalLight, AmbientLight, Color, BufferAttribute
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const RED_HI = new Color("#00D8FD"), RED = new Color("#0065FC"), RED_DEEP = new Color("#7B2BFD");   // names kept; the brand is now cyan -> blue -> violet

function hexPoints(r) {   // pointy-top hexagon
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 90); pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return pts;
}
function hexShape(r, hole) {
  const s = new Shape(); hexPoints(r).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  if (hole) { const h = new Path(); hexPoints(hole).reverse().forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); h.closePath(); s.holes.push(h); }
  return s;
}
// the brand gradient, sampled from the logo file: cyan (top left) -> blue -> violet (bottom right)
const STOPS = [[0, "#00D8FD"], [.5, "#0065FC"], [1, "#7B2BFD"]].map(([t, c]) => [t, new Color(c)]);
function gradAt(t, c) { t = Math.min(1, Math.max(0, t)); let k = 1; while (k < STOPS.length - 1 && t > STOPS[k][0]) k++; const [t0, c0] = STOPS[k - 1], [t1, c1] = STOPS[k]; return c.copy(c0).lerp(c1, (t - t0) / (t1 - t0)); }
// colours each vertex of a geometry from a function of its position (x, y in -1..1)
function paintBy(geo, fn) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new Color();
  for (let i = 0; i < pos.count; i++) { fn(pos.getX(i), pos.getY(i), c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute("color", new BufferAttribute(col, 3));
  return geo;
}
// rim of the service tile: the same gradient from top to bottom
function paint(geo) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox;
  return paintBy(geo, (x, y, c) => gradAt(1 - (y - min.y) / (max.y - min.y || 1), c));
}
const bevel = (depth, size) => ({ depth, bevelEnabled: true, bevelThickness: size, bevelSize: size, bevelSegments: 5, curveSegments: 6 });
const glossy = extra => new MeshPhysicalMaterial(Object.assign({ vertexColors: true, metalness: .55, roughness: .22, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.1 }, extra));

// the Hexora mark as a clear 3D "H": the logo's hexagon outline (slanted pillar tops and feet) with a straight crossbar, solid and bevelled.
// Colours follow the logo: brand-gradient front, WHITE-to-grey walls on the faces that look to the right (the pale inner walls in the logo),
// DARK-red undersides on the faces that look down (the feet in the logo), deep red on the remaining sides.
const H_PTS = [[-1.1, -.78], [-.4, -1.18], [-.4, -.17], [.4, -.17], [.4, -1.18], [1.1, -.78], [1.1, .78], [.4, 1.18], [.4, .17], [-.4, .17], [-.4, 1.18], [-1.1, .78]];
function mark() {
  const g = new Group(), D = .5;
  const sh = new Shape(); H_PTS.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const geo = new ExtrudeGeometry(sh, bevel(D, .035)); geo.translate(0, 0, -D / 2);
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = new Float32Array(pos.count * 3);
  const c = new Color(), white = new Color("#1E3BEA"), grey = new Color("#0A087F"), foot = new Color("#6632FB"), deep = new Color("#041AC0");   // logo walls: blue to navy, violet feet
  for (let i = 0; i < pos.count; i++) {
    const nx = nor.getX(i), ny = nor.getY(i), nz = Math.abs(nor.getZ(i));
    if (nz > .85) gradAt((pos.getX(i) / 2.2 - pos.getY(i) / 2.4 + 1) / 2, c);      // front and back faces: the brand gradient
    else if (nx > .55) c.copy(white).lerp(grey, Math.min(1, Math.max(0, (.9 - pos.getY(i)) / 2.2)));   // right-looking walls: white, greying downwards
    else if (ny < -.55) c.copy(foot).lerp(deep, (pos.getX(i) + 1.1) / 2.2 * .5);    // undersides: deep red
    else c.copy(deep);                                                               // left / top walls and the bevels
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new BufferAttribute(col, 3));
  const front = glossy({ metalness: .1, roughness: .4, clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: .22 });
  const side = new MeshPhysicalMaterial({ vertexColors: true, metalness: 0, roughness: .85, envMapIntensity: .05 });   // the walls are matte so the white stays white and the feet stay dark
  const mesh = new Mesh(geo, [front, side]);   // group 0 = front/back faces, group 1 = the walls
  g.add(mesh);
  return g;
}
// the logo's own H (home page hero). Its outline was traced from a 3D model of the logo made with Higgsfield (sam_3_3d),
// extruded here into a solid with bevelled edges; the front and back carry the logo's own colours (assets/img/hero/h-logo-face.webp,
// mapped flat across the outline), the walls follow the logo's dark blue / violet sides.
const LOGO_PTS = [[0.3576, 1.0471], [0.3542, 0.4088], [-0.7074, -0.1681], [-0.7074, 0.3166], [-0.3559, 0.547], [-0.3524, 1.0454], [-1.1, 0.5385], [-1.0949, -0.5641], [-0.361, -1.042], [-0.3593, -0.4395], [0.349, -0.0111], [0.361, -1.0471], [1.0949, -0.5607], [1.1, 0.5538]];
function logo(faceUrl) {
  const g = new Group(), D = .36;
  const sh = new Shape(); LOGO_PTS.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const geo = new ExtrudeGeometry(sh, bevel(D, .03)); geo.translate(0, 0, -D / 2);
  geo.computeBoundingBox(); const bb = geo.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = new Float32Array(pos.count * 3);
  const c = new Color(), top = new Color("#1748E0"), low = new Color("#1E0A80"), foot = new Color("#4B22C9");
  for (let i = 0; i < pos.count; i++) {
    const t = (bb.max.y - pos.getY(i)) / h;
    if (nor.getY(i) < -.55) c.copy(foot); else c.copy(top).lerp(low, t);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new BufferAttribute(col, 3));
  const face = new MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .62, specularIntensity: .35, envMapIntensity: .04 });   // satin: the logo's own colours, a soft sheen only
  new TextureLoader().load(faceUrl, tex => {
    tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8;
    tex.repeat.set(1 / w, 1 / h); tex.offset.set(-bb.min.x / w, -bb.min.y / h);   // the caps' UVs are their x, y: map the picture over the outline
    face.map = tex; face.needsUpdate = true;
    g.userData.ready = true; if (g.userData.onReady) g.userData.onReady();   // shown only once it wears the logo
  });
  const side = new MeshPhysicalMaterial({ vertexColors: true, metalness: .2, roughness: .5, clearcoat: .3, envMapIntensity: .25 });
  g.add(new Mesh(geo, [face, side]));   // group 0 = front/back faces, group 1 = the walls
  return g;
}
// a dark glass hex tile with a gradient rim and a glowing line icon on its face
function tile(icon) {
  const g = new Group();
  const body = new ExtrudeGeometry(hexShape(1), bevel(.2, .05)); body.center();
  g.add(new Mesh(body, new MeshPhysicalMaterial({ color: new Color("#17171a"), metalness: .2, roughness: .26, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1, sheen: .3, sheenColor: new Color("#2F7BFF") })));
  const rim = paint(new ExtrudeGeometry(hexShape(1.14, 1.06), bevel(.24, .025))); rim.center();
  g.add(new Mesh(rim, glossy({ metalness: .6, roughness: .2 })));
  const cv = document.createElement("canvas"); cv.width = cv.height = 512;
  const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => { const x = cv.getContext("2d"); x.clearRect(0, 0, 512, 512); x.shadowColor = "rgba(0,170,255,.85)"; x.shadowBlur = 30; x.drawImage(img, 56, 56, 400, 400); x.shadowBlur = 0; x.drawImage(img, 56, 56, 400, 400); tex.needsUpdate = true; };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="512" height="512" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + (icon || "") + "</svg>");
  const face = new Mesh(new PlaneGeometry(1.3, 1.3), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  face.position.z = .2; g.add(face);
  return g;
}

export function mount(el, opts) {
  opts = opts || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch (e) { return null; }
  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
  renderer.toneMapping = opts.kind === "tile" ? ACESFilmicToneMapping : NoToneMapping;     // the logo keeps its exact brand colours
  renderer.toneMappingExposure = opts.kind === "tile" ? 1.05 : .95; renderer.outputColorSpace = SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "hx3d-canvas"; cv.setAttribute("aria-hidden", "true");
  el.appendChild(cv);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; pmrem.dispose();
  scene.add(new AmbientLight(0xffffff, opts.kind === "tile" ? .35 : .5));
  const key = new DirectionalLight(0xffffff, opts.kind === "tile" ? 1.6 : .65); key.position.set(2.5, 3, 4); scene.add(key);
  const rimL = new DirectionalLight(0x00c8ff, 2.2); rimL.position.set(-3.5, 1.5, -2); scene.add(rimL);
  const rimR = new DirectionalLight(0x7b2bfd, 1.6); rimR.position.set(3.5, -2, -2.5); scene.add(rimR);

  const isLogo = opts.kind === "logo";
  const obj = opts.kind === "tile" ? tile(opts.icon) : isLogo ? logo(opts.face || "assets/img/hero/h-logo-face.webp") : mark();
  scene.add(obj);
  const cam = new PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 0, opts.kind === "tile" ? 6 : isLogo ? 5.6 : 6.3);

  function size() { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  size();
  let px = 0, py = 0, tx = 0, ty = 0, sy = 0, on = false, raf = 0, t0 = performance.now(), last = 0, shown = false;
  const draw = t => {
    const s = (t - t0) / 1000;
    px += (tx - px) * .06; py += (ty - py) * .06;
    // --turn (0 → 1, set by the page's scroll story on the holder) turns the logo half way round; --lift raises it
    const turn = parseFloat(el.style.getPropertyValue("--turn")) || 0;
    if (isLogo && !obj.userData.ready) return;   // the face picture is still loading: the page keeps showing its picture
    if (isLogo) {   // the home page H: hmark.js writes the lean (--hm-rx, --hm-ry) and the drag turn (--hm-yaw), in degrees
      const v = n => (parseFloat(el.style.getPropertyValue(n)) || 0) * Math.PI / 180;
      obj.rotation.y = -.2 + v("--hm-ry") + v("--hm-yaw") + Math.sin(turn * Math.PI) * .55 + (reduce ? 0 : Math.sin(s * .45) * .1);
      obj.rotation.x = -.08 + v("--hm-rx") + (reduce ? 0 : Math.sin(s * .5) * .03);
      obj.position.y = 0;   // the holder floats (CSS)
      obj.scale.setScalar(1 + (parseFloat(el.style.getPropertyValue("--hm-pop")) || 0) * .06);
      renderer.render(scene, cam);
      if (!shown) { shown = true; el.classList.add("hx3d-on"); }
      return;
    }
    obj.rotation.y = (reduce ? -.42 : -.5 + Math.sin(s * .45) * .3 * (1 - turn)) + px * .3 + (turn ? 0 : sy * .5) + turn * Math.PI * .9;   // sy: the logo turns a little as the page scrolls past it
    obj.rotation.x = -.24 + (reduce ? 0 : Math.sin(s * .5) * .05) + py * .18;
    obj.position.y = reduce ? 0 : Math.sin(s * .8) * .045;
    const k = Math.min(1, s / .9), e = 1 - Math.pow(1 - k, 3);   // entrance: scale .94 → 1 with a strong ease-out
    obj.scale.setScalar(reduce ? 1 : .94 + .06 * e);
    renderer.render(scene, cam);
    if (!shown) { shown = true; el.classList.add("hx3d-on"); }
  };
  const loop = t => { if (!on) return; raf = requestAnimationFrame(loop); if (small && t - last < 32) return; last = t; draw(t); };
  const start = () => { if (on || reduce) return; on = true; raf = requestAnimationFrame(loop); };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  if (reduce) requestAnimationFrame(draw);
  if (isLogo) obj.userData.onReady = () => requestAnimationFrame(draw);
  const io = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting && !document.hidden ? start() : stop())), { rootMargin: "80px" });
  io.observe(el);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight) start(); });
  if (!reduce) addEventListener("scroll", () => { const r = el.getBoundingClientRect(); sy = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)); }, { passive: true });
  if (fine && !reduce && !isLogo) addEventListener("pointermove", e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(() => { size(); if (reduce) draw(performance.now()); }).observe(el);
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); stop(); el.classList.remove("hx3d-on"); cv.remove(); });
  return { stop };
}
