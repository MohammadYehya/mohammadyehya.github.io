// The grain on Home: about one grain for every pixel of the right-hand side, each drifting along a slow, smooth
// current, and showing only on the contour lines of a slowly shifting landscape, drawn in the page's ink.
// It needs WebGL2 with float targets; without them the page simply has no grain.
import { afterSweep } from "./sweep";

type Parts = {
  frame: HTMLElement;
  intro: HTMLElement;
  stage: HTMLElement;
  bar: HTMLElement;
  className: string;
};
export type Grain = { stop: () => void };

const HEAD = "#version 300 es\nprecision highp float;\nprecision highp int;\n";
const PCG = `
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}`;
const NOISE =
  PCG +
  `
vec3 rnd(vec3 p) { return vec3(pcg(uvec3(ivec3(floor(p)) + 65536))) / 4294967295.0; }
float corner(vec3 i, vec3 f, vec3 o) { return dot(rnd(i + o) * 2.0 - 1.0, f - o); }
float gnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(corner(i, f, vec3(0, 0, 0)), corner(i, f, vec3(1, 0, 0)), u.x),
                 mix(corner(i, f, vec3(0, 1, 0)), corner(i, f, vec3(1, 1, 0)), u.x), u.y),
             mix(mix(corner(i, f, vec3(0, 0, 1)), corner(i, f, vec3(1, 0, 1)), u.x),
                 mix(corner(i, f, vec3(0, 1, 1)), corner(i, f, vec3(1, 1, 1)), u.x), u.y), u.z);
}`;
const FULL =
  HEAD + "in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";

// The field, at a sixth of the size and redrawn every other frame (it changes slowly): how dense the grain is (r)
// and which way it drifts (g, b)
const FIELD =
  HEAD +
  NOISE +
  `
uniform vec2 focus, fade; uniform vec4 region; uniform float time, radius, clear, base, cell, flow, edge;
out vec4 o;
float psi(vec2 q, float t) { return gnoise(vec3(q, t)) + 0.5 * gnoise(vec3(q * 2.2 + 7.1, t * 1.6)); }
// The current is the curl of this, so it never gathers or thins the grain; it falls to nothing at the edges, so the
// grain runs along them and never out
float stream(vec2 x, float t) {
  vec2 a = smoothstep(vec2(0.0), vec2(edge), x - region.xy) * smoothstep(vec2(0.0), vec2(edge), region.zw - x);
  return psi(x / 280.0, t) * a.x * a.y;
}
// The landscape: gentle hills that shift slowly, with a rise in the middle
float height(vec2 p, float t) {
  return gnoise(vec3(p * 1.1, t * 0.03)) + 0.5 * gnoise(vec3(p * 2.3 + 3.0, t * 0.05)) + 0.7 * exp(-dot(p, p) * 1.3);
}
void main() {
  vec2 px = gl_FragCoord.xy * cell;
  vec2 p = (px - focus) / radius;
  // Only its contour lines show, as on a map, with a faint haze between them, fading out softly round the focus
  float c = fract(height(p, time) * 5.0);
  float line = 1.0 - smoothstep(0.04, 0.15, min(c, 1.0 - c));
  float d = (line * 0.95 + 0.04) * (1.0 - smoothstep(0.5, 1.05, length(p * vec2(0.95, 1.0))));
  d *= (1.0 - smoothstep(clear - 110.0, clear, px.y)) * smoothstep(base, base + 60.0, px.y) * smoothstep(fade.x, fade.y, px.x);
  float t = time * 0.06, h = 1.5;
  float a = stream(px, t);
  vec2 v = vec2(stream(px + vec2(0.0, h), t) - a, a - stream(px + vec2(h, 0.0), t)) / h * 280.0;
  o = vec4(d, v * flow, 1.0);
}`;

// Each grain moves along the current, a midpoint step at a time; now and then one starts again somewhere new
const MOVE =
  HEAD +
  PCG +
  `
uniform sampler2D state, field; uniform vec2 span; uniform vec4 region; uniform float dt, life; uniform uint frame;
out vec4 o;
void main() {
  ivec2 ij = ivec2(gl_FragCoord.xy);
  vec4 s = texelFetch(state, ij, 0);
  vec2 v = texture(field, s.xy / span).gb;
  vec2 p = s.xy + texture(field, (s.xy + v * dt * 0.5) / span).gb * dt;
  vec3 r = vec3(pcg(uvec3(uvec2(ij), frame))) / 4294967295.0;
  vec2 lo = region.xy, hi = region.zw;
  if (r.x < dt / life) p = lo + r.yz * (hi - lo);
  p = lo + mod(p - lo, hi - lo);
  o = vec4(p, s.zw);
}`;

