/* The wall behind the form: one soft field of light behind a sheet of reeded glass (after the website's front page, js/hero/fluted.js).
   Plain WebGL2, nothing to download.

   1. FIELD  the light, at half size: a long band that breathes slowly, and a torch that follows the pointer
   2. SHEET  the glass: flat strips, each showing its own stretched slice of that light, a hair of shadow and of light at every joint */

const MG = 160; /* the field reaches this far past the window, px */

/* light, dark to bright, in sRGB; joint: the colour a joint catches */
const THEMES = {
  maroon: {
    ramp: [
      [0.07, 0.004, 0.014],
      [0.112, 0.01, 0.026],
      [0.208, 0.022, 0.056],
      [0.3, 0.054, 0.094],
      [0.455, 0.165, 0.198],
      [0.66, 0.37, 0.375],
    ],
    joint: [1, 0.86, 0.84],
  },
  blue: {
    ramp: [
      [0.024, 0.04, 0.07],
      [0.044, 0.072, 0.118],
      [0.082, 0.134, 0.212],
      [0.142, 0.226, 0.345],
      [0.31, 0.44, 0.6],
      [0.57, 0.7, 0.83],
    ],
    joint: [0.84, 0.92, 1],
  },
  green: {
    ramp: [
      [0.018, 0.042, 0.035],
      [0.034, 0.076, 0.063],
      [0.064, 0.146, 0.122],
      [0.104, 0.228, 0.19],
      [0.262, 0.43, 0.368],
      [0.52, 0.68, 0.615],
    ],
    joint: [0.86, 1, 0.94],
  },
};

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uRes; uniform float uDpr, uT, uOn; uniform vec3 uL; uniform float uTorch;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;
const VERT = `#version 300 es
void main(){ gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;

const FIELD =
  HEAD +
  `
out vec4 o; uniform vec2 uBN; uniform vec3 uRamp[6]; uniform float uTall;
vec3 ramp(float v){
  float at[6] = float[6](.00, .22, .46, .70, .95, 1.25); vec3 c = vec3(0.); float n = 0.;
  for (int i = 0; i < 6; i++) { float x = (v - at[i]) / .135, w = exp(-x * x); c += w * uRamp[i]; n += w; }
  return pow(c / n, vec3(2.2));
}
float g2(float x){ return exp(-x * x); }
void main(){
  vec2 p = gl_FragCoord.xy / uBN * (uRes + ${2 * MG}.) - ${MG}., q = p / uRes; float t = uT;
  /* the band climbs from the lower left to the upper right, behind the cards; it is brightest on either side of them, so their edges have light to bend */
  float yc = mix(.80, .20, smoothstep(-.05, 1.05, q.x)) + .024 * sin(q.x * 5.2 + t * .21) + .013 * sin(q.x * 9. - t * .16);
  float s = q.y - yc, up = .42 + .09 * sin(q.x * 3.1 + 1.3), dn = .25 + .035 * sin(q.x * 4.3 - .6 + t * .13);
  float band = s < 0. ? exp(-pow(-s / up, 1.7)) : exp(-pow(s / dn, 2.1));
  float run = .60 + .40 * max(g2((q.x - .20 - .03 * sin(t * .17)) / .17), g2((q.x - .82 + .03 * sin(t * .14)) / .16));
  run = mix(run, .86, uTall);
  float base = .27 - .13 * smoothstep(.0, .6, abs(s));
  float v = base + (.82 - base) * band * run;
  vec2 d = (p - uL.xy) / uTorch; d.y += .46 * d.x; float r2 = dot(d, d * vec2(.92, .86)), T = uL.z * (.40 * exp(-7.5 * r2) + .34 * exp(-2.1 * r2) + .18 * exp(-.62 * r2));
  v += T * mix(.72, .52, smoothstep(.2, .9, v));
  o = vec4(sqrt(ramp(min(v, 1.2)) * smoothstep(-.35, .12, v)), T);
}`;

const SHEET =
  HEAD +
  `
