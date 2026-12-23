/* Giro continuo del vaso y de la máquina en WebGL.
   No hay modelos pesados: la luz y las texturas vienen de renders y aquí solo se calcula el ángulo exacto. */
(() => {
  const VS_QUAD = `#version 300 es
  in vec2 p; out vec2 v;
  void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

  /* Vaso: cono recto visto por la misma cámara del render.
     claro = render con etiqueta blanca, oscuro = con etiqueta negra; la etiqueta gira entre los dos. */
  const FS_CUP = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o;
  uniform sampler2D claro, oscuro, etiqueta; uniform float giro;
  const float PI = 3.14159265, RB = .68, K = .32 / 2.4, H = 2.4, EL = 17. * PI / 180., D = 9.2, T = 18. / 85.;
  vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  void main(){
    vec4 a = texture(claro, v), b = texture(oscuro, v);
    if (a.a < .004) { o = vec4(0.); return; }
    vec3 la = lin(clamp(a.rgb / a.a, 0., 1.)), lb = lin(clamp(b.rgb / max(b.a, .004), 0., 1.));
    vec2 s = (v * 2. - 1.) * T * vec2(.8, 1.);
    vec3 f = vec3(0., cos(EL), -sin(EL)), u = vec3(0., sin(EL), cos(EL));
    vec3 q = vec3(0., 0., 1.27) - f * D, d = f + vec3(1., 0., 0.) * s.x + u * s.y;
    float r0 = RB + K * q.z;
    float A = dot(d.xy, d.xy) - K * K * d.z * d.z, B = dot(q.xy, d.xy) - K * r0 * d.z, C = dot(q.xy, q.xy) - r0 * r0;
    vec3 h = q + d * ((-B - sqrt(max(B * B - A * C, 0.))) / A);
    float ang = (atan(h.x, -h.y) - giro) / (2. * PI) + .5;
    vec2 uv = vec2(ang, clamp(h.z / H, 0., 1.));
    vec2 gx = dFdx(uv), gy = dFdy(uv);
    gx.x -= floor(gx.x + .5); gy.x -= floor(gy.x + .5);
    vec3 e = lin(textureGrad(etiqueta, uv, gx, gy).rgb);
    o = vec4(srgb(clamp(lb + e * max(la - lb, 0.), 0., 1.)) * a.a, a.a);
  }`;

  /* Máquina: caja simple con las fotos proyectadas desde los dos ángulos vecinos */
  const VS_BOX = `#version 300 es
  in vec4 p; uniform float ang, ka, kb, sa, sb; out vec3 ua, ub; flat out float lado;
  const float D = 7.2, T = ${(2.312 * 1400 / 1027 / 2 / (7.2 - .49 - .05)).toFixed(6)}, ASP = 726. / 1400., CZ = ${(2.312 / 2 + 3.5 / 1027 * 2.312).toFixed(6)};
  vec4 cam(vec3 q, float t){
    float c = cos(t), s = sin(t);
    vec3 w = vec3(c * q.x + s * q.y, -s * q.x + c * q.y, q.z);
    float z = w.y + D;
    return vec4(w.x / (T * ASP), (w.z - CZ) / T, z - 5., z);
  }
  void main(){
    lado = p.w;
    vec4 a = cam(p.xyz, p.w > .5 ? sa : ka), b = cam(p.xyz, p.w > .5 ? sb : kb);
    ua = vec3(a.xy * .5 + a.w * .5, a.w); ub = vec3(b.xy * .5 + b.w * .5, b.w);
    vec4 c = cam(p.xyz, ang);
    gl_Position = vec4(c.xy, (c.w - 7.2) * .4 * c.w, c.w);
  }`;
  const FS_BOX = `#version 300 es
  precision highp float;
  in vec3 ua, ub; flat in float lado; out vec4 o;
  uniform sampler2D ta, tb, la, lb; uniform float m, ml;
  void main(){
    vec2 a = ua.xy / ua.z, b = ub.xy / ub.z;
    o = lado > .5 ? mix(texture(la, a), texture(lb, b), ml) : mix(texture(ta, a), texture(tb, b), m);
  }`;

  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  const start = canvas => {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    return gl;
  };
  const program = (gl, vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('WebGL');
    gl.useProgram(p);
    return p;
  };
  const texture = (gl, img, wrap) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  const buffer = (gl, p, data, size) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0);
  };
  // Dibuja solo cuando cambia el ángulo o el tamaño
  const view = (canvas, gl, paint) => {
    let value = 0, lost = false;
    const draw = () => { if (!lost) { gl.viewport(0, 0, canvas.width, canvas.height); paint(value); } };
    const fit = () => {
      const k = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.offsetWidth * k), h = Math.round(canvas.offsetHeight * k);
      if (!w || (canvas.width === w && canvas.height === h)) return;
      canvas.width = w;
      canvas.height = h;
      draw();
    };
    canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.parentElement.classList.remove('is-gl'); });
    new ResizeObserver(fit).observe(canvas);
    fit();
    draw();
    canvas.parentElement.classList.add('is-gl');
    return v => { if (v !== value) { value = v; draw(); } };
  };

  const once = {};
  const images = (key, list) => once[key] || (once[key] = Promise.all(list.map(image)));

  /* turn: 0 = de frente, 1 = una vuelta completa */
  const vaso = async canvas => {
    const gl = start(canvas);
    if (!gl) return null;
    const base = 'assets/img/vaso/';
    const im = await images('vaso', [`${base}luz-clara.webp`, `${base}luz-oscura.webp`, `${base}etiqueta.webp`]);
    const p = program(gl, VS_QUAD, FS_CUP);
    buffer(gl, p, [-1, -1, 1, -1, -1, 1, 1, 1], 2);
    ['claro', 'oscuro', 'etiqueta'].forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      texture(gl, im[i], i === 2 ? gl.REPEAT : 0);
      gl.uniform1i(gl.getUniformLocation(p, n), i);
    });
    const giro = gl.getUniformLocation(p, 'giro');
    return view(canvas, gl, t => {
      gl.uniform1f(giro, -4 * Math.PI / 180 + t * 2 * Math.PI);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  };

  const KEYS = [0, 4, 8, 12, 16, 20, 23];
  const boxMesh = () => {
    const W = 1, H = 2.312, D = .98, R = .07, T = .05, yf = -D / 2 - T, yb = -D / 2, out = [], ring = [];
    [[W / 2 - R, H - R, 0], [-W / 2 + R, H - R, 90], [-W / 2 + R, R, 180], [W / 2 - R, R, 270]].forEach(([x, z, a]) => {
      for (let k = 0; k <= 12; k++) { const t = (a + 7.5 * k) * Math.PI / 180; ring.push([x + R * Math.cos(t), z + R * Math.sin(t)]); }
    });
    const tri = (a, b, c, s) => [a, b, c].forEach(q => out.push(...q, s));
    const quad = (a, b, c, d, s) => { tri(a, b, c, s); tri(a, c, d, s); };
    ring.forEach(([x, z], i) => {
      const [x2, z2] = ring[(i + 1) % ring.length];
      tri([0, yf, H / 2], [x, yf, z], [x2, yf, z2], 0);
      quad([x, yf, z], [x2, yf, z2], [x2, yb, z2], [x, yb, z], x > W / 2 - .02 && x2 > W / 2 - .02 ? 1 : 0);
    });
    const w = W / 2 - .012;
    quad([w, yb, .03], [w, -yb, .03], [w, -yb, H - .035], [w, yb, H - .035], 1);
    [[-.37, -.42], [.37, -.42], [-.37, .4], [.37, .4]].forEach(([x, y]) => {
      for (let k = 0; k < 24; k++) {
        const a = k / 12 * Math.PI, b = (k + 1) / 12 * Math.PI, r = .046;
        const A = [x + r * Math.cos(a), y + r * Math.sin(a)], B = [x + r * Math.cos(b), y + r * Math.sin(b)];
        quad([...A, -.063], [...B, -.063], [...B, .03], [...A, .03], 0);
      }
    });
    return out;
  };
  /* t: 0 = de frente, 1 = tres cuartos */
  const maquina = async canvas => {
    const gl = start(canvas);
    if (!gl) return null;
    const im = await images('maquina', KEYS.map(k => `assets/img/giro/m${String(k).padStart(2, '0')}.webp`));
    const p = program(gl, VS_BOX, FS_BOX);
    const mesh = boxMesh();
    buffer(gl, p, mesh, 4);
    const tex = im.map(i => texture(gl, i));
    const U = n => gl.getUniformLocation(p, n);
    const u = Object.fromEntries(['ang', 'ka', 'kb', 'sa', 'sb', 'm', 'ml'].map(n => [n, U(n)]));
    ['ta', 'tb', 'la', 'lb'].forEach((n, i) => gl.uniform1i(U(n), i));
    gl.enable(gl.DEPTH_TEST);
    const rad = k => KEYS[k] / 23 * 36 * Math.PI / 180;
    const bind = (unit, k) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[k]); };
    return view(canvas, gl, t => {
      const f = Math.max(0, Math.min(1, t)) * 23;
      let k = 0;
      while (k < KEYS.length - 2 && KEYS[k + 1] <= f) k++;
      const m = (f - KEYS[k]) / (KEYS[k + 1] - KEYS[k]);
      // El costado casi no se ve en los primeros ángulos: se toma del primero donde ya es claro
      const la = Math.max(2, k), lb = Math.max(2, k + 1);
      bind(0, k); bind(1, k + 1); bind(2, la); bind(3, lb);
      gl.uniform1f(u.ang, f / 23 * 36 * Math.PI / 180);
      gl.uniform1f(u.ka, rad(k)); gl.uniform1f(u.kb, rad(k + 1));
      gl.uniform1f(u.sa, rad(la)); gl.uniform1f(u.sb, rad(lb));
      gl.uniform1f(u.m, m); gl.uniform1f(u.ml, la === lb ? 0 : m);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 4);
    });
  };

  window.Giro = { vaso: c => vaso(c).catch(() => null), maquina: c => maquina(c).catch(() => null) };
})();