// One point per grain; whether it shows depends on how dense the field is where it stands
const DOTS_VS =
  HEAD +
  `
uniform sampler2D state, field; uniform vec2 res, span; uniform int side;
uniform float amount, alpha, size;
out float vA;
void main() {
  ivec2 ij = ivec2(gl_VertexID % side, gl_VertexID / side);
  vec4 s = texelFetch(state, ij, 0);
  float d = texture(field, s.xy / span).r;
  vA = smoothstep(s.z - 0.025, s.z + 0.025, d * amount) * alpha;
  gl_Position = vA > 0.003 ? vec4(s.xy / res * 2.0 - 1.0, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = floor(size) + (s.w < fract(size) ? 1.0 : 0.0); // whole pixels only, so no grain flickers between sizes
}`;
const DOTS_FS =
  HEAD +
  "uniform vec3 ink; in float vA; out vec4 o; void main() { o = vec4(ink * vA, vA); }";

const CELL = 6;
type Vec4 = [number, number, number, number];

// Home's stage is marked data-preparing until the grain's shaders are ready (or it can't have them), for the opening and
// the sweep to wait for before they show the page
export function startGrain(parts: Parts): Grain | null {
  const { stage, className } = parts;
  const cv = document.createElement("canvas");
  cv.className = className;
  cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
  });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const programs: WebGLProgram[] = [];
  const link = (vs: string, fs: string) => {
    const prog = gl.createProgram();
    if (!prog) return null;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
      gl.deleteShader(sh);
    }
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    programs.push(prog);
    return prog;
  };
  const fieldProg = link(FULL, FIELD),
    moveProg = link(FULL, MOVE),
    dotsProg = link(DOTS_VS, DOTS_FS);
  if (!fieldProg || !moveProg || !dotsProg) return null;

  // The first time, compiling them can take the graphics driver most of a second. Asking whether they're done holds
  // the page up until they are (the opening's name included), so where the browser can tell without waiting, look
  // once a frame instead
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let waiting = 0,
    dropped = false,
    end: (() => void) | null = null;
  const drop = () => {
    dropped = true;
    cancelAnimationFrame(waiting);
    for (const p of programs) gl.deleteProgram(p);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    stage.removeAttribute("data-preparing");
  };
  const compiled = () => {
    if (dropped) return;
    if (parallel && !programs.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) {
      waiting = requestAnimationFrame(compiled);
      return;
    }
    if (programs.every((p) => gl.getProgramParameter(p, gl.LINK_STATUS)))
      end = begin(parts, cv, gl, programs, fieldProg, moveProg, dotsProg);
    else drop();
  };
  compiled();
  // Leaving Home, the grain goes on moving in the sweep's copy of the page until the line has passed
  return { stop: afterSweep(() => (end ? end() : drop())) };
}

