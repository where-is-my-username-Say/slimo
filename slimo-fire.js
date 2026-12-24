'use strict';
// Every fire in the world: torches, camp fires, braziers, cold fires. A flame is one flat piece that turns to you; tongues run up
// it, it has three clear bands from pale core to dark rim, and it leans with the wind. One draw call for all.
// Places say where a fire burns with set(name, list): x, z, y over the ground, s size, c rim, c2 core. Loads before slimo-lands.js.
globalThis.SlimoFire = (() => {
  const sets = new Map(); let mesh, dirty = true, MOST = 160; const seen = { x: 1e9, z: 0 }, time = { value: 0 };
  const set = (name, list) => { if (list?.length) sets.set(name, list); else sets.delete(name); dirty = true; };
  function build() {
    const T = THREE, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [n, k] of [['aAt', 4], ['aRim', 4], ['aCore', 3]]) { const a = new T.InstancedBufferAttribute(new Float32Array(MOST * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: time },
      vertexShader: `attribute vec4 aAt,aRim;attribute vec3 aCore;varying vec2 vQ;varying vec3 vRim,vCore;varying float vSeed;
        #include <fog_pars_vertex>
        void main(){vec3 at=aAt.xyz;
        #ifdef HILLS
          at.y+=hillLift(at.xz);
        #endif
          vQ=vec2(position.x,position.y);vRim=aRim.rgb;vCore=aCore;vSeed=aRim.w;vec4 mvPosition=viewMatrix*vec4(at,1.);vec3 up=viewMatrix[1].xyz;
          mvPosition.xyz+=vec3(position.x*.86,0.,0.)*aAt.w+up*(position.y*2.25-.12)*aAt.w;mvPosition.z+=.25*aAt.w;gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec2 vQ;varying vec3 vRim,vCore;varying float vSeed;uniform float uTime;
        #include <common>
        #include <fog_pars_fragment>
        float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
        void main(){float t=uTime+vSeed*7.,y=vQ.y,s=vSeed*31.;
          float a=vn(vec2(vQ.x*1.7+s,y*2.3-t*2.1)),b=vn(vec2(vQ.x*4.2-s,y*4.6-t*3.7)),x=vQ.x+(a-.5)*.95*y+(b-.5)*.30*y+sin(t*2.3+y*3.)*.05*y;
          // A round belly low down, then tongues of different height.
          float belly=.60*pow(max(0.,1.-y),.62)*smoothstep(-.10,.26,y),tongue=.80+.20*sin(x*7.+s+t*.7)*sin(t*1.9+s),heat=(belly*tongue-abs(x))/.60+(b-.5)*.55*y-(1.-tongue)*y*1.4;
          float e=fwidth(heat)+.015;float body=smoothstep(-e,e,heat);if(body<.02)discard;
          vec3 mid=mix(vRim,vCore,.46)*1.06;float low=1.-y*1.15;vec3 c=mix(vRim*(.80+.25*low),mid,smoothstep(.20-e,.20+e,heat+low*.10));c=mix(c,vCore*1.12,smoothstep(.50-e,.50+e,heat+low*.16));
          gl_FragColor=vec4(c,body*.97);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #include <fog_fragment>
        }`, extensions: { derivatives: true } });
    mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 56; mesh.name = 'fires'; groveRoot.add(mesh);
  }
  const C = {}; const rgb = hex => C[hex] ||= new THREE.Color(hex).convertSRGBToLinear();
  function frame(t, still) {
    if (!mesh) { if (!sets.size) return; build(); } time.value = still ? 2 : t; const e = camera.position; if (!dirty && Math.hypot(e.x - seen.x, e.z - seen.z) < 5) return; dirty = false; seen.x = e.x; seen.z = e.z;
    const list = []; for (const l of sets.values()) for (const f of l) { const d = Math.hypot(f.x - e.x, f.z - e.z); if (d < 130) list.push([d, f]); } list.sort((a, b) => b[0] - a[0]); if (list.length > MOST) list.splice(0, list.length - MOST); // Far ones first, so near flames lie over them.
    const { aAt, aRim, aCore } = mesh.geometry.attributes; list.forEach(([, f], i) => { const rim = rgb(f.c ?? 0xff5a14), core = rgb(f.c2 ?? 0xffe98a); aAt.setXYZW(i, f.x, f.y, f.z, f.s); aRim.setXYZW(i, rim.r, rim.g, rim.b, (f.x * .37 + f.z * .71) % 1); aCore.setXYZ(i, core.r, core.g, core.b); }); for (const a of [aAt, aRim, aCore]) a.needsUpdate = true; mesh.geometry.instanceCount = list.length; mesh.visible = list.length > 0;
  }
  return { set, frame, get count() { return mesh?.geometry.instanceCount || 0; } };
})();
