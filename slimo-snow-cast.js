'use strict';
// The two snow elves of the command room, the general and the man whose face nobody sees, and the room they stand in. A small theatre of its own with its own
// light: it is fetched for the film, drawn instead of the world and thrown away afterwards. Bodies: models/snow-*.bin, made in Blender on MakeHuman's free base (CC0).
globalThis.SlimoSnowCast = (() => {
  const T = globalThis.THREE; if (!T) return {}; const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, k) => a + (b - a) * k, soft = v => { v = cl(v); return v * v * (3 - 2 * v); }, V3 = (x, y, z) => new T.Vector3(x, y, z);
  const V = { on: false, ready: false, failed: false, state: null }; let job = null, set = null;
  const SIT = {"upperarm01.L":[-0.184,-0.1857,-0.1796,0.9484],"lowerarm01.L":[0.0145,-0.232,-0.1663,0.9583],"wrist.L":[0.2739,-0.1402,0.4451,0.841],"upperleg01.L":[-0.5321,0.1465,0.1031,0.8275],"lowerleg01.L":[0.4972,0.0347,-0.0257,0.8666],"foot.L":[0.0553,-0.1121,-0.0542,0.9907],"upperarm01.R":[-0.184,0.1857,0.1796,0.9484],"lowerarm01.R":[0.0145,0.232,0.1663,0.9583],"wrist.R":[0.2739,0.1402,-0.4451,0.841],"upperleg01.R":[-0.5321,-0.1465,-0.1031,0.8275],"lowerleg01.R":[0.4972,-0.0347,0.0257,0.8666],"foot.R":[0.0553,0.1121,0.0542,0.9907],"finger2-1.L":[0.049,-0.0378,-0.0506,0.9968],"finger2-2.L":[0.1037,-0.0799,-0.1072,0.9856],"finger2-3.L":[0.0673,-0.0519,-0.0695,0.994],"finger3-1.L":[0.0642,-0.0495,-0.0664,0.9945],"finger3-2.L":[0.1037,-0.0799,-0.1072,0.9856],"finger3-3.L":[0.0673,-0.0519,-0.0695,0.994],"finger4-1.L":[0.0794,-0.0612,-0.0821,0.9916],"finger4-2.L":[0.1037,-0.0799,-0.1072,0.9856],"finger4-3.L":[0.0673,-0.0519,-0.0695,0.994],"finger5-1.L":[0.0946,-0.0729,-0.0978,0.988],"finger5-2.L":[0.1037,-0.0799,-0.1072,0.9856],"finger5-3.L":[0.0673,-0.0519,-0.0695,0.994],"finger2-1.R":[0.049,0.0378,0.0506,0.9968],"finger2-2.R":[0.1037,0.0799,0.1072,0.9856],"finger2-3.R":[0.0673,0.0519,0.0695,0.994],"finger3-1.R":[0.0642,0.0495,0.0664,0.9945],"finger3-2.R":[0.1037,0.0799,0.1072,0.9856],"finger3-3.R":[0.0673,0.0519,0.0695,0.994],"finger4-1.R":[0.0794,0.0612,0.0821,0.9916],"finger4-2.R":[0.1037,0.0799,0.1072,0.9856],"finger4-3.R":[0.0673,0.0519,0.0695,0.994],"finger5-1.R":[0.0946,0.0729,0.0978,0.988],"finger5-2.R":[0.1037,0.0799,0.1072,0.9856],"finger5-3.R":[0.0673,0.0519,0.0695,0.994],"head":[0.05,0.0,0.0,0.9988]};

  // ------------------------------------------------------------ one shader for everything in here
  const VERT = `
#ifdef USE_SKINNING
uniform sampler2D boneTexture;uniform int boneTextureSize;
mat4 bone(float i){float j=i*4.,x=mod(j,float(boneTextureSize)),y=floor(j/float(boneTextureSize)),d=1./float(boneTextureSize);y=d*(y+.5);return mat4(texture2D(boneTexture,vec2(d*(x+.5),y)),texture2D(boneTexture,vec2(d*(x+1.5),y)),texture2D(boneTexture,vec2(d*(x+2.5),y)),texture2D(boneTexture,vec2(d*(x+3.5),y)));}
#endif
uniform vec3 uLo,uSp;uniform float uMs,uT,uSway;uniform mat4 uShadow;
#ifdef FACE
attribute vec3 m0,m1,m2,m3,m4,m5,m6;uniform float uM[7];
#endif
#ifdef TINT
attribute vec3 tint;varying vec3 vTint;
#endif
varying vec3 vP,vN,vR;varying vec2 vUv;varying float vY;
void main(){vec3 p=position*uSp+uLo,n=normal;vUv=uv;vR=p;
#ifdef FACE
p+=(m0*uM[0]+m1*uM[1]+m2*uM[2]+m3*uM[3]+m4*uM[4]+m5*uM[5]+m6*uM[6])*uMs;
#endif
#ifdef TINT
vTint=tint;
#endif
#ifdef USE_SKINNING
mat4 b=bone(skinIndex.x)*skinWeight.x+bone(skinIndex.y)*skinWeight.y+bone(skinIndex.z)*skinWeight.z+bone(skinIndex.w)*skinWeight.w;p=(b*vec4(p,1.)).xyz;n=mat3(b)*n;
#endif
#ifdef USE_SKINNING
vec4 w=vec4(p,1.);
#else
vec4 w=modelMatrix*vec4(p,1.);
#endif
#ifdef SWAY
float k=smoothstep(1.78,1.35,vR.y);w.xyz+=vec3(sin(uT*1.1+vR.y*7.+vR.x*9.),0.,cos(uT*.9+vR.x*12.))*.0035*k+vec3(uSway,0.,0.)*k*.05;
#endif
vP=w.xyz;
#ifdef USE_SKINNING
vN=n;
#else
vN=mat3(modelMatrix)*n;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FRAG = `
precision highp float;uniform vec3 uC,uEye,uLP[5],uLC[5],uLD[5];uniform float uLW[5],uRough,uMetal,uSheen,uT,uFocus,uDof,uFeed,uShade;uniform sampler2D uMap,uNor,uRou,uShot;uniform mat4 uShadow;
#ifdef SHADOW
uniform sampler2D uDepth;
#endif
varying vec3 vP,vN,vR;varying vec2 vUv;
#ifdef TINT
varying vec3 vTint;
#endif
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=i.xy+i.z*37.;return mix(mix(mix(h1(a),h1(a+vec2(1,0)),f.x),mix(h1(a+vec2(0,1)),h1(a+vec2(1,1)),f.x),f.y),mix(mix(h1(a+37.),h1(a+vec2(38,37)),f.x),mix(h1(a+vec2(37,38)),h1(a+38.),f.x),f.y),f.z);}
float shadow(vec3 p,vec3 n){
#ifdef SHADOW
vec4 q=uShadow*vec4(p+n*.012,1.);vec3 c=q.xyz/q.w*.5+.5;if(q.w<=0.||c.x<0.||c.x>1.||c.y<0.||c.y>1.)return 1.;float s=0.,a=h1(gl_FragCoord.xy)*6.283;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<9;i++){float f=float(i),d=sqrt((f+.5)/9.)*.0042,b=f*2.399;vec2 o=r*vec2(cos(b),sin(b))*d;s+=step(c.z-.00022,texture2D(uDepth,c.xy+o).r);}return s/9.;
#else
return 1.;
#endif
}
vec3 room(vec3 d,float r){float wall=smoothstep(-.35-r,.45+r,d.z)*smoothstep(1.,.2,abs(d.y-.12)/(.45+r))*smoothstep(1.,.25,abs(d.x)/(.95+r)),top=smoothstep(.35,1.,d.y);float lines=mix(step(.5,fract(d.x*4.))*.5+.6,.85,clamp(r*3.,0.,1.));return vec3(.20,.36,.58)*wall*lines*.55+vec3(.05,.07,.10)*top+vec3(.010,.013,.018);}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.02),d=nh*nh*(a2-1.)+1.,k=(r+1.)*(r+1.)/8.;return a2/(3.1416*d*d)*nl/((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.)*.0+a2/(3.1416*d*d)*.25*nl/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 v=normalize(uEye-vP),n=normalize(vN),c=uC;float r=uRough,m=uMetal,ao=1.,far=length(uEye-vP),thin=0.;
#ifdef TINT
c*=vTint*vTint*(vTint*.305+.682)+vTint*.0125;
#endif
#ifdef FLIP
if(!gl_FrontFacing)n=-n;
#endif
#ifdef CLOTH
float weave=(sin(vR.x*2600.+vR.y*2600.)*sin(vR.y*2600.-vR.x*2600.))*smoothstep(1.6,.5,far),fuzz=n3(vR*420.)*.6+n3(vR*900.)*.4,big=n3(vR*9.)*.6+n3(vR*23.)*.4;c*=.80+.30*fuzz+.10*weave;c*=.86+.28*big;n=normalize(n+(vec3(n3(vR*640.),n3(vR*640.+9.),n3(vR*640.+19.))-.5)*.34*smoothstep(3.5,.6,far));
#endif
#ifdef KNIT
{float q=vR.y*1150.+sin(vR.x*1500.)*1.1,rib=sin(vR.x*1500.),w=smoothstep(1.7,.45,far);n=normalize(n+vec3(rib*.09,cos(q)*.07,0.)*w);c*=1.-w*.08*(.5+.5*sin(q))*(.5+.5*rib);}
#endif
#ifdef LEATHER
{float g=n3(vR*330.)*.5+n3(vR*760.)*.5;n=normalize(n+(vec3(n3(vR*520.),n3(vR*520.+7.),n3(vR*520.+13.))-.5)*.30*smoothstep(3.,.4,far));r+=(g-.5)*.22;}
#endif
#ifdef SKIN
c=pow(texture2D(uMap,vUv).rgb,vec3(2.2));r=texture2D(uRou,vUv).r*.92;{vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vUv),s1=dFdy(vUv);if(abs(s0.x)+abs(s1.x)<.4){vec3 q1p=cross(q1,n),q0p=cross(n,q0),t=q1p*s0.x+q0p*s1.x,b=q1p*s0.y+q0p*s1.y;float iv=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-12));vec3 k=texture2D(uNor,vUv).xyz*2.-1.;n=normalize((t*k.x+b*k.y)*iv*.60+n*k.z);}}thin=smoothstep(.082,.112,abs(vR.x))*step(1.68,vR.y);
#endif
#ifdef EYE
c=pow(texture2D(uMap,vUv).rgb,vec3(2.2))*2.3*(.55+.45*smoothstep(.95,.35,length(vUv*2.-1.)))*smoothstep(1.02,.30,(vUv.y*2.-1.)+.10);r=.35;
#endif
#ifdef LOCK
{vec4 k=texture2D(uMap,vUv);if(k.a<.42+(h1(gl_FragCoord.xy)-.5)*.14)discard;c=k.rgb*k.rgb*vec3(.80,.81,.84);}
#endif
#ifdef WOOD
{float g=n3(vec3(vR.x*3.,vR.y*40.,vR.z*46.))*.6+n3(vec3(vR.x*9.,vR.y*120.,vR.z*150.))*.4;c*=.55+.9*g;r+=(g-.5)*.12;}
#endif
#ifdef CONCRETE
{float g=n3(vR*7.)*.6+n3(vR*38.)*.4;c*=.7+.6*g;r+=(g-.5)*.4;}
#endif
vec3 o=vec3(0.),f0=mix(vec3(.04),c,m),e=vec3(0.);float nv=max(dot(n,v),0.);
#ifdef SCREEN
vec2 u=vec2(1.-vUv.x,vUv.y);u.x+=(h1(vec2(floor(vUv.y*90.),floor(uT*9.)))-.5)*.006*step(.93,h1(vec2(floor(uT*9.),3.)));float l=pow(max(0.,dot(texture2D(uShot,u).rgb,vec3(.3,.55,.15))),.62)*1.25+.03;l*=.90+.10*sin(vUv.y*620.);l+=(h1(vUv*vec2(640.,384.)+floor(uT*24.))-.5)*.05;vec2 w=abs(vUv-.5)*2.;l*=smoothstep(1.06,.55,max(w.x,w.y*.96))*.55+.45;e=vec3(.50,.78,1.08)*l*l*1.5*(.2+.8*uFeed);
#else
#ifdef GLOW
e=c*uFeed;
#else
for(int i=0;i<5;i++){vec3 q=uLP[i]-vP;float d=length(q);vec3 l=q/d;float at=1./(1.+d*d),cone=smoothstep(uLW[i],mix(uLW[i],1.,.45),dot(-l,uLD[i])),sh=i==0?shadow(vP,normalize(vN)):1.;vec3 k=uLC[i]*at*cone;float nl=dot(n,l);
#ifdef SKIN
vec3 wr=vec3(.42,.16,.09),df=clamp((vec3(nl)+wr)/((1.+wr)*(1.+wr)),0.,1.);vec3 ss=mix(vec3(1.,.55,.42),vec3(1.),smoothstep(0.,1.,sh));o+=k*c*df*mix(vec3(sh),ss,.18)*(i==0?max(sh,.0):1.);float tr=pow(clamp(dot(v,-normalize(l+n*.35)),0.,1.),3.)*thin;o+=k*vec3(.80,.22,.14)*tr*1.6;vec3 h=normalize(v+l);float fr=.028+.972*pow(1.-max(dot(v,h),0.),5.);o+=k*sh*(ggx(n,v,l,r)*.75+ggx(n,v,l,r*.62)*.35)*fr*12.*.27;
#else
#ifdef HAIR
vec3 t=normalize(cross(n,cross(vec3(0.,1.,0.)+vec3(.0001,0.,.0002),n)));vec3 hv=normalize(l+v);float jit=(h1(floor(vUv*vec2(420.,3.)))-.5)*.26,th=dot(normalize(t+n*jit),hv),th2=dot(normalize(t+n*(jit-.22)),hv),s1=pow(max(1.-th*th,0.),70.),s2=pow(max(1.-th2*th2,0.),16.);float w0=clamp((nl+.55)/1.55,0.,1.);o+=k*mix(.32,1.,sh)*(c*w0*.80+(vec3(.34)*s1+c*s2*.30)*clamp(nl+.45,0.,1.));o+=k*c*pow(clamp(dot(-v,l),0.,1.),4.)*.55;
#else
float df=clamp(nl,0.,1.);
#ifdef FUR
df=clamp((nl+.45)/1.45,0.,1.);sh=mix(.30,1.,sh);
#endif
vec3 h=normalize(v+l),fr=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.);o+=k*sh*(c*(1.-m)*df+ggx(n,v,l,max(r,.12))*fr*3.1416);
#if defined(CLOTH)||defined(FUR)
o+=k*sh*c*pow(1.-nv,3.)*uSheen*clamp(nl+.35,0.,1.);
#endif
#endif
#endif
}
{vec3 a=mix(vec3(.010,.014,.021),vec3(.022,.031,.046),n.y*.5+.5)+vec3(.016,.030,.048)*max(n.z,0.);o+=c*a*(1.-m)*ao*1.6;
#ifndef HAIR
vec3 fr=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);
#ifdef CLOTH
fr*=.12;
#endif
#ifdef FUR
fr*=.0;
#endif
o+=room(reflect(-v,n),r)*fr*(1.-r*.7);
#else
o+=c*room(n,1.)*.20;
#endif
}
#endif
#endif
#ifdef CORNEA
{vec3 q=reflect(-v,n);float fr=.03+.97*pow(1.-nv,5.);o=vec3(0.);for(int i=0;i<5;i++){vec3 l=normalize(uLP[i]-vP);float d=length(uLP[i]-vP);o+=uLC[i]/(1.+d*d)*(smoothstep(.9965,.9985,dot(q,l))*1.6)*(i<2?1.:.35);}vec2 w=vec2(q.x*1.6,q.y*2.6-.15);o+=vec3(.35,.60,.95)*step(max(abs(w.x),abs(w.y)),.62)*step(0.,q.z)*.10;o+=room(q,.05)*fr*2.;gl_FragColor=vec4(pow(aces(o*1.0),vec3(.4545)),0.);return;}
#endif
o=(o+e)*uShade;o=mix(o,vec3(.016,.024,.036),1.-exp(-max(far-.8,0.)*.030));float coc=clamp((1./uFocus-1./far)*uDof,-1.,1.);gl_FragColor=vec4(pow(aces(o),vec3(.4545))+(h1(gl_FragCoord.xy+uT)-.5)/200.,coc*.5+.5);}`;
  const POST = `precision highp float;uniform sampler2D t;uniform vec2 px;uniform float uT,uMax,uFade,uGrain;varying vec2 u;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec4 a=texture2D(t,u);float c0=abs(a.a*2.-1.);vec3 s=a.rgb*a.rgb;float w=1.;float r=h(gl_FragCoord.xy)*6.283;for(int i=0;i<TAPS;i++){float f=float(i)+.5,d=sqrt(f/float(TAPS)),b=f*2.39996+r;vec2 o=vec2(cos(b),sin(b))*d*uMax;vec4 q=texture2D(t,u+o*px);float cq=q.a*2.-1.,m=(cq>a.a*2.-1.+.04)?min(abs(cq),c0+.02):abs(cq);float k=smoothstep(d-.22,d+.05,m);s+=q.rgb*q.rgb*k*(1.+dot(q.rgb,vec3(1.))*.9);w+=k*(1.+dot(q.rgb,vec3(1.))*.9);}vec3 c=sqrt(s/w);vec2 v=u-.5;c*=1.-dot(v,v)*.85;c+=(h(gl_FragCoord.xy+floor(uT*24.)*7.)-.5)*uGrain;gl_FragColor=vec4(c*uFade,1.);}`;
  const L = { uEye: { value: V3(0, 0, 0) }, uLP: { value: Array.from({ length: 5 }, () => V3(0, 3, 0)) }, uLC: { value: Array.from({ length: 5 }, () => V3(0, 0, 0)) }, uLD: { value: Array.from({ length: 5 }, () => V3(0, -1, 0)) }, uLW: { value: [-2, -2, -2, -2, -2] }, uT: { value: 0 }, uFocus: { value: 2 }, uDof: { value: 0 }, uShadow: { value: new T.Matrix4() }, uDepth: { value: null }, uShot: { value: null }, uFeed: { value: 1 }, uSway: { value: 0 } };
  const LOOK = { cloth: ['CLOTH FLIP', .062, .072, .042, .86, 0, .9], cloth2: ['CLOTH FLIP', .020, .026, .042, .86, 0, .8], black: ['CLOTH FLIP', .0050, .0054, .0066, .84, 0, .5], stitch: ['', .045, .052, .030, .8, 0], thread: ['', .022, .022, .025, .8, 0], red: ['CLOTH FLIP', .30, .016, .020, .78, 0, .7], white: ['FLIP', .62, .60, .56, .7, 0], gold: ['FLIP', .83, .56, .20, .27, 1], goldcloth: ['FLIP', .62, .42, .14, .45, .85], silver: ['FLIP', .78, .78, .76, .25, 1], horn: ['FLIP', .030, .030, .034, .28, .5], leather: ['LEATHER FLIP', .010, .009, .008, .27, 0], sole: ['', .012, .011, .010, .6, 0], glove: ['LEATHER FLIP', .0105, .0098, .0092, .40, 0], ribbon: ['TINT CLOTH FLIP', 1, 1, 1, .8, 0, .4], enamel: ['TINT', 1, 1, 1, .12, 0], fur: ['TINT FUR', 1, 1, 1, .7, 0, .9], furbase: ['TINT FUR', 1, 1, 1, .95, 0, .4], skinplain: ['', .0025, .0025, .003, .95, 0], mask: ['KNIT CLOTH FLIP FACE', .50, .535, .585, .92, 0, .5], teeth: ['', .46, .41, .34, .22, 0], tongue: ['', .26, .070, .065, .35, 0], throat: ['', .010, .002, .002, .9, 0], face: ['SKIN FACE', 1, 1, 1, .5, 0], hair_face: ['TINT HAIR FACE', .20, .205, .22, .4, 0], hair_fly: ['TINT HAIR SWAY', .95, .98, 1, .4, 0], lock: ['LOCK HAIR SWAY', 1, 1, 1, .4, 0], 'eye.L': ['EYE', 1, 1, 1, .3, 0], 'eye.R': ['EYE', 1, 1, 1, .3, 0], 'cornea.L': ['CORNEA', 1, 1, 1, .05, 0], 'cornea.R': ['CORNEA', 1, 1, 1, .05, 0] };
  function paintOf(name, look, extra = {}) { const [flags, r, g, b, rough, metal, sheen = 0] = look, defines = {}; for (const f of flags.split(' ')) if (f) defines[f] = 1; if (V.shadowOk) defines.SHADOW = 1; const m = new T.ShaderMaterial({ defines, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...L, uC: { value: V3(r, g, b) }, uRough: { value: rough }, uMetal: { value: metal }, uSheen: { value: sheen }, uShade: { value: /^skinplain$/.test(name) ? .12 : 1 }, uLo: { value: V3(0, 0, 0) }, uSp: { value: V3(1, 1, 1) }, uMs: { value: 1 }, uM: { value: [0, 0, 0, 0, 0, 0, 0] }, uMap: { value: null }, uNor: { value: null }, uRou: { value: null }, ...extra }, side: /FLIP|HAIR|FUR/.test(flags) ? T.DoubleSide : T.FrontSide, extensions: { derivatives: true } }); if (defines.CORNEA) { m.transparent = true; m.depthWrite = false; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; } m.userData.level = true; m.toneMapped = false; return m; }

  // ------------------------------------------------------------ one man
  class Man {
    constructor(buf, tex, lite) {
      const n = new DataView(buf).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at = 8 + n; this.root = new T.Group(); this.bones = H.bones.map(b => { const o = new T.Bone(); o.name = b.n; return o; }); this.rest = H.bones; this.by = {}; H.bones.forEach((b, i) => { const p = H.bones[b.p], o = this.bones[i]; o.position.set(b.h[0] - (p ? p.h[0] : 0), b.h[1] - (p ? p.h[1] : 0), b.h[2] - (p ? p.h[2] : 0)); (p ? this.bones[b.p] : this.root).add(o); this.by[b.n] = { o, i, dir: V3(b.t[0] - b.h[0], b.t[1] - b.h[1], b.t[2] - b.h[2]).normalize(), home: o.position.clone() }; }); this.root.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones, H.bones.map(b => new T.Matrix4().makeTranslation(-b.h[0], -b.h[1], -b.h[2]))); this.face = { value: [0, 0, 0, 0, 0, 0, 0] }; this.meshes = []; this.tris = 0;
      for (const g of H.g) { const look = LOOK[g.n]; if (!look) continue; const q = new T.BufferGeometry(), A = (Ty, o, size, norm) => new T.BufferAttribute(new Ty(buf, at + o, g.v * size), size, norm); q.setAttribute('position', A(Uint16Array, g.P, 3, true)); q.setAttribute('normal', A(Int8Array, g.N, 3, true)); q.setAttribute('skinIndex', A(Uint8Array, g.B, 4, false)); q.setAttribute('skinWeight', A(Uint8Array, g.W, 4, true)); q.setAttribute('uv', g.U !== undefined ? A(Float32Array, g.U, 2, false) : new T.BufferAttribute(new Float32Array(g.v * 2), 2)); if (g.C !== undefined) q.setAttribute('tint', A(Uint8Array, g.C, 3, true)); if (g.M) g.M.forEach((o, i) => q.setAttribute('m' + i, A(Int16Array, o, 3, true))); q.setIndex(new T.BufferAttribute(new (g.w === 4 ? Uint32Array : Uint16Array)(buf, at + g.I, g.i), 1)); if (lite) { if (g.n === 'fur') q.setDrawRange(0, Math.floor(g.i * .5 / 12) * 12); if (g.n === 'hair_fly') q.setDrawRange(0, Math.floor(g.i * .5 / 72) * 72); }
        const m = paintOf(g.n, look, { uM: this.face }); m.skinning = true; m.uniforms.uLo.value.fromArray(g.lo); m.uniforms.uSp.value.fromArray(g.sp); m.uniforms.uMs.value = g.ms || 1; if (g.n === 'face') { m.uniforms.uMap.value = tex.skin; m.uniforms.uNor.value = tex.nor; m.uniforms.uRou.value = tex.rou; } if (g.n.startsWith('eye')) m.uniforms.uMap.value = tex.eye; if (g.n === 'lock') m.uniforms.uMap.value = tex.lock; const o = new T.SkinnedMesh(q, m); o.name = g.n; o.frustumCulled = false; o.bind(this.skel, new T.Matrix4()); o.bindMode = 'detached'; o.matrixAutoUpdate = false; if (g.n.startsWith('cornea')) o.renderOrder = 5; this.root.add(o); this.meshes.push(o); this.tris += Math.min(g.i, q.drawRange.count) / 3; } this.gaze = [0, 0]; this.last = {}; }
    still() { for (const k in this.by) { this.by[k].o.quaternion.identity(); this.by[k].o.position.copy(this.by[k].home); } return this; }
    turn(n, x, y, z) { this.by[n].o.quaternion.multiply(Man.q.setFromEuler(Man.e.set(x, y, z, 'YXZ'))); return this; }
    far(n, out) { const chain = []; for (let o = this.by[n].o.parent; o && o !== this.root; o = o.parent) chain.unshift(o); out.identity(); for (const o of chain) out.multiply(o.quaternion); return out; }
    // Points a bone at a direction, counted from the man himself. roll turns it around its own length. k: how much of it.
    aim(n, x, y, z, roll = 0, k = 1) { const b = this.by[n], p = this.far(n, Man.p).invert(), d = Man.v.set(x, y, z).normalize().applyQuaternion(p), q = Man.q.setFromUnitVectors(b.dir, d); if (roll) q.multiply(Man.r.setFromAxisAngle(b.dir, roll)); if (k >= 1) b.o.quaternion.copy(q); else b.o.quaternion.slerp(q, k); return this; }
    free() { for (const m of this.meshes) { m.geometry.dispose(); m.material.dispose(); } this.skel.dispose?.(); this.skel.boneTexture?.dispose(); }
  } Man.q = new T.Quaternion(); Man.p = new T.Quaternion(); Man.r = new T.Quaternion(); Man.e = new T.Euler(); Man.v = V3(0, 0, 0);

  // ------------------------------------------------------------ the room. The wall of pictures is at z 4.3, the desk in front of it, he sits behind the desk and looks at the wall.
  const DESK = .78; function buildRoom() {
    const g = new T.Group(), list = [], put = (q, look, x = 0, y = 0, z = 0) => { const m = new T.Mesh(q, paintOf('', look)); m.position.set(x, y, z); m.frustumCulled = false; g.add(m); list.push(m); return m; }, box = (x, y, z, w, h, d, look) => put(new T.BoxGeometry(w, h, d).translate(x, y, z), look), many = (all, look) => { const pos = [], nor = [], idx = []; for (const [x, y, z, w, h, d] of all) { const b = new T.BoxGeometry(w, h, d).translate(x, y, z), k = pos.length / 3; pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); for (const i of b.index.array) idx.push(i + k); b.dispose(); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); q.setIndex(idx); return put(q, look); };
    const wall = ['CONCRETE', .040, .050, .062, .8, 0], steel = ['LEATHER', .055, .062, .070, .45, .7], dark = ['', .012, .014, .017, .5, .2], wood = ['WOOD', .060, .024, .011, .36, 0], brass = ['', .72, .48, .18, .26, 1];
    box(0, -.05, 0, 10.4, .1, 10, ['CONCRETE', .030, .034, .040, .32, 0]); box(0, 3.55, 0, 10.4, .1, 10, wall); box(-5.2, 1.75, 0, .1, 3.6, 10, wall); box(5.2, 1.75, 0, .1, 3.6, 10, wall); box(0, 1.75, -4.9, 10.4, 3.6, .1, wall); box(0, 1.75, 4.6, 10.4, 3.6, .1, wall);
    { const ribs = []; for (let i = -4; i <= 4; i++) { ribs.push([i * 1.25, 1.75, -4.78, .10, 3.6, .16]); for (const e of [-1, 1]) ribs.push([e * 5.08, 1.75, i * 1.1, .16, 3.6, .10]); } for (const z of [-3, -1, 1, 3]) ribs.push([0, 3.42, z, 10.4, .18, .16]); many(ribs, steel); const pipes = []; for (const x of [-4.4, -4.15, 4.3]) pipes.push([x, 3.22, 0, .09, .09, 9.6]); many(pipes, steel); }
    // The wall of pictures: one big one, many small ones around it.
    const feed = put(new T.PlaneGeometry(3.3, 1.94), ['SCREEN', 1, 1, 1, .3, 0], 0, 1.98, 4.42); feed.rotation.y = PI; const frames = [[0, 1.98, 4.50, 3.5, 2.14, .1]], glow = [[], [], []]; for (const e of [-1, 1]) for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const x = e * (2.42 + i * 1.12), y = 1.22 + k * .74; frames.push([x, y, 4.50, 1.06, .68, .1]); const kind = (i + k * 2 + (e > 0 ? 1 : 0)) % 3; for (let j = 0; j < 14; j++) { const a = Math.abs(S(i * 13.1 + k * 7.7 + j * 3.3 + e)); if (kind === 0) glow[0].push([x - .44 + j * .068, y - .26 + a * .20, 4.445, .040, .05 + a * .40, .004]); else if (kind === 1) glow[1].push([x - .16 * a + .02, y - .26 + j * .040, 4.445, .36 + a * .42, .012, .004]); else glow[j % 4 ? 0 : 2].push([x - .40 + (j % 5) * .20, y - .20 + Math.floor(j / 5) * .20, 4.445, .13 * (.4 + a), .13 * (.4 + a), .004]); } } many(frames, dark); many(glow[0], ['GLOW', .10, .30, .55, .5, 0]); many(glow[1], ['GLOW', .10, .42, .40, .5, 0]); many(glow[2], ['GLOW', .85, .34, .12, .5, 0]);
    { const con = [], keys = []; for (let i = -3; i <= 3; i++) con.push([i * 1.22, .44, 4.05, 1.16, .88, .62]); many(con, steel); for (let i = 0; i < 70; i++) { const a = Math.abs(S(i * 12.7)); if (a > .55) keys.push([-4 + (i % 35) * .235, .892, 3.86 + (i > 34 ? .12 : 0), .05, .012, .035]); } many(keys, ['GLOW', .85, .42, .12, .5, 0]); }
    // His desk, with rounded edges, and what lies on it.
    const slab = (w, h, d, r) => { const s = new T.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, PI / 2); s.absarc(-a, b, r, PI / 2, PI); s.absarc(-a, -b, r, PI, PI * 1.5); s.absarc(a, -b, r, PI * 1.5, TAU); return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 3, curveSegments: 8 }).rotateX(PI / 2); }; put(slab(2.5, .045, 1.06, .05), wood, 0, DESK - .006, .78); put(slab(1.15, .004, .62, .02), ['LEATHER', .012, .020, .016, .5, 0], 0, DESK + .008, .72); many([[-.98, .36, .78, .46, .72, .92], [.98, .36, .78, .46, .72, .92], [0, .42, 1.18, 1.6, .62, .03]], wood); { const h = []; for (const e of [-1, 1]) for (let k = 0; k < 3; k++) h.push([e * .98, .16 + k * .22, .305, .14, .014, .02]); many(h, brass); }
    { const lx = -.78, lz = .92, P = (a, n = 40) => new T.LatheGeometry(a.map(([x, y]) => new T.Vector2(x, y)), n); put(P([[0, .024], [.05, .022], [.078, .012], [.082, 0]]), brass, lx, DESK + .002, lz); const c = new T.CatmullRomCurve3([V3(lx, DESK + .02, lz), V3(lx - .02, DESK + .18, lz), V3(lx + .02, DESK + .35, lz - .01), V3(lx + .15, DESK + .41, lz - .05)]); put(new T.TubeGeometry(c, 30, .0065, 10), brass); const cap = put(P([[.012, .085], [.028, .080], [.060, .038], [.086, -.006], [.084, -.007], [.057, .034], [.026, .072]], 48), ['FLIP', .72, .48, .18, .26, 1], lx + .19, DESK + .345, lz - .065); cap.rotation.z = .28; const bulb = put(new T.SphereGeometry(.024, 16, 12), ['GLOW', 5, 3.1, 1.3, .5, 0], lx + .185, DESK + .358, lz - .064); void bulb; V.lamp = V3(lx + .19, DESK + .33, lz - .065); }
    { const pages = []; for (let i = 0; i < 5; i++) pages.push([.62 + S(i * 3) * .006, DESK + .012 + i * .0022, .86 + C(i * 5) * .006, .215, .0018, .30]); many(pages, ['', .42, .40, .35, .85, 0]); box(.62, DESK + .0245, .86, .225, .003, .31, ['LEATHER', .16, .020, .018, .5, 0]); const pen1 = put(new T.CylinderGeometry(.0055, .0045, .145, 14).rotateZ(PI / 2).rotateY(.5), ['', .02, .02, .022, .18, 0], .40, DESK + .015, .98); void pen1; const tele = [[.93, DESK + .04, 1.0, .20, .075, .17]]; many(tele, ['LEATHER', .010, .010, .011, .25, 0]); put(new T.CylinderGeometry(.019, .019, .24, 14).rotateZ(PI / 2), ['LEATHER', .010, .010, .011, .22, 0], .93, DESK + .10, 1.0); }
    // The chair: high, black, stitched.
    { const back = new T.BoxGeometry(.70, .66, .13, 14, 14, 3), p = back.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ex = Math.abs(x) / .35, ey = Math.abs(y) / .33, puff = (1 - ex ** 6) * (1 - ey ** 6); p.setXYZ(i, x * (1 - .07 * Math.max(0, ey - .7) / .3), y * (1 - .05 * Math.max(0, ex - .7) / .3), z * (.62 + .5 * puff) + .05 * x * x * 4 - .012 * Math.exp(-((((y + .33) / .165) % 1 - .5) ** 2) * 90)); } back.computeVertexNormals(); const seat = ['LEATHER', .007, .0066, .0068, .52, 0]; put(back, seat, 0, .89, -.31).rotation.x = -.06; box(0, .44, -.02, .70, .13, .62, seat); for (const e of [-1, 1]) { box(e * .41, .70, -.02, .085, .055, .42, seat); box(e * .41, .56, .04, .03, .26, .04, steel); } box(0, .24, -.02, .08, .30, .08, steel); }
    return { g, list, feed };
  }

  // ------------------------------------------------------------ fetching, and letting go
  // A picture that does not come is one plain colour: the scene goes on.
  const plain = c => { const t = new T.DataTexture(new Uint8Array([c >> 16, c >> 8 & 255, c & 255, 255]), 1, 1, T.RGBAFormat); t.needsUpdate = true; return t; }, pic = (u, col) => new Promise(ok => new T.TextureLoader().load(u, t => { t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.minFilter = T.LinearMipmapLinearFilter; ok(t); }, undefined, () => ok(plain(col))));
  async function body(u) { const r = await fetch(u); if (!r.ok) throw Error(u); const b = new Uint8Array(await r.arrayBuffer()); if (b[0] !== 0x1f) return b.buffer; return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
  function load() { if (job) return job; V.failed = false; const lite = settings.quality < 2 || matchMedia('(pointer:coarse)').matches; V.shadowOk = renderer.capabilities.isWebGL2; return job = (async () => { const [mv, g, c, skin, nor, rou, eye, lock] = await Promise.all([body('models/snow-moves.bin'), body('models/snow-general.bin'), body('models/snow-commander.bin'), pic('snow-skin.webp', 0xb99a88), pic('snow-skin-n.webp', 0x8080ff), pic('snow-skin-r.webp', 0x888888), pic('snow-eye.webp', 0x8fb4c8), pic('snow-lock.webp', 0xffffff)]); if (!job) { for (const t of [skin, nor, rou, eye, lock]) t.dispose(); return; } for (const t of [skin, nor, rou]) t.wrapS = T.RepeatWrapping; const sc = new T.Scene(); sc.autoUpdate = true; const room = buildRoom(), tex = { skin, nor, rou, eye, lock }, gen = new Man(g, tex, lite), com = new Man(c, {}, lite); sc.add(room.g, gen.root, com.root); set = { moves: new Moves(mv), sc, room, tex, gen, com, lite, cam: new T.PerspectiveCamera(35, 1, .05, 30), eyeL: new T.PerspectiveCamera(50, 1, .15, 9), w: 0, h: 0 }; V.ready = true; })().catch(e => { V.failed = true; job = null; console.warn('snow cast', e.message); }); }
  function free() { V.on = false; V.ready = false; job = null; V.state = null; if (!set) return; const s = set; set = null; s.gen.free(); s.com.free(); for (const m of s.room.list) { m.geometry.dispose(); m.material.dispose(); } for (const t of Object.values(s.tex)) t.dispose(); s.target?.dispose(); s.dark?.depthTexture?.dispose(); s.dark?.dispose(); s.quad?.m.geometry.dispose(); s.quad?.m.material.dispose(); s.black?.forEach(m => m.dispose()); L.uDepth.value = L.uShot.value = null; }

  // ------------------------------------------------------------ how they move: recorded from real people (CMU motion capture, mocap.cs.cmu.edu, free for every use), carried over to these two
  class Moves {
    constructor(buf) { const n = new DataView(buf).getUint32(4, true), H = this.H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at = 8 + n; this.c = {}; for (const k in H.c) { const [f, a, b] = H.c[k]; this.c[k] = { f, q: new Int16Array(buf.slice(at + a, at + a + f * H.b.length * 8)), r: new Float32Array(buf.slice(at + b, at + b + f * 12)) }; } const c = this.c.seat; this.mean = H.b.map((_, j) => { const q = new T.Quaternion(0, 0, 0, 0); for (let i = 0; i < c.f; i++) { const o = (i * H.b.length + j) * 4; q.x += c.q[o]; q.y += c.q[o + 1]; q.z += c.q[o + 2]; q.w += c.q[o + 3]; } return q.normalize().invert(); }); }
    at(k, j, t, out) { const c = this.c[k], n = this.H.b.length, x = Math.max(0, Math.min(c.f - 1.001, t * this.H.fps)), i = Math.floor(x), o = (i * n + j) * 4, p = o + n * 4; out.set(c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]).normalize(); return out.slerp(Moves.b.set(c.q[p], c.q[p + 1], c.q[p + 2], c.q[p + 3]).normalize(), x - i); }
    // Goes round without a seam: the last second melts into the first.
    loop(k, j, t, out) { const L = this.c[k].f / this.H.fps - 1.2, u = ((t % L) + L) % L; this.at(k, j, u + 1.2, out); if (u > L - 1.2) out.slerp(this.at(k, j, u - (L - 1.2), Moves.d), soft((u - L + 1.2) / 1.2)); return out; }
    way(k, t, out) { const c = this.c[k], x = Math.max(0, Math.min(c.f - 1.001, t * this.H.fps)), i = Math.floor(x) * 3, f = x % 1; return out.set(mix(c.r[i], c.r[i + 3], f), 0, mix(c.r[i + 2], c.r[i + 5], f)); }
  } Moves.a = new T.Quaternion(); Moves.b = new T.Quaternion(); Moves.d = new T.Quaternion(); Moves.v = V3(0, 0, 0); Moves.w = V3(0, 0, 0);
  // a.v voice 0..1, a.shape which vowel, a.look what he looks at: [x,y,z] in the room, a.salute 0..1, a.turn 0..1 he goes, a.brow
  const at = new T.Vector3(); let blinkAt = 1.5, blink = 0, drift = [0, 0], driftAt = 0;
  function general(m, a, t, dt) {
    const MV = set.moves, names = MV.H.b, go = a.go > 0 ? soft(a.go / .4) : 0, gone = Math.max(0, a.go || 0); m.still(); m.root.rotation.y = a.yaw; names.forEach((b, j) => { const o = m.by[b].o; MV.loop('stand', j, t, o.quaternion); if (go) o.quaternion.slerp(MV.at('leave', j, gone, Moves.a), go); }); MV.way('leave', gone, Moves.v).multiplyScalar(go).applyAxisAngle(Moves.w.set(0, 1, 0), a.yaw); m.root.position.set(a.at[0] + Moves.v.x, a.at[1], a.at[2] + Moves.v.z);
    for (const [s, e] of [['.L', 1], ['.R', -1]]) { m.by['upperarm01' + s].o.quaternion.premultiply(Man.q.setFromEuler(Man.e.set(0, 0, e * .11, 'YXZ'))); for (let i = 2; i < 6; i++) for (let j = 1; j < 4; j++) m.turn(`finger${i}-${j}${s}`, .12 + j * .07 + (a.fist || 0) * .35 + S(t * .8 + i) * .012, 0, e * -.05); }
    m.root.updateMatrixWorld(true); { const low = Math.min(...['foot.L', 'foot.R', 'toe1-1.L', 'toe1-1.R'].map(b => m.by[b].o.getWorldPosition(Moves.v).y - (b[0] === 'f' ? m.foot ||= m.rest.find(q => q.n === 'foot.L').h[1] : m.toe ||= m.rest.find(q => q.n === 'toe1-1.L').h[1]))); m.root.position.y -= low; }
    if (a.salute > 0) { const k = soft(a.salute); m.turn('clavicle.R', 0, 0, -.10 * k); m.aim('upperarm01.R', -.88, .26, .40, 0, k); m.aim('lowerarm01.R', .87, .48, .12, 0, k); m.aim('wrist.R', .80, .50, .30, 1.8, k); for (let i = 2; i < 6; i++) for (let j = 1; j < 4; j++) m.by[`finger${i}-${j}.R`].o.quaternion.slerp(Man.r.identity(), k); }
    { m.by.spine01.o.getWorldQuaternion(Man.p); const e = Man.e.setFromQuaternion(Man.p, 'YXZ'), lean = e.x, side = e.z; m.turn('neck01', -lean * .55, 0, -side * .5).turn('head', -lean * .5 - .03, 0, -side * .4); } // Straight up, however the back stands.
    // The eyes go first, the head comes after them.
    m.root.updateMatrixWorld(true); at.set(...a.look); const e0 = V3(0, 1.72, .08); m.root.worldToLocal(at); at.sub(e0); const yaw = Math.atan2(at.x, at.z), pit = Math.atan2(at.y, Math.hypot(at.x, at.z)), h = m.head ||= [yaw * .8, pit * .6]; const slow = 1 - Math.exp(-dt * 3.2); h[0] += (Math.max(-.95, Math.min(.95, yaw * .82)) - h[0]) * slow; h[1] += (pit * .6 - h[1]) * slow; if (a.cut) { h[0] = Math.max(-.95, Math.min(.95, yaw * .82)); h[1] = pit * .6; } if (t > driftAt) { drift = [(Math.random() - .5) * .05, (Math.random() - .5) * .035]; driftAt = t + .5 + Math.random() * 1.6; } const g = m.gaze, quick = 1 - Math.exp(-dt * 26); g[0] += (Math.max(-.5, Math.min(.5, yaw - h[0])) + drift[0] - g[0]) * quick; g[1] += (Math.max(-.3, Math.min(.3, pit - h[1])) + drift[1] - g[1]) * quick;
    const nod = (a.nod || 0) + (a.v || 0) * .025 + S(t * .9) * .006; m.turn('neck01', -h[1] * .4 + nod * .4, h[0] * .35, 0).turn('head', -h[1] * .6 + nod * .6 + .02, h[0] * .65, a.tilt || 0); for (const s of ['.L', '.R']) m.turn('eye' + s, -g[1], g[0], 0);
    if (t > blinkAt) { blink = .0001; blinkAt = t + 2.2 + Math.random() * 3.4; } if (blink) { blink += dt; if (blink > .26) blink = 0; } const b = blink ? (blink < .08 ? blink / .08 : blink < .12 ? 1 : 1 - (blink - .12) / .14) : 0, v = a.v || 0, sp = a.shape || 0, f = m.face.value, low = cl(-g[1] * 1.2); f[0] = Math.max(soft(b), low * .4); f[1] = Math.max(soft(b), low * .4) * .98; const w1 = r => a.cut ? 1 : 1 - Math.exp(-r * dt); f[2] = mix(f[2], v * .58, w1(36)); f[3] = mix(f[3], v * Math.max(0, S(sp * 5.1)) * .55, w1(24)); f[4] = mix(f[4], v * Math.max(0, -S(sp * 5.1)) * .45, w1(24)); f[5] = mix(f[5], (a.press || 0) * (1 - v), w1(13)); f[6] = mix(f[6], (a.brow || 0), w1(8)); m.turn('jaw', v * .10, 0, 0); m.root.updateMatrixWorld(true); m.skel.update();
  }
  function commander(m, a, t) {
    m.still(); for (const k in SIT) m.by[k]?.o.quaternion.fromArray(SIT[k]); m.root.position.set(0, DESK + .012 - 1.0624, .02); m.root.rotation.y = 0; m.root.updateMatrixWorld(true); const MV = set.moves, hold = ['.L', '.R'].map(s => m.by['wrist' + s].o.getWorldPosition(V3(0, 0, 0)));
    MV.H.b.forEach((b, j) => { if (!/^(spine|neck|head|clav)/.test(b)) return; MV.loop('seat', j, t * .8, Moves.a).premultiply(MV.mean[j]); const k = /neck|head/.test(b) ? .75 : .6; m.by[b].o.quaternion.multiply(Moves.b.identity().slerp(Moves.a, k)); }); m.turn('spine01', a.lean || 0, 0, 0); m.turn('neck01', 0, (a.look || 0) * .4, 0).turn('head', a.nod || 0, (a.look || 0) * .6, a.tilt || 0); m.root.updateMatrixWorld(true); // The chest breathes, the hands stay on the desk.
    ['.L', '.R'].forEach((s, i) => { const o = m.by['upperarm01' + s].o, p = o.getWorldPosition(Moves.v), now = m.by['wrist' + s].o.getWorldPosition(Moves.w).sub(p).normalize(), to = hold[i].sub(p).normalize(); o.parent.getWorldQuaternion(Man.p).invert(); now.applyQuaternion(Man.p); to.applyQuaternion(Man.p); o.quaternion.premultiply(Man.q.setFromUnitVectors(now, to)); }); const tap = a.tap || 0; for (let i = 2; i < 5; i++) m.turn(`finger${i}-1.R`, -(Math.max(0, S(t * 5.2 - i * .55)) ** 3) * .22 * tap, 0, 0); const fold = soft(a.fold || 0); for (const s of ['.L', '.R']) for (let i = 2; i < 6; i++) { m.turn(`finger${i}-2${s}`, fold * .55, 0, 0); m.turn(`finger${i}-1${s}`, fold * .25 + S(t * .7 + i) * .010, 0, 0); } m.root.updateMatrixWorld(true); m.skel.update();
  }

  // ------------------------------------------------------------ drawing
  function frame(o) { V.state = o; V.on = true; }
  function paint() {
    if (!V.on || !V.state) return false; const a = V.state, now = performance.now(), dt = Math.min(.05, (now - (V.last || now)) / 1000) || .016; V.last = now; if (!set) { // They are not here yet, or never come: the picture on the wall fills the screen, and the talk goes on over it.
      const q = V.quad0 ||= (() => { const c = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, uT: { value: 0 }, uFade: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform float uT,uFade;varying vec2 u;void main(){vec3 c=texture2D(t,(u-.5)*.9+.5).rgb;float l=pow(max(0.,dot(c,vec3(.3,.55,.15))),.7);l*=.86+.14*sin(u.y*620.);vec2 e=abs(u-.5)*2.;l*=1.-.5*dot(e,e)*.5;l+=.03*(fract(sin(dot(u*vec2(640.,384.)+floor(uT*24.),vec2(12.9,78.2)))*43758.5)-.5);gl_FragColor=vec4(vec3(.62,.80,.92)*l*.8*uFade,1.);}' })); m.frustumCulled = false; c.add(m); c.m = m; return c; })(), un = q.m.material.uniforms, enc = renderer.outputEncoding; un.t.value = a.shot || null; un.uT.value = a.t % 100; un.uFade.value = a.fade ?? 1; renderer.outputEncoding = T.LinearEncoding; renderer.setRenderTarget(null); renderer.render(q, V.cam0 ||= new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.outputEncoding = enc; return true; }
    const s = set, size = renderer.getDrawingBufferSize(new T.Vector2()), gl2 = renderer.capabilities.isWebGL2, { cam } = s; if (s.w !== size.x || s.h !== size.y) { s.target?.dispose(); const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat }; s.target = gl2 ? new T.WebGLMultisampleRenderTarget(size.x, size.y, o) : new T.WebGLRenderTarget(size.x, size.y, o); if (gl2) s.target.samples = 4; s.w = size.x; s.h = size.y; }
    if (!s.quad) { const q = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ defines: { TAPS: s.lite ? 18 : 40 }, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, px: { value: new T.Vector2() }, uT: { value: 0 }, uMax: { value: 8 }, uFade: { value: 1 }, uGrain: { value: .018 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: POST })); m.frustumCulled = false; q.add(m); q.m = m; s.quad = q; }
    if (V.shadowOk && !s.dark) { const n = s.lite ? 1024 : 2048; s.dark = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); s.dark.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); s.black = [0, 1].map(k => { const m = new T.ShaderMaterial({ defines: {}, vertexShader: VERT, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide, uniforms: { ...L, uLo: { value: V3(0, 0, 0) }, uSp: { value: V3(1, 1, 1) }, uMs: { value: 1 }, uM: { value: [] } } }); m.skinning = !!k; return m; }); L.uDepth.value = s.dark.depthTexture; }
    L.uT.value = a.t % 500; L.uShot.value = a.shot || null; L.uFeed.value = a.feed ?? 1; general(s.gen, a.general, a.t, dt); commander(s.com, a.commander, a.t); s.gen.root.visible = a.general.show !== false; s.com.root.visible = a.commander.show !== false;
    // Lights: 0 has the shadow. The wall of pictures, the lamp on the desk, two behind them, one low.
    const lp = L.uLP.value, lc = L.uLC.value, ld = L.uLD.value, lw = L.uLW.value, flick = .96 + .04 * S(a.t * 11) * S(a.t * 7.3), put = (i, x, y, z, r, g, b, tx, ty, tz, w = -2) => { lp[i].set(x, y, z); lc[i].set(r, g, b); ld[i].set(tx - x, ty - y, tz - z).normalize(); lw[i] = w; }; for (const [i, q] of a.lights.entries()) put(i, ...q); lc[0].multiplyScalar(flick);
    cam.fov = a.cam[6]; cam.aspect = size.x / size.y; if (cam.aspect < 1.3) cam.fov = Math.min(80, 2 * Math.atan(Math.tan(a.cam[6] * PI / 360) * Math.min(1.7, 1.55 / cam.aspect)) * 180 / PI); cam.position.set(a.cam[0], a.cam[1], a.cam[2]); cam.lookAt(a.cam[3], a.cam[4], a.cam[5]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); L.uEye.value.copy(cam.position); L.uFocus.value = a.focus || cam.position.distanceTo(at.set(a.cam[3], a.cam[4], a.cam[5])); L.uDof.value = a.dof ?? .8;
    const was = [renderer.autoClear, renderer.shadowMap.enabled, renderer.toneMapping, renderer.outputEncoding, renderer.getClearAlpha()], cc = renderer.getClearColor(new T.Color()); try {
      renderer.shadowMap.enabled = false; renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding; renderer.autoClear = true; renderer.setClearColor(0, 1);
      if (s.dark) { const e = s.eyeL; e.position.copy(lp[0]); e.lookAt(...a.lights[0].slice(6, 9)); e.fov = a.lights[0][10] || 50; e.updateProjectionMatrix(); e.updateMatrixWorld(); L.uShadow.value.multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse); const back = []; s.room.g.visible = false; for (const m of [...s.gen.meshes, ...s.com.meshes]) { back.push([m, m.material, m.visible]); const n = m.name; if (/cornea|eye|stitch|thread|hair_fly|furbase/.test(n)) m.visible = false; else { const b = m.dark ||= (() => { const q = s.black[1].clone(); q.skinning = true; q.uniforms = { ...L, uLo: m.material.uniforms.uLo, uSp: m.material.uniforms.uSp, uMs: m.material.uniforms.uMs, uM: m.material.uniforms.uM }; s.black.push(q); return q; })(); m.material = b; } } L.uDepth.value = null; renderer.setRenderTarget(s.dark); renderer.render(s.sc, e); L.uDepth.value = s.dark.depthTexture; for (const [m, q, v] of back) { m.material = q; m.visible = v; } s.room.g.visible = true; }
      renderer.setRenderTarget(s.target); renderer.render(s.sc, cam); const u = s.quad.m.material.uniforms; u.t.value = s.target.texture; u.px.value.set(1 / size.x, 1 / size.y); u.uT.value = a.t % 100; u.uMax.value = size.y * .020; u.uFade.value = a.fade ?? 1; u.uGrain.value = settings.reduced ? 0 : .020; renderer.setRenderTarget(null); renderer.render(s.quad, cam);
    } finally { [renderer.autoClear, renderer.shadowMap.enabled, renderer.toneMapping, renderer.outputEncoding] = was; renderer.setClearColor(cc, was[4]); renderer.setRenderTarget(null); } return true;
  }
  return Object.assign(V, { load, free, frame, paint, get set() { return set; } });
})();
