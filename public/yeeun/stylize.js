/* 실사 사진 → 애니메이션(셀 셰이딩 + 수채 페인터리) 스타일 변환
   WebGL 2패스: ① Kuwahara(붓 터치) + 색 보정(파스텔·셀톤)  ② 외곽선 + 종이결
   한 번 변환한 결과는 캐시해서 다시 쓰입니다. */

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const PASS1 = `precision highp float;
varying vec2 v; uniform sampler2D u; uniform vec2 px; uniform float grade;
const int R = 4;
void main(){
  vec3 m[4]; vec3 s[4];
  for (int k = 0; k < 4; k++) { m[k] = vec3(0.); s[k] = vec3(0.); }
  for (int j = -R; j <= R; j++) for (int i = -R; i <= R; i++) {
    vec3 c = texture2D(u, v + vec2(float(i), float(j)) * px).rgb;
    vec3 c2 = c * c;
    if (i <= 0 && j <= 0) { m[0] += c; s[0] += c2; }
    if (i >= 0 && j <= 0) { m[1] += c; s[1] += c2; }
    if (i <= 0 && j >= 0) { m[2] += c; s[2] += c2; }
    if (i >= 0 && j >= 0) { m[3] += c; s[3] += c2; }
  }
  float n = float((R + 1) * (R + 1));
  float best = 1e9; vec3 col = vec3(0.);
  for (int k = 0; k < 4; k++) {
    vec3 mu = m[k] / n; vec3 var = abs(s[k] / n - mu * mu);
    float sv = var.r + var.g + var.b;
    if (sv < best) { best = sv; col = mu; }
  }
  if (grade < .5) { gl_FragColor = vec4(col, 1.); return; }
  float l = dot(col, vec3(.299, .587, .114));
  /* 셀톤 느낌: 부드러운 S커브 */
  float lt = smoothstep(-.05, 1.05, l);
  col *= mix(1., lt / max(l, .001), .6);
  /* 채도 올리기 */
  float l2 = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(l2), col, 1.28);
  /* 애니 배경 톤: 그림자는 보랏빛 푸른색, 밝은 곳은 크림빛 */
  col = mix(col, col * vec3(.86, .9, 1.12) + vec3(.03, .03, .09), smoothstep(.55, .05, l2) * .8);
  col = mix(col, col * vec3(1.05, 1.0, .92) + vec3(.05, .04, .02), smoothstep(.5, 1., l2) * .7);
  col = (col - .5) * 1.04 + .54;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;

const PASS2 = `precision highp float;
varying vec2 v; uniform sampler2D u; uniform vec2 px; uniform float seed;
float lum(vec2 o){ return dot(texture2D(u, v + o * px * 1.6).rgb, vec3(.299, .587, .114)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
void main(){
  vec3 c = texture2D(u, v).rgb;
  float gx = -lum(vec2(-1., -1.)) - 2. * lum(vec2(-1., 0.)) - lum(vec2(-1., 1.)) + lum(vec2(1., -1.)) + 2. * lum(vec2(1., 0.)) + lum(vec2(1., 1.));
  float gy = -lum(vec2(-1., -1.)) - 2. * lum(vec2(0., -1.)) - lum(vec2(1., -1.)) + lum(vec2(-1., 1.)) + 2. * lum(vec2(0., 1.)) + lum(vec2(1., 1.));
  float e = smoothstep(.28, .7, length(vec2(gx, gy)));
  c = mix(c, c * vec3(.38, .3, .42), e * .7);
  /* 종이결 */
  float g = hash(floor(v / px)) - .5;
  c += g * .025;
  gl_FragColor = vec4(c, 1.);
}`;

const cache = new Map();

function program(gl, fs) {
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

function texture(gl, w, h, src) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}

/* img(로드 완료된 HTMLImageElement) → 변환된 canvas. 실패하면 null */
function render(img, key) {
  const maxW = Math.min(4096, img.naturalWidth >= 3000 ? 4096 : 2200);
  const scale = Math.min(maxW / img.naturalWidth, 1.6);
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const gl = c.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p1 = program(gl, PASS1), p2 = program(gl, PASS2);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const src = texture(gl, 0, 0, img);
  const mid = texture(gl, w, h, null), mid2 = texture(gl, w, h, null);
  const fbA = gl.createFramebuffer(), fbB = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbA);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mid, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbB);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mid2, 0);
  gl.viewport(0, 0, w, h);
  const draw = (prog, tex, extra) => {
    gl.useProgram(prog);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(gl.getUniformLocation(prog, "u"), 0);
    gl.uniform2f(gl.getUniformLocation(prog, "px"), 1 / w, 1 / h);
    extra?.(prog);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbA);
  draw(p1, src, (prog) => gl.uniform1f(gl.getUniformLocation(prog, "grade"), 1));
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbB);
  draw(p1, mid, (prog) => gl.uniform1f(gl.getUniformLocation(prog, "grade"), 0));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  draw(p2, mid2, (prog) => gl.uniform1f(gl.getUniformLocation(prog, "seed"), (key.length % 17) * 1.3));
  /* 2D 캔버스로 옮겨 두면 WebGL 컨텍스트를 바로 놓아줄 수 있음 */
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  out.getContext("2d").drawImage(c, 0, 0);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return out;
}

export function stylize(img, key) {
  if (cache.has(key)) return cache.get(key);
  let out = null;
  try { out = render(img, key); } catch (e) { console.warn("스타일 변환 실패, 원본 사진을 씁니다:", e); }
  cache.set(key, out);
  return out;
}

/* 캐시된 결과를 새 캔버스로 복제 (같은 장소를 다시 열 때) */
export function copyCanvas(src) {
  const c = document.createElement("canvas");
  c.width = src.width; c.height = src.height;
  c.getContext("2d").drawImage(src, 0, 0);
  return c;
}