// The rest, once the shaders are ready. Gives back what stops it
function begin(
  { frame, intro, stage, bar }: Parts,
  cv: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  programs: WebGLProgram[],
  fieldProg: WebGLProgram,
  moveProg: WebGLProgram,
  dotsProg: WebGLProgram,
) {
  // Asked for less motion, the grain drifts at half its pace. Windows asks for it whenever its own animations are
  // off, which people often do for speed, and held still the page looked broken
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = matchMedia("(max-width: 60rem)");
  const where = (prog: WebGLProgram, names: string[]) =>
    Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const uf = where(fieldProg, [
    "focus",
    "fade",
    "region",
    "time",
    "radius",
    "clear",
    "base",
    "cell",
    "flow",
    "edge",
  ]);
  const um = where(moveProg, [
    "state",
    "field",
    "span",
    "region",
    "dt",
    "life",
    "frame",
  ]);
  const ud = where(dotsProg, [
    "state",
    "field",
    "res",
    "span",
    "side",
    "amount",
    "alpha",
    "size",
    "ink",
  ]);
  gl.useProgram(moveProg);
  gl.uniform1i(um.state, 0);
  gl.uniform1i(um.field, 1);
  gl.useProgram(dotsProg);
  gl.uniform1i(ud.state, 0);
  gl.uniform1i(ud.field, 1);
  frame.prepend(cv);

  const tri = gl.createVertexArray();
  gl.bindVertexArray(tri);
  const triBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bare = gl.createVertexArray();

  const texture = (
    w: number,
    h: number,
    ifmt: number,
    fmt: number,
    type: number,
    filter: number,
    data: ArrayBufferView | null = null,
  ) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const target = (t: WebGLTexture) => {
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      t,
      0,
    );
    return f;
  };

  // Where everything sits, read from the page whenever it changes size
  const m = {
    W: 1,
    H: 1,
    fw: 0,
    fh: 0,
    edge: 90,
    radius: 1,
    clear: 1e4,
    base: -1e4,
    focus: [0, 0],
    fade: [-2, -1],
    region: [0, 0, 1, 1] as Vec4,
  };
  let fieldTex: WebGLTexture | null = null,
    fieldFbo: WebGLFramebuffer | null = null;
  const probe = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  let ink = [1, 1, 1];
  const measure = () => {
    const fb = frame.getBoundingClientRect();
    const W = Math.round(frame.clientWidth),
      H = Math.round(frame.clientHeight);
    if (W < 2 || H < 2) return false; // hidden or mid-resize: keep the last layout
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const fw = Math.ceil(W / CELL),
      fh = Math.ceil(H / CELL);
    if (fw !== m.fw || fh !== m.fh) {
      if (fieldTex) {
        gl.deleteTexture(fieldTex);
        gl.deleteFramebuffer(fieldFbo);
      }
      fieldTex = texture(fw, fh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR);
      fieldFbo = target(fieldTex);
    }
    Object.assign(m, { W, H, fw, fh });
    const rel = (r: DOMRect) => ({
      x: r.left - fb.left,
      y: r.top - fb.top,
      w: r.width,
      h: r.height,
    });
    const st = rel(stage.getBoundingClientRect());
    const phone = narrow.matches;
    const [fx, fy, rad] = phone
      ? [st.x + st.w * 0.55, st.y + st.h * 0.42, st.w * 0.62]
      : [
          st.x + st.w * 0.44,
          st.y + st.h * 0.5,
          Math.min(st.h * 0.6, st.w * 0.56),
        ];
    m.focus = [fx, H - fy];
    m.radius = rad;
    m.clear =
      H - (phone ? st.y - 24 : bar.getBoundingClientRect().bottom - fb.top); // no grain behind the nav
    m.base = phone ? H - (st.y + st.h) : -1e4; // on a phone, none past the space it has either
    const ir = rel(intro.getBoundingClientRect());
    const left = phone ? 0 : ir.x + ir.w * 0.5;
    m.region = [
      left,
      phone ? Math.max(0, m.base - 10) : 0,
      W,
      Math.min(H, m.clear + 10),
    ];
    m.fade = phone ? [-2, -1] : [ir.x + ir.w * 0.55, ir.x + ir.w + 30]; // the grain thins out under the words
    m.edge = phone ? 36 : 90;
    if (probe) {
      probe.fillStyle = "#262626"; // kept if the browser can't read the colour below
      probe.fillStyle = getComputedStyle(frame)
        .getPropertyValue("--ink")
        .trim();
      probe.fillRect(0, 0, 1, 1);
      ink = Array.from(
        probe.getImageData(0, 0, 1, 1).data.slice(0, 3),
        (v) => v / 255,
      );
    }
    return true;
  };

  // The grains themselves: about one for every pixel of the space they move in, each with a fixed chance of
  // showing (z) and of being one of the bigger ones on a big screen (w)
  let S = 0,
    cur = 0,
    thin = 1,
    size = 1,
    seededArea = 0;
  const stateTex: WebGLTexture[] = [],
    stateFbo: WebGLFramebuffer[] = [];
  const seed = () => {
    const [x0, y0, x1, y1] = m.region;
    const area = Math.max(1, (x1 - x0) * (y1 - y0));
    for (const t of stateTex) gl.deleteTexture(t);
    for (const f of stateFbo) gl.deleteFramebuffer(f);
    S = Math.max(
      256,
      Math.min(narrow.matches ? 640 : 900, Math.ceil(Math.sqrt(area * 0.95))),
    );
    const data = new Float32Array(S * S * 4);
    for (let i = 0; i < S * S; i++) {
      data[i * 4] = x0 + Math.random() * (x1 - x0);
      data[i * 4 + 1] = y0 + Math.random() * (y1 - y0);
      data[i * 4 + 2] = Math.random();
      data[i * 4 + 3] = Math.random() * 0.999;
    }
    // On a big stage there are fewer grains to the pixel, so each shows more readily. Past what that can make up for,
    // some are drawn a pixel bigger: more grains would do it too, but slow down a weaker graphics card
    const spread = (0.95 * area) / (S * S);
    thin = Math.min(1.8, Math.max(1, spread));
    const short = spread / thin,
      whole = Math.floor(Math.sqrt(Math.max(1, short)));
    size = whole + Math.max(0, short - whole * whole) / (2 * whole + 1); // 1.25 is a quarter of them at 2px, the rest at 1px
    for (let k = 0; k < 2; k++) {
      stateTex[k] = texture(
        S,
        S,
        gl.RGBA32F,
        gl.RGBA,
        gl.FLOAT,
        gl.NEAREST,
        k ? null : data,
      );
      stateFbo[k] = target(stateTex[k]);
    }
    cur = 0;
    seededArea = area;
  };

  let time = 30,
    frameNo = 1,
    last = 0,
    raf = 0,
    seen = true,
    stopped = false;
  const field = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo);
    gl.viewport(0, 0, m.fw, m.fh);
    gl.useProgram(fieldProg);
    gl.bindVertexArray(tri);
    gl.uniform2f(uf.focus, m.focus[0], m.focus[1]);
    gl.uniform1f(uf.time, time * 0.85); // the landscape shifts and the current turns a little slower than real time
    gl.uniform1f(uf.radius, m.radius);
    gl.uniform1f(uf.clear, m.clear);
    gl.uniform1f(uf.base, m.base);
    gl.uniform1f(uf.cell, CELL);
    gl.uniform1f(uf.flow, 29);
    gl.uniform4f(uf.region, ...m.region);
    gl.uniform1f(uf.edge, m.edge);
    gl.uniform2f(uf.fade, m.fade[0], m.fade[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const move = (dt: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, stateFbo[1 - cur]);
    gl.viewport(0, 0, S, S);
    gl.useProgram(moveProg);
    gl.bindVertexArray(tri);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, stateTex[cur]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.uniform2f(um.span, m.fw * CELL, m.fh * CELL);
    gl.uniform4f(um.region, ...m.region);
    gl.uniform1f(um.dt, dt);
    gl.uniform1f(um.life, 9);
    gl.uniform1ui(um.frame, frameNo++);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cur = 1 - cur;
  };
  const dots = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, m.W, m.H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(dotsProg);
    gl.bindVertexArray(bare);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, stateTex[cur]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.uniform2f(ud.res, m.W, m.H);
    gl.uniform2f(ud.span, m.fw * CELL, m.fh * CELL);
    gl.uniform1i(ud.side, S);
    gl.uniform1f(ud.amount, 0.75 * thin);
    gl.uniform1f(ud.alpha, 0.62);
    gl.uniform1f(ud.size, size);
    gl.uniform3f(ud.ink, ink[0], ink[1], ink[2]);
    gl.drawArrays(gl.POINTS, 0, S * S);
    gl.disable(gl.BLEND);
  };

  // Two seconds of flow before the grain first shows, so it opens already moving, never drawing itself in. Run a few
  // steps a frame, as all at once they'd hold up the screen for a moment (and a page sweep moving over it)
  let warming = 60;
  const warm = (steps: number) => {
    for (; steps > 0 && warming > 0; steps--, warming--) {
      time += 1 / 30;
      field();
      move(1 / 30);
    }
  };

  let odd = false;
  const tick = (dt: number) => {
    time += dt;
    odd = !odd;
    if (odd) field();
    move(dt);
  };
  const loop = (ms: number) => {
    if (warming > 0) {
      warm(6);
      if (!warming) dots();
      raf = requestAnimationFrame(loop);
      return;
    }
    const dt = last ? Math.min(0.05, (ms - last) / 1000) * (calm ? 0.5 : 1) : 0;
    last = ms;
    if (dt > 0) tick(dt);
    dots();
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (seen && !stopped) raf = requestAnimationFrame(loop);
  };

  measure();
  seed();
  // With less motion there's no opening or sweep to cover the first steps, so they run at once
  if (calm) {
    warm(60);
    dots();
  }

  const ro = new ResizeObserver(() => {
    if (stopped || !measure()) return;
    const [x0, y0, x1, y1] = m.region,
      area = (x1 - x0) * (y1 - y0);
    if (area > seededArea * 1.5 || area < seededArea / 1.5) seed(); // a much bigger or smaller space gets a fresh spread of grain
  });
  ro.observe(frame);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    run();
  });
  io.observe(cv);
  run();
  stage.removeAttribute("data-preparing");

  const end = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    for (const t of [...stateTex, fieldTex]) if (t) gl.deleteTexture(t);
    for (const f of [...stateFbo, fieldFbo]) if (f) gl.deleteFramebuffer(f);
    for (const p of programs) gl.deleteProgram(p);
    gl.deleteBuffer(triBuf);
    gl.deleteVertexArray(tri);
    gl.deleteVertexArray(bare);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cv.remove();
  };
  return end;
}