out vec4 o; uniform sampler2D tBack, tRib; uniform float uPitch, uPhase, uDeep; uniform vec3 uJoint;
vec4 back(vec2 p){ vec4 c = texture(tBack, (p + ${MG}.) / (uRes + ${2 * MG}.)); return vec4(c.rgb * c.rgb, c.a); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float x = (p.x - uPhase) / uPitch, id = floor(x), f = x - id; vec4 r = texture(tRib, vec2(f, .5));
  float mid = (id + .5) * uPitch + uPhase + (hash(vec2(id, 4.7)) - .5) * 5., at = r.x * uDeep;
  vec4 g = back(vec2(mid + at, p.y)); vec3 b = vec3(back(vec2(mid + at * .93, p.y)).r, g.g, back(vec2(mid + at * 1.07, p.y)).b);
  vec3 col = (b * r.y + r.z * (b * .30 + uJoint * (.0016 + .06 * g.a * g.a))) * uOn;
  float pk = max(col.r, max(col.g, col.b)), st = .62; if (pk > st) { float dd = 1. - st, np = 1. - dd * dd / (pk + dd - st); col *= np / pk; }
  col = mix(col * 12.92, 1.055 * pow(max(col, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, col));
  o = vec4(col + (hash(gl_FragCoord.xy + fract(uT) * 91.) - .5) / 150., 1.);      /* a very fine grain keeps the long gradient from showing steps */
}`;

/* one strip in cross-section, averaged over a sample so every strip is drawn alike: where it looks, how much light comes through, the hair of light */
function rib(pitch, px, N = 1024) {
  const out = new Float32Array(N * 4),
    g = (x) => Math.exp(-x * x),
    ss = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  const at = (f) => {
    const u = f * 2 - 1,
      e = Math.min(f, 1 - f) * pitch;
    return [
      -(u * 0.86 + 0.14 * u * u * u),
      (1.055 - 0.115 * f) * (1 - 0.2 * ss(1 - 2.8 / pitch, 1, f)) * (1 - 0.84 * g(e / 0.66)),
      g((f * pitch - 1.75) / 0.62),
    ];
  };
  for (let i = 0; i < N; i++) {
    const f = (i + 0.5) / N,
      v = [0, 0, 0];
    for (let k = -6; k <= 6; k++) {
      let q = f + ((k / 12) * px) / pitch;
      q -= Math.floor(q);
      const w = at(q);
      for (let j = 0; j < 3; j++) v[j] += w[j] / 13;
    }
    out.set(v, i * 4);
  }
  return out;
}

/* cv: the canvas · theme: 'maroon', 'blue' or 'green' · edges(): the page's margins, so the strips end on them. Throws where there is no WebGL2 */
export function wall(cv, theme, edges) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  const fine = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'),
    C = THEMES[theme] || THEMES.maroon;
  const make = (frag) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    const at = {};
    return { p, u: (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) };
  };
  const field = make(FIELD),
    sheet = make(SHEET);
  gl.bindVertexArray(gl.createVertexArray());
  const tex = (wrap) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, wrap],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const tBack = tex(gl.CLAMP_TO_EDGE),
    tRib = tex(gl.REPEAT),
    fb = gl.createFramebuffer();
  let W = 0,
    H = 0,
    pr = 1,
    cap = 2,
    bw = 0,
    bh = 0,
    pitch = 23,
    phase = 0,
    slow = 0,
    n = 0;
  function layout() {
    W = cv.clientWidth;
    H = cv.clientHeight;
    if (!W || !H) return;
    pr = Math.min(devicePixelRatio || 1, cap);
    cv.width = Math.round(W * pr);
    cv.height = Math.round(H * pr);
    bw = Math.ceil((W + 2 * MG) / 2);
    bh = Math.ceil((H + 2 * MG) / 2);
    gl.bindTexture(gl.TEXTURE_2D, tBack);
    if (fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, bw, bh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tBack, 0);
    const { left, right } = edges(),
      run = right - left;
    phase = left;
    pitch = run / Math.round(run / (W <= 860 ? 14.5 : Math.min(25.5, Math.max(20.4, W * 0.0159))));
    gl.bindTexture(gl.TEXTURE_2D, tRib);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1024, 1, 0, gl.RGBA, gl.FLOAT, rib(pitch, 1.1 / pr));
  }
  layout();
  /* S: { t, dt, on, torch: [x, y, strength] } */
  function draw(S) {
    if (!W || gl.isContextLost()) return;
    if (n < 400 && S.t > 3) {
      n++;
      if (S.dt > 0.024 && S.dt < 0.2) slow++;
      if (n % 60 === 0) {
        if (slow > 24 && cap > 1) {
          cap = Math.max(1, cap - 0.35);
          layout();
        }
        slow = 0;
      }
    } /* a slower screen gets fewer pixels */
    const both = (g) => {
      gl.useProgram(g.p);
      gl.uniform2f(g.u('uRes'), W, H);
      gl.uniform1f(g.u('uDpr'), pr);
      gl.uniform1f(g.u('uT'), S.t % 1000);
      gl.uniform1f(g.u('uOn'), S.on);
      gl.uniform3fv(g.u('uL'), S.torch);
      gl.uniform1f(g.u('uTorch'), W <= 860 ? W * 0.46 : Math.min(W, 1900) * 0.185);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, bw, bh);
    both(field);
    gl.uniform2f(field.u('uBN'), bw, bh);
    gl.uniform3fv(field.u('uRamp'), C.ramp.flat());
    gl.uniform1f(field.u('uTall'), W < H * 0.8 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    both(sheet);
    const u = sheet.u;
    gl.uniform3fv(u('uJoint'), C.joint);
    gl.uniform1f(u('uPitch'), pitch);
    gl.uniform1f(u('uPhase'), phase);
    gl.uniform1f(u('uDeep'), 3.1 * pitch);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tBack);
    gl.uniform1i(u('tBack'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tRib);
    gl.uniform1i(u('tRib'), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    draw,
    layout,
    get cap() {
      return cap;
    },
  };
}
