'use strict';
// The great storm in the west, made of the same stuff as every other cloud (slimo-clouds.js draws both in one go): a thunderhead that lies on the whole range, with its flat
// dark belly over the canyons, and the wall behind the last lake. Where it is comes from the rules: lid() in slimo-farroad.js tells how high you may fly, the belly hangs
// a little above that. Only where the sky is drawn without volume (lowest quality) the painted surfaces of slimo-lid.js and slimo-farroad-ui.js stand in. Loads after slimo-farroad.js.
globalThis.SlimoThunderhead = (() => {
  const T = globalThis.THREE, R = globalThis.SlimoFarroad; if (!T || !R) return null; const f = v => Number(v).toFixed(1), TOP = 1650, DEEP = 1100, END = 5600, HIGH = R.ceiling(R.LAKES[0][0], R.LAKES[0][1]), LOW = R.ceiling(0, 90000);
  const U = { uStorm: { value: new T.Vector4(0, 0, 0, 0) } /* how much of it is there, how far the wall has opened, time, 0 */, uBolt: { value: new T.Vector4(0, 0, 0, 0) } /* lightning inside: where, how bright */ };
  const L = R.LAKES.map(([x, z, r]) => `m=min(m,length(p-vec2(${f(x)},${f(z)}))-${f(r)});`).join('');
  // gross(): how far you are from the great shape, without its heads and folds (less than 0: inside). heap(): how much cloud there is at a point.
  const SHAPE = `uniform vec4 uStorm,uBolt;float gM=0.,gB=0.,gWall=0.,gLid=0.,gXZ=0.;
    float belly(vec2 p){float m=1e5;${L}gM=m;float t=clamp((m-20.)/200.,0.,1.);return mix(${f(HIGH)},${f(LOW)},t*t*(3.-2.*t))+46.;}
    float gross(vec3 p,out float base){
      float swell=sin(p.z*.00171+1.3)*150.+sin(p.z*.00063)*170.,top=${f(TOP)}+swell+sin(p.x*.0019+p.z*.0008)*120.,b=belly(p.xz);
      float lean=clamp((p.y-190.)/6.,0.,190.);gXZ=max(p.x-(${f(R.EAST)}+lean+sin(p.z*.0031)*26.),${f(R.WEST - 300)}-p.x);float lid=max(max((b-p.y)*.62,p.y-top),gXZ);
      float up9=smoothstep(330.,1150.,p.y);if(up9>0.){float e9=sin(p.z*.00093+.7)*430.+sin(p.z*.0023+2.1)*190.+sin(p.z*.0051+p.y*.002)*70.;gXZ=max(p.x-(${f(R.EAST)}+lean+up9*e9),${f(R.WEST - 300)}-p.x-up9*(sin(p.z*.0011+4.)*420.+sin(p.z*.0029)*160.))*mix(1.,.72,up9);lid=max(max((b-p.y)*.62,p.y-top),gXZ);}
      float bow=min(1050.,pow(abs(p.z)+1.,1.7)*.0011),front=${f(R.STORM)}-120.+bow*.55+sin(p.z*.0024+uStorm.z*.01)*60.,gap=uStorm.y*(820.+.34*max(0.,p.y))-400.-abs(p.z);
      float wall=max(max(p.x-front-clamp(p.y*.10,0.,90.),${f(R.STORM - DEEP)}-p.x),max(p.y-top-140.,gap));
      gB=b;gWall=wall;gLid=lid;base=lid<wall?b:0.;return max(min(lid,wall),abs(p.z)-${f(END)}+smoothstep(200.,1500.,p.y)*(500.+sin(p.x*.0013+sign(p.z))*620.+sin(p.x*.0031)*240.)+max(0.,p.y-300.)*.5);}
    // How far a ray may go on from here without missing anything (after gross() at that point). Under the belly it goes straight up to it.
    float safe(vec3 p,vec3 d){float a=gLid-150.;if(gXZ<0.&&p.y<gB-30.){a=d.y>0.?(gB-30.-p.y)/max(d.y,.002):1e5;if(gM<20.)a=min(a,max(60.,30.-gM));}else if(gXZ>0.&&p.y<gB-30.)a=max(a,min(gXZ+20.,1e5));return min(a,gWall-150.);}
    // The first place where a ray may meet it. Far away: 1e5.
    float meet(vec3 o,vec3 d,float end){if(uStorm.x<=0.)return 1e5;float t=0.,b;for(int i=0;i<34;i++){vec3 p=o+d*t;gross(p,b);float s=safe(p,d);if(s<8.)return t;t+=max(14.+t*.03,s*.9);if(t>end||t>16000.)return 1e5;}return t;}`;
  const MARCH = `
    float heap(vec3 p,float fine,out float base){float g=gross(p,base);if(g>170.)return 0.;float drift=uStorm.z*5.;vec3 q=p+vec3(0.,-uStorm.z*1.2,drift);
      float n=texture(uN3,q*vec3(1./1250.,1./980.,1./1250.)).r*.50+texture(uN3,(q.zxy+vec3(311.,uStorm.z*2.,77.))*vec3(1./470.,1./470.,1./410.)).r*.33+(fine>.5?texture(uD3,(q+vec3(0.,uStorm.z*2.,0.))/150.).r*.17:.085);
      float up=base>1.?smoothstep(10.,240.,p.y-base):smoothstep(0.,420.,p.y),reach=mix(70.,330.,up);g+=(1.-up)*34.*step(1.,base);
      float d=clamp((-g+(n-.56)*reach*2.1)/mix(46.,30.,up),0.,1.);
      if(base<1.&&p.y<330.){float low=smoothstep(330.,120.,p.y),veil=texture(uN3,vec3(q.x/420.,p.y/2600.+uStorm.z*.02,q.z/300.+p.y*.0007)).r;d=mix(d,clamp((-g+60.)/260.,0.,1.)*smoothstep(.30,.78,veil)*.34,low);}
      if(fine>1.5&&d>0.&&d<1.){float e=texture(uD3,(q+vec3(0.,uStorm.z*3.,0.))/46.).r;d=clamp((d-e*.42)/(1.-e*.42),0.,1.);}return d;}
    // Goes through it: how much light comes from there, how much of what stands behind is left. steps: how careful.
    void storm(vec3 o,vec3 d,float start,float end,float glow,float c,float steps,float jit,inout vec3 sum,inout float left){float t=start,base;t+=jit*18.;
      for(int i=0;i<90;i++){if(float(i)>=steps||t>end||t>16000.||left<.015)break;vec3 p=o+d*t;float r=heap(p,t<900.?2.:t<3500.?1.:0.,base),unit=max(9.,t*.0105);
        if(r>.004){float deep9=clamp((-min(gLid,gWall)-10.)/250.,0.,1.);float tau=0.,g=16.,x=0.,b2;/* how deep between the heads: there it is darker */for(int k=0;k<4;k++){x+=g;tau+=heap(p+uSun*x,0.,b2)*g;g*=2.1;}float un=tau*.020+deep9*1.1*smoothstep(500.,900.,p.y),high=clamp((p.y-base-30.)/900.,0.,1.),sig=r*mix(.020,.045,high);
          vec3 light=uSunC*glow*(exp(-un)*1.05+.26*exp(-un*.22)+.05*exp(-un*.05))*(1.-.40*exp(-r*7.-un*2.))*mix(.25,1.,smoothstep(0.,.22,high));light+=uRim*pow(max(c,0.),10.)*exp(-un*1.4);
          float open9=.30+.70*exp(-r*2.2);light+=mix(uLow*mix(.20,.50,smoothstep(0.,.12,high)),uTop*.92,smoothstep(.04,.9,high))*open9;
          light*=1.-deep9*.50*smoothstep(500.,900.,p.y);light=mix(vec3(dot(light,vec3(.30,.50,.20))),light,.42); /* heavy cloud is grey, whatever colour the evening has */ vec3 z=p-uBolt.xyz;light+=vec3(.75,.95,1.6)*uBolt.w*exp(-dot(z,z)*1.6e-5)*(.35+r);
          float gone=exp(-sig*unit),hazy=1.-exp(-max(0.,t-700.)*.00016);light=mix(light,uAir*.9,hazy*.9);sum+=left*(1.-gone)*light;left*=gone;t+=unit;}
        else{gross(p,base);t+=max(unit*1.6,safe(p,d)*.9);}}}`;
  const here = () => !!globalThis.SlimoClouds?.U?.on; let next = 0;
  // Every picture, before the sky is drawn. Tells whether it is drawn with volume.
  function frame(t, dt, camera, base) {
    const x = camera.position.x, y = camera.position.y + base, ui = globalThis.SlimoFarroadUI, zone = x > -9700 && x < 200 && Math.abs(camera.position.z) < 7000 && typeof mode !== 'undefined' && mode === 'public' && !globalThis.SlimoOrbit?.on; const s = U.uStorm.value; s.x = zone ? Math.min(1, (200 - x) / 900) * (1 - Math.min(1, Math.max(0, (y - 1900) / 1100))) : 0; s.y = ui?.F?.open || 0; s.z = t % 7200;
    const b = U.uBolt.value; b.w *= Math.exp(-dt * 7); if (s.x > 0 && !settings.reduced) { if (t > next) { next = t + 2.2 + Math.random() * 6; const wall = Math.random() < .5, z = camera.position.z + (Math.random() - .5) * 3400; b.set(wall ? R.STORM - 160 : R.EAST - 120 - Math.random() * 2600, wall ? 200 + Math.random() * 700 : 420 + Math.random() * 500, z, 1.5); } else if (b.w > .5 && Math.random() < dt * 12) b.w = 1.5; } else b.w = 0; return s.x > 0; }
  return { U, SHAPE, MARCH, frame, TOP, get on() { return here() && U.uStorm.value.x > 0; } };
})();
