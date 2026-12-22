// What is behind the lock: an endless run of keyholes, drawn by the graphics card.
// It draws only while someone can see it, and lowers its own resolution on slow machines.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision mediump float;
uniform vec2 r,m;uniform float t,o;
float hole(vec2 p){
  float c=length(p-vec2(0.,.24))-.36;
  vec2 q=p+vec2(0.,.34);
  float w=mix(.30,.13,clamp((q.y+.46)/.92,0.,1.));
  return min(c,max(abs(q.x)-w,abs(q.y)-.46));
}
vec3 jewel(float i){
  float k=mod(i,5.);
  if(k<1.)return vec3(.05,.78,.46);
  if(k<2.)return vec3(.10,.33,1.);
  if(k<3.)return vec3(1.,.09,.20);
  if(k<4.)return vec3(1.,.46,.05);
  return vec3(.55,.17,1.);
}
void main(){
  vec2 uv=(2.*gl_FragCoord.xy-r)/r.y;
  vec3 c=vec3(.030,.008,.018);
  for(int i=0;i<15;i++){
    float f=float(i),z=fract(f/15.-t);
    float s=.27/(z+.035);
    float a=(z-.5)*.5*sin(t*1.7+1.);
    vec2 p=uv-m*z*.42; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
    float d=hole(p/s);
    float fade=smoothstep(1.,.62,z)*smoothstep(0.,.07,z);
    vec3 j=jewel(f);
    c+=j*fade*(.013/(abs(d)+.011));
    c+=j*fade*.16*exp(-max(d,0.)*7.)*step(0.,d);
  }
  c*=mix(.20,1.,smoothstep(.35,1.35,length(uv*vec2(.72,1.05))));
  c+=vec3(.9,.25,.2)*.05*o*exp(-abs(uv.y)*3.);
  c=1.-exp(-c*1.25);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.018;
  gl_FragColor=vec4(c,1.);
}`;

export function tunnel(cv, still) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['r', 'm', 't', 'o'].map(n => [n, gl.getUniformLocation(pr, n)]));
  let q = 0.75, raf = 0, last = 0, t = 0.4, open = 0, boost = 0, mx = 0, my = 0, tx = 0, ty = 0, slow = 0, n = 0, dead = false;
  const size = () => { const w = Math.max(2, Math.min(1280, cv.clientWidth * q) | 0), hh = Math.max(2, w * cv.clientHeight / Math.max(1, cv.clientWidth) | 0); if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; gl.viewport(0, 0, w, hh); } };
  function draw(now) {
    raf = 0; if (dead) return; const gapMs = now - last, dt = Math.min(0.05, gapMs / 1000 || 0.016); last = now;
    if (gapMs < 400 && ++n > 6) { slow += gapMs > 34 ? 1 : -0.5; if (slow > 14 && q > 0.3) { q *= 0.65; slow = 0; } slow = Math.max(0, slow); }
    boost *= Math.pow(0.12, dt); t += dt * (0.035 + boost); mx += (tx - mx) * Math.min(1, dt * 5); my += (ty - my) * Math.min(1, dt * 5);
    size(); gl.uniform2f(U.r, cv.width, cv.height); gl.uniform2f(U.m, mx, my); gl.uniform1f(U.t, t); gl.uniform1f(U.o, open); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (open > 0.004 && !still) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf && !dead) { n = 0; raf = requestAnimationFrame(draw); } };
  return {
    open(v) { if (v > open) boost = Math.min(0.9, boost + (v - open) * 1.6); const was = open; open = v; if (v > 0.004 && (!raf || was <= 0.004)) kick(); },
    aim(x, y) { tx = x; ty = y; },
    pause() { cancelAnimationFrame(raf); raf = 0; }, wake() { if (open > 0.004) kick(); },
    destroy() { dead = true; cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
