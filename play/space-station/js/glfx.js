/* ===== GPU tool shaders: real-looking fire, water and hot air =====
   Particles paint "heat" into a small buffer, one colour channel per effect (R fire, G water, B hot air).
   A WebGL fragment shader turns that buffer into flame tongues, refracting water and shimmering air,
   reading a copy of the scene underneath so water and hot air can bend it. Same idea as heat-map fire
   and displacement filters in PixiJS / three.js TSL demos, written as one small shader. */
const GLFX = (() => {
  const cv = document.getElementById('glfx'); if (!cv) return null;
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const HS = .5, SS = 1, GR = Math.min(1.5, window.devicePixelRatio || 1);
  const heat = document.createElement('canvas'), hx = heat.getContext('2d');
  const scene = document.createElement('canvas'), sx = scene.getContext('2d');
  const blob = (r, g, b) => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.5, `rgba(${r},${g},${b},.5)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c; };
  const B = [blob(255, 0, 0), blob(0, 255, 0), blob(0, 0, 255)];
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D uH,uS;uniform float uT;uniform vec2 uR;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
  void main(){
    vec2 asp=vec2(uR.x/uR.y,1.);
    // ---- fire: heat pushed upward through scrolling noise, broken into tongues, colour-ramped
    vec2 q=v*asp*6.;
    vec2 off=vec2(fb(q+vec2(0.,uT*2.2))-.5,fb(q+vec2(3.1,uT*2.6))-.5)*.05;
    float f=texture2D(uH,v+off+vec2(0.,.012)).r;
    float tongues=fb(v*asp*vec2(9.,5.)+vec2(0.,uT*3.5));
    f=f*(.35+tongues*1.1);
    f=clamp((f-.1)*1.25,0.,1.);
    vec3 fc=mix(vec3(.35,.02,0.),vec3(.95,.25,.02),smoothstep(0.,.35,f));
    fc=mix(fc,vec3(1.,.62,.12),smoothstep(.3,.62,f));
    fc=mix(fc,vec3(1.,.95,.75),smoothstep(.7,1.,f));
    float fa=smoothstep(0.,.25,f);
    // ---- water: refract the scene through a wobbling surface, add highlights and foam
    vec2 px=1./uR;
    float g=texture2D(uH,v).g;
    float gx=texture2D(uH,v+vec2(px.x*3.,0.)).g-texture2D(uH,v-vec2(px.x*3.,0.)).g;
    float gy=texture2D(uH,v+vec2(0.,px.y*3.)).g-texture2D(uH,v-vec2(0.,px.y*3.)).g;
    float wn=fb(v*asp*14.+vec2(uT*1.5,uT*4.));
    vec2 nrm=vec2(gx,gy)*2.+vec2(wn-.5)*.6;
    float wa=smoothstep(.06,.28,g);
    vec3 wc=texture2D(uS,v+nrm*.035*wa).rgb;
    wc=mix(wc,vec3(.42,.76,1.),.42)+vec3(.06,.14,.24)+vec3(.55,.75,.9)*smoothstep(.35,.9,g)*.35;
    float spec=pow(clamp(dot(normalize(vec3(nrm*3.,1.)),normalize(vec3(-.5,-.6,.6))),0.,1.),18.);
    wc+=spec*.9*wa;
    float foam=smoothstep(.55,.85,wn)*smoothstep(.1,.25,g)*(1.-smoothstep(.45,.8,g));
    wc=mix(wc,vec3(.95,.98,1.),foam*.7);
    // ---- hot air: strong animated shimmer of the scene, faint warm glow
    float b=texture2D(uH,v).b;
    vec2 ho=vec2(n(v*asp*34.+vec2(0.,-uT*6.))-.5,n(v*asp*34.+vec2(9.,-uT*7.))-.5)*.022*smoothstep(0.,.5,b);
    ho+=vec2(0.,sin(v.y*120.-uT*14.)*.003)*b;
    float ha=smoothstep(.02,.15,b);
    vec3 hc=texture2D(uS,v+ho).rgb;
    hc=hc+vec3(.22,.06,.01)*smoothstep(.2,1.,b)*.45;
    // ---- composite (premultiplied)
    vec3 col=vec3(0.);float a=0.;
    col=mix(col,hc,ha);a=max(a,ha);
    col=mix(col,wc,wa);a=max(a,wa);
    col=col*(1.-fa*.85)+fc*fa;a=max(a,fa*.95);
    col+=fc*smoothstep(.2,1.,f)*.35;
    gl_FragColor=vec4(col,a);
  }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
  let prog;
  try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw gl.getProgramInfoLog(prog); }
  catch (e) { console.warn('glfx off', e); return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = u => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const tH = tex(), tS = tex();
  gl.uniform1i(gl.getUniformLocation(prog, 'uH'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'uS'), 1);
  const uT = gl.getUniformLocation(prog, 'uT'), uR = gl.getUniformLocation(prog, 'uR');
  let W = 1, H = 1, live = false;
  function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; cv.width = Math.round(W * GR); cv.height = Math.round(H * GR); heat.width = Math.round(W * HS); heat.height = Math.round(H * HS); scene.width = Math.round(W * SS); scene.height = Math.round(H * SS); hx.fillStyle = '#000'; hx.fillRect(0, 0, heat.width, heat.height); }
  function decay() { hx.globalAlpha = 1; hx.globalCompositeOperation = 'multiply'; hx.fillStyle = 'rgb(200,236,222)'; hx.fillRect(0, 0, heat.width, heat.height); hx.globalCompositeOperation = 'lighter'; }
  function dab(ch, x, y, r, a) { hx.globalAlpha = Math.max(0, Math.min(1, a)); hx.drawImage(B[ch], (x - r) * HS, (y - r) * HS, r * 2 * HS, r * 2 * HS); live = true; }
  let sceneFn = clearScene;
  function clearScene(sx, W, H, a) {
    const bg = $('#clearView .spacebg');
    if (bg && bg.naturalWidth) { const s = Math.max(W / bg.naturalWidth, H / bg.naturalHeight), dw = bg.naturalWidth * s, dh = bg.naturalHeight * s; sx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh); sx.fillStyle = 'rgba(0,0,0,.55)'; sx.fillRect(0, 0, W, H); }
    const r = $('#clearBox').getBoundingClientRect(), bx = r.left - a.left, by = r.top - a.top, im = $('#clearRoom');
    if (im.naturalWidth) { const s = Math.min(r.width / im.naturalWidth, r.height / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s; sx.drawImage(im, bx + (r.width - dw) / 2, by + (r.height - dh) / 2, dw, dh); }
    const hc = $('#clearCv'); if (+getComputedStyle(hc).opacity > .05) sx.drawImage(hc, bx, by, r.width, r.height);
  }
  function shopScene(sx, W, H, a) {
    const sc = $('#scene').getBoundingClientRect(), bg = $('#scene .bg'); if (bg.naturalWidth) sx.drawImage(bg, sc.left - a.left, sc.top - a.top, sc.width, sc.height);
    const ci = $('#cust img'), cr = ci.getBoundingClientRect(); if (ci.naturalWidth && +getComputedStyle($('#cust')).opacity > .1) sx.drawImage(ci, cr.left - a.left, cr.top - a.top, cr.width, cr.height);
    const ib = $('#ibox').getBoundingClientRect(), bx = ib.left - a.left, by = ib.top - a.top, it = $('#itemImg');
    if ($('#item').classList.contains('in') && it.naturalWidth) { const s = Math.min(ib.width / it.naturalWidth, ib.height / it.naturalHeight), dw = it.naturalWidth * s, dh = it.naturalHeight * s; sx.drawImage(it, bx + (ib.width - dw) / 2, by + (ib.height - dh) / 2, dw, dh); }
    for (const c of [$('#grime'), $('#foam')]) if (c && c.width > 1) sx.drawImage(c, bx, by, ib.width, ib.height);
  }
  function drawScene() {
    if (!sceneFn) return; const a = app.getBoundingClientRect(); sx.setTransform(SS, 0, 0, SS, 0, 0); sx.globalAlpha = 1; sx.fillStyle = '#050812'; sx.fillRect(0, 0, W, H);
    sceneFn(sx, W, H, a);
  }
  function render(t) {
    if (!live) return;
    drawScene();
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tH); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, heat);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tS); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, scene);
    gl.uniform1f(uT, t); gl.uniform2f(uR, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function reset() { live = false; hx.globalCompositeOperation = 'source-over'; hx.globalAlpha = 1; hx.fillStyle = '#000'; hx.fillRect(0, 0, heat.width, heat.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  size(); window.addEventListener('resize', size);
  const setScene = k => { sceneFn = k === 'shop' ? shopScene : k === 'clear' ? clearScene : null; };
  return { size, decay, dab, render, reset, setScene };
})();
