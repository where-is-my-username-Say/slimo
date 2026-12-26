'use strict';
// The biggest bomb there ever was, for the film of slimo-tale-films.js. A cloud with a real inside: a ray goes through it for every small square of the picture
// and gathers fire, smoke, dust and fog. Its shape is made of parts that feed each other: a stem that rises, a crown that rolls (up in the middle, out over
// the top, down at the rim, in again underneath), lobes on the crown and lobes on the lobes, a skirt of dust, a front that runs over the land, white collars
// where the wet air is pushed up. Noise: the same Perlin-Worley and Worley boxes and the curl map as the sky (slimo-clouds.js, clouds.bin). Light: a
// second short ray to the sun with Beer and Lambert, Henyey and Greenstein, a guess for light that is scattered many times, and the fire inside it. Drawn small,
// put together over some pictures, laid over the big one, where it also lights the land, the sea and the clouds, bends the air in front of the blast and
// throws its shadow. On the lowest quality a smaller cloud on one sheet. Loads before slimo-tale-films.js, after slimo-clouds.js.
globalThis.SlimoTsar = (() => {
  const T = globalThis.THREE, H = globalThis.SlimoHills, SIZE = 118, CL = globalThis.SlimoClouds, exp = Math.exp, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, f) => a + (b - a) * f, soft = v => { v = cl(v); return v * v * (3 - 2 * v); };
  // Everything about its size and its time, in metres and seconds. q: seconds since the flash.
  const K = 3 /* the shape is worked out in small and stands there three times as big: 1700 metres to the top, 2 kilometres across */, CONFIG = { top: 560, start: 34, wide: 235, thick: 128, shock: 118, sun: 1, wind: 5.5, gloom: .42 };
  const at = q => { const g = 1 - exp(-q * .105), e = 1 - exp(-q * .85), top = CONFIG.start + 58 * e + (CONFIG.top - 92) * g ** 1.25, grow = 1 - exp(-q * .098); return { top, r: 26 + 58 * e + (CONFIG.thick - 84) * grow, R: 6 + 26 * e + (CONFIG.wide - 32) * grow ** 1.15, stem: 20 + 26 * e + 26 * grow, base: 60 + 190 * (1 - exp(-q * .16)), shock: 40 + CONFIG.shock * q ** .94, heat: q < .4 ? 1.25 : 1.12 * exp(-(q - .4) * .090) - .02, flash: exp(-q * 1.5), late: soft((q - 12) / 16) }; };
  let m = null, u = null, on = false, Q = 0, spot = new T.Vector3(), V = null;
  function makeLow() {
    const lite = settings.quality < 2 || matchMedia('(pointer:coarse)').matches; u = { uQ: { value: 0 }, uC: { value: new T.Vector3() }, uL: { value: new T.Vector3(.62, .55, .56).normalize() }, uSoft: { value: 0 } };
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u, defines: { STEPS: lite ? 34 : 64, OCT: lite ? 3 : 4 }, vertexShader: 'uniform vec3 uC;varying vec3 vP;void main(){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 w=uC+(r*position.x*2.6+up*(position.y*2.6)+vec3(0.,1.3,0.))*' + SIZE.toFixed(1) + ';vP=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `
      uniform vec3 uC,uL;uniform float uQ,uSoft;varying vec3 vP;
      float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float puff(vec3 p){float a=0.,w=.55;for(int i=0;i<OCT;i++){a+=(1.-abs(n3(p)*2.-1.))*w;p=p*2.07+vec2(3.1,7.7).xyx;w*=.48;}return a;}
      float gone,top,R,r0;
      // x: how thick it is there, y: how deep inside, z: 1 where it is only fog.
      vec3 map(vec3 p){
        float l=length(p.xz),y=p.y-top;vec2 q=vec2(l-R*.60,y*1.18);float roll=uQ*.55*exp(-uQ*.05)+uQ*.10,c=cos(roll),s=sin(roll),ang=atan(p.z,p.x);vec2 k=mat2(c,s,-s,c)*q;
        vec3 at=vec3(k*4.1,0.)+vec3(cos(ang)*1.0,0.,sin(ang)).xyz*vec3(R*3.4,0.,0.)+vec3(0.,0.,sin(ang)*R*3.4);float nz=puff(at+vec3(0.,uQ*.05,0.));
        float cap=length(q)-r0;cap=min(cap,length(vec3(p.x,y*1.5-r0*.25,p.z))-R*.66);
        vec3 ps=vec3(p.x*5.,p.y*3.2-uQ*1.15,p.z*5.);float ns=puff(ps);float rs=.115+.17*exp(-p.y*4.2)+.10*smoothstep(top*.55,top,p.y);float stem=max(l-rs,p.y-top);
        float Rb=.30+.62*(1.-exp(-uQ*.42)),skirt=length(vec2(max(l-Rb,0.),max(p.y-.02,0.)*2.4))-.13;
        float solid=min(cap+(.62-nz)*.34,min(stem+(.62-ns)*.17,skirt+(.62-ns)*.24));
        float d=smoothstep(.02,-.09,solid);
        float Rw=.35+uQ*.50,wall=length(vec2(l-Rw,p.y*1.7))-.055-.02*uQ;float dust=smoothstep(.03,-.06,wall+(.6-ns)*.12)*.55*exp(-uQ*.30);
        float fog=0.;for(int i=0;i<2;i++){float f=float(i),yy=top*(.62+.30*f),rr=(.42+.50*(1.-exp(-uQ*.7)))*(1.15-.25*f);fog+=smoothstep(.055,.0,abs(p.y-yy-.05*l*l))*smoothstep(rr,rr-.16,l)*smoothstep(R*.18,R*.5,l);}fog*=smoothstep(.8,1.8,uQ)*exp(-max(0.,uQ-2.)*.42)*.34;
        return vec3(max(max(d,dust),fog),-solid,d>max(dust,fog)?0.:fog>dust?1.:.5);
      }
      void main(){
        vec3 o=(cameraPosition-uC)/${SIZE.toFixed(1)},v=normalize(vP-cameraPosition);top=.34+1.42*(1.-exp(-uQ*.30));R=.26+.74*(1.-exp(-uQ*.30));r0=.21+.17*(1.-exp(-uQ*.34));
        // Only between the two walls of a tube round it.
        float a=dot(v.xz,v.xz),b=dot(o.xz,v.xz),rad=.95+uQ*.52;rad=min(rad,2.5);float c=dot(o.xz,o.xz)-rad*rad,h=b*b-a*c;if(h<0.)discard;h=sqrt(h);float t0=max(0.,(-b-h)/a),t1=(-b+h)/a;float ty0=(-.03-o.y)/v.y,ty1=(2.45-o.y)/v.y;t0=max(t0,min(ty0,ty1));t1=min(t1,max(ty0,ty1));if(t1<=t0)discard;
        float st=(t1-t0)/float(STEPS),t=t0+st*h1(vec3(gl_FragCoord.xy,uQ*7.));vec3 col=vec3(0.);float alpha=0.;float heat=exp(-uQ*.24);
        for(int i=0;i<STEPS;i++){vec3 p=o+v*t;vec3 m=map(p);if(m.x>.01){float lit=clamp((m.x-map(p+uL*.09).x)*1.1+.42,0.,1.),up=smoothstep(0.,1.6,p.y);
            vec3 ash=mix(vec3(.115,.095,.085),vec3(.86,.76,.66),lit*(.55+.45*up));if(m.z>.7)ash=vec3(.93,.95,1.);else if(m.z>.2)ash=mix(vec3(.25,.21,.17),vec3(.72,.62,.49),lit);
            float fold=smoothstep(-.02,.26,m.y),glow=heat*(m.z<.2?1.:0.);vec3 fire=mix(vec3(.95,.16,.03),vec3(1.,.66,.26),clamp(fold*1.3+glow-.35,0.,1.));ash+=fire*glow*(.30+2.1*(1.-lit)*fold+1.5*exp(-uQ*.9));
            float w=1.-exp(-m.x*st*(m.z>.7?5.:17.));col+=ash*w*(1.-alpha);alpha+=w*(1.-alpha);if(alpha>.985)break;}t+=st;}
        if(alpha<.004)discard;col/=max(alpha,.001);col=mix(col,vec3(dot(col,vec3(.4))),uSoft*.5);col=col/(1.+max(vec3(0.),col-.75)*.6);gl_FragColor=vec4(col,alpha);}` });
    mat.userData.level = true; m = new T.Mesh(new T.PlaneGeometry(2, 2), mat); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m);
  }

  // ------------------------------------------------------------ the shape
  const SHAPE = `precision highp sampler3D;uniform sampler3D uN3,uD3;uniform sampler2D uCurl;uniform vec4 uA,uB,uC4;uniform vec3 uSun; // uA: top, crown radius, crown thickness, stem. uB: skirt, blast front, heat, seconds. uC4: late, wind, sharpness, night
    float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
    float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
    // x: how thick, y: how far to its skin (minus: inside, in metres), z: what it is made of (0 smoke, 1 dust, 2 fog), w: how open the folds are there.
    vec4 cloud(vec3 p,int fine){
      float q=uB.w,l0=length(p.xz);p.xz-=vec2(.92,.38)*uC4.y*q*smoothstep(80.,uA.x,p.y)*smoothstep(80.,uA.x,p.y);float slow=texture(uN3,p/1350.+vec3(.17,.31,.62)).r-.5,slow2=texture(uN3,p.zxy/980.+.41).r-.5;
      vec2 dir=p.xz/max(length(p.xz),.01);float l=length(p.xz)*(1.+slow*.34)+slow2*uA.z*.35,top=uA.x*(1.+slow2*.10),dy=p.y-top;
      // The crown: a ring that turns in itself, with a dome over its middle.
      vec2 s=vec2(l-uA.y,dy*1.12);float ring=length(s)-uA.z,dome=(length(vec2(l/(uA.y+uA.z*.62),(dy-uA.z*.12)/(uA.z*(dy>0.?1.06:.62))))-1.)*uA.z*.9,crown=smin(ring,dome,uA.z*.42);
      // Where the wood of the noise is taken from: it turns with the ring. Close to the axis it only rises.
      float axis=smoothstep(uA.y*.10,uA.y*.80,l)*smoothstep(.45,1.3,uA.y/uA.z),turn=-(q*.24+1.6*(1.-exp(-q*.16)))*axis,c=cos(turn),n=sin(turn);vec2 k=mat2(c,n,-n,c)*s;vec3 w=vec3(dir*(uA.y+k.x),k.y).xzy-vec3(0.,(1.-axis)*(q*4.+50.*(1.-exp(-q*.5))),0.);
      // The stem: thick at the foot, thin in the middle, open like a flower under the crown. Everything in it goes up.
      float h1=clamp(p.y/max(top,1.),0.,1.),rs=uA.w*(.62+1.05*exp(-p.y/46.)+.95*smoothstep(.52,1.,h1)),tw=q*.05+p.y*.0035;vec3 up=vec3(mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*p.xz,p.y-q*13.-90.*(1.-exp(-q*.5))).xzy;float stem=max(l-rs,dy);
      float skirt=length(vec2(max(l0-uB.x*.74,0.)*.62,max(p.y-3.,0.)*1.75))-30.-uB.x*.085-60.*slow-34.*slow2;skirt=max(skirt,-(l0-uB.x*.10));
      float least=min(min(crown,stem),skirt),reach=uA.z*.62+16.;vec4 o=vec4(0.,least-reach*.5,0.,0.);
      if(least<reach){bool isC=crown<stem&&crown<skirt,isS=!isC&&stem<skirt;float size=isC?uA.z:isS?uA.w*1.15:50.;vec3 a=isC?w:isS?up:p-vec3(dir*q*7.,-q*1.2).xzy;
        if(!isC&&crown<uA.z*.5){float f=smoothstep(uA.z*.5,0.,crown);a=mix(a,w,f*.6);size=mix(size,uA.z,f);}
        vec2 cv=texture2D(uCurl,a.xz/(size*5.)+a.y/(size*7.)+q*.006).rg-.5;a+=vec3(cv.x,cv.y*.7,cv.y-cv.x)*size*.17;
        float b1=texture(uN3,a/(size*3.1)).r,b2=1.-texture(uD3,a/(size*2.3)+.13).r;float lobes=(b1-.46)*.60+(b2-.56)*.86,b3=.5,b4=.5;
        if(fine>0){b3=1.-texture(uD3,a/(size*.86)+vec3(0.,q*.010,.3)).r;lobes+=(b3-.56)*.36;if(fine>1){b4=1.-texture(uD3,a/(size*.31)+vec3(q*.022,.2,0.)).r;lobes+=(b4-.56)*.16;}}
        float d=least-lobes*size*(isC?.92:isS?.70:.95);float edge=size*(isC?.034:isS?.055:.26);o.x=smoothstep(0.,edge,-d)*(isC?1.:isS?.92:.42);o.y=d;o.z=smoothstep(0.,22.,crown)*smoothstep(-8.,26.,l0-uA.w*1.1)*smoothstep(100.,34.,p.y);o.w=clamp((.60-b2)*1.7+(.58-b3)*1.4+(.56-b4)*.8+.05,0.,1.);}
      // The front that runs over land and sea, and what it whirls up behind it.
      float wall=length(vec2((l0-uB.y+9.)*(l0<uB.y-9.?.22:1.),max(p.y-1.,0.)*1.25))-9.-min(16.,uB.y*.03),far1=exp(-max(0.,uB.y-260.)*.0021);if(far1>.12){if(wall<22.){vec3 a=p-vec3(dir*q*30.,-q*4.).xzy;float b=texture(uD3,a/64.).r*.6+texture(uD3,a/21.+.3).r*.4,d=wall-(b-.42)*34.,x=smoothstep(0.,9.,-d)*.34*far1;if(x>o.x){o.x=x;o.z=1.;o.w=0.;}o.y=min(o.y,d);}else o.y=min(o.y,max(wall-16.,p.y-70.));}
      // White fog: a bell that lives for a moment behind the front, and collars round the neck when the crown goes through a wet layer.
      float bell=length(vec3(p.x,p.y*1.18,p.z)),life=smoothstep(1.2,2.2,q)*exp(-max(0.,q-3.2)*.75);if(life>.01){float Rb=uB.y*.80,t=abs(bell-Rb)-10.;if(t<14.&&p.y>18.){float x=smoothstep(12.,-4.,t+(texture(uN3,p/330.).r-.5)*30.)*smoothstep(18.,80.,p.y)*.045*life;if(x>o.x){o=vec4(x,min(o.y,t),2.,0.);}}else o.y=min(o.y,max(max(t,14.-p.y),2.));}
      for(int i=0;i<3;i++){float f=float(i),yc=150.+f*112.+slow*30.,gone=smoothstep(yc-10.,yc+70.,uA.x)*exp(-max(0.,uA.x-yc-150.)*.0042),R1=uA.w*1.5+(uA.y+uA.z)*(.66+.22*f)*smoothstep(yc,yc+190.,uA.x);if(gone<.03)continue;float bend=yc+(l-uA.w*1.4)*(-.16)+12.*sin(dir.x*3.+f*2.),t=abs(p.y-bend)-5.;if(t<16.&&l<R1+30.){float x=smoothstep(8.,-3.,t+(texture(uN3,p*vec3(1.,.5,1.)/280.+f*.3).r-.5)*22.)*smoothstep(R1+24.,R1-34.,l)*smoothstep(uA.w*.9,uA.w*1.7,l)*.085*gone;if(x>o.x)o=vec4(x,min(o.y,t),2.,0.);}if(l<R1+120.)o.y=min(o.y,max(max(t-9.,l-R1-20.),3.));else o.y=min(o.y,l-R1-20.);}
      return o;}`;
  const MARCH = `${SHAPE}${''}uniform highp sampler2D depth;uniform mat4 uInv;uniform vec3 uCam,uSunC,uTopC,uLowC;uniform vec4 uGo;varying vec2 vUv;
    // What glows how: not a line from red to yellow, but the way hot things look.
    vec3 body(float t){vec3 c=mix(vec3(0.),vec3(.32,.018,.006),smoothstep(.10,.30,t));c=mix(c,vec3(1.05,.15,.018),smoothstep(.26,.46,t));c=mix(c,vec3(1.7,.50,.075),smoothstep(.42,.62,t));c=mix(c,vec3(2.1,.98,.24),smoothstep(.58,.78,t));c=mix(c,vec3(2.6,1.75,.74),smoothstep(.74,.95,t));return mix(c,vec3(4.2,3.7,2.9),smoothstep(.92,1.25,t));}
    void main(){float dd=texture2D(depth,vUv).x;vec4 v=uInv*vec4(vUv*2.-1.,dd*2.-1.,1.);float end=dd>.99999?1e5:length(v.xyz/v.w)/${K.toFixed(1)};v=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(v.xyz/v.w),o=uCam;
      float high=uA.x+uA.z*1.7+30.,rad=max(uB.y<1240.?uB.y+40.:0.,max(uB.x+70.,uA.y+uA.z*1.9+uC4.y*uB.w)),a=max(dot(d.xz,d.xz),1e-6),b=dot(o.xz,d.xz),h=b*b-a*(dot(o.xz,o.xz)-rad*rad);if(h<0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}h=sqrt(h);float t0=max(0.,(-b-h)/a),t1=min((-b+h)/a,end),y0=(-6.-o.y)/d.y,y1=(high-o.y)/d.y;t0=max(t0,min(y0,y1));t1=min(t1,max(y0,y1));if(t1<=t0){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uGo.z*.61803399),t=t0,left=1.,heat=uB.z,c=dot(d,uSun),phase=mix(hg(c,-.16)*.72+.28,hg(c,.70),.40),unit=max(uGo.w,(uA.z+uA.y)/uGo.x*1.55);vec3 sum=vec3(0.);bool in1=false;t+=unit*jit;
      float used=0.;for(int i=0;i<320;i++){if(used>=uGo.x*1.5||float(i)>=uGo.x*3.4||t>t1||left<.012)break;vec3 p=o+d*t;int fine=t<900.?2:1;vec4 s=cloud(p,fine);
        if(s.x>.004){used+=1.;float step1=unit*(s.z>1.5?.8:left>.5?.55:1.);float tau=0.,g=uA.z*.075+2.,x=0.;for(int k=0;k<8;k++){if(float(k)>=uGo.y)break;x+=g;vec4 e=cloud(p+uSun*x,0);tau+=e.x*g*(e.z>1.5?.15:1.);g*=1.85;}
            float in2=clamp(-s.y/(uA.z*.42),0.,1.),un=tau*.055,crownish=smoothstep(uA.x-uA.z*1.3,uA.x-uA.z*.2,p.y),sig=s.x*(s.z>1.5?.05:s.z>.5?.036:.085);
            vec3 alb=mix(mix(vec3(.30,.255,.225),vec3(.62,.57,.53),crownish*(.35+.65*uC4.x)),vec3(.215,.19,.165),clamp(s.z,0.,1.));if(s.z>1.5)alb=vec3(.97);
            // Sun, more than once scattered, and the sky from above. In the folds it is dark.
            float dark=exp(-in2*1.6)*(1.-s.w*.72);vec3 light=uSunC*phase*(exp(-un)*1.35+.34*exp(-un*.24)+.09*exp(-un*.05))*(1.-.4*exp(-s.x*9.-un*3.));light*=1.-.62*s.w*(s.z>.5?.3:1.);light+=mix(uLowC,uTopC,smoothstep(.05,.9,p.y/uA.x))*(.30+.70*dark);
            // Its own fire: hottest inside and in the cracks between the lobes; it also lights the smoke from within and the crown from below.
            float hot=heat*(.40+.50*in2+.62*s.w)-(1.-heat)*.10;if(s.z>.5)hot=0.;hot*=mix(1.,mix(.72,1.08,crownish),smoothstep(3.,10.,uB.w));vec3 fire=body(hot);float below=smoothstep(uA.x+uA.z*.1,uA.x-uA.z*.9,p.y)*smoothstep(uA.y+uA.z*1.3,uA.w,length(p.xz));vec3 core=vec3(0.,uA.x-uA.z*.1,0.)-p;float near1=1./(1.+dot(core,core)/(uA.z*uA.z*2.6));
            light+=vec3(1.,.44,.13)*heat*heat*(near1*1.3*(.35+s.w)+below*.9)+vec3(1.,.36,.09)*heat*exp(-p.y/70.)*exp(-length(p.xz)/150.)*2.4;
            vec3 lit=alb*light+fire*(s.z>.5?0.:1.);float hazy=1.-exp(-max(0.,t-700.)*.00030);lit=mix(lit,uTopC*1.05,hazy*.7);float gone=exp(-sig*step1);sum+=left*(1.-gone)*lit;left*=gone;t+=step1;}
        else t+=clamp(s.y*.66,unit*.55,260.);}
      gl_FragColor=vec4(sum,left);}`;
  const BLEND = `uniform sampler2D uNew,uOld;uniform vec2 uPx;uniform mat4 uInv,uWas;uniform vec3 uMove;uniform vec2 uKeep;varying vec2 vUv;void main(){vec4 n=texture2D(uNew,vUv),lo=n,hi=n,m=n;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){if(i==0&&j==0)continue;vec4 q=texture2D(uNew,vUv+vec2(float(i),float(j))*uPx);lo=min(lo,q);hi=max(hi,q);m+=q;}m/=9.;vec4 v=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(v.xyz/v.w);vec4 w=uWas*vec4(d*uKeep.y+uMove,1.);vec2 u=w.xy/w.w*.5+.5;float ok=w.w>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?uKeep.x:0.;gl_FragColor=mix(n,clamp(texture2D(uOld,u),lo,hi),ok);}`;
  // Over the big picture. The world answers here: light on everything that looks to the fire, a road of light on the water, the shadow of the crown, and the air that is pressed together where the front is.
  const LAY = `uniform sampler2D uSrc,uC,uCurl;uniform highp sampler2D depth;uniform mat4 uInv,uTo;uniform vec3 uCam,uSun;uniform vec4 uA,uB,uC4;uniform vec4 uX;uniform vec2 uLowPx;varying vec2 vUv; // uX: exposure, flash, sea level, still
    vec3 film(vec3 x){x*=uX.x;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
    vec4 soft(vec2 u){return texture2D(uC,u)*.4+(texture2D(uC,u+uLowPx*vec2(.8,.3))+texture2D(uC,u+uLowPx*vec2(-.3,.8))+texture2D(uC,u-uLowPx*vec2(.8,.3))+texture2D(uC,u-uLowPx*vec2(-.3,.8)))*.15;}
    void main(){float dd=texture2D(depth,vUv).x;vec4 v=uInv*vec4(vUv*2.-1.,dd*2.-1.,1.);vec3 to=v.xyz/v.w/${K.toFixed(1)};bool sky=dd>.99999;float t9=sky?1e5:length(to);vec4 q=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w),mid=vec3(0.,uA.x*.8,0.)-uCam;float heat=max(0.,uB.z);
      // The front is a shell of dense air. Only where you look along it does it bend what is behind it.
      float along=dot(vec3(0.)-uCam,d),b=length(uCam+d*max(along,0.)),w=8.+uB.y*.030,e=(b-uB.y)/w,k=along>0.&&t9>along*.8?e*exp(-e*e*.9)*exp(-uB.y*.0011)*(1.-uX.w*.8):0.;vec4 c0=uTo*vec4(-uCam,1.);vec2 away=vUv-(c0.xy/c0.w*.5+.5);vec2 bend=normalize(away+1e-5)*k*.030;
      float haze=heat*.0028*exp(-length((vUv-(uTo*vec4(mid,1.)).xy/(uTo*vec4(mid,1.)).w*.5-.5))*3.);bend+=(texture2D(uCurl,vUv*3.1+vec2(0.,-uB.w*.31)).rg-.5)*haze;vec2 at=clamp(vUv+bend,.001,.999);vec4 s=texture2D(uSrc,at);vec4 c=soft(at);
      vec3 fireC=mix(vec3(1.,.50,.20),vec3(1.,.93,.84),clamp(heat*1.5-.75,0.,1.));float power=heat*heat*.62+uX.y*4.5;
      if(!sky){vec3 p=uCam+to,n=normalize(cross(dFdx(to),dFdy(to)));if(dot(n,d)>0.)n=-n;vec3 L=vec3(0.,uA.x*.72+12.,0.)-p;float r=length(L);L/=r;bool sea=abs(p.y-uX.z)<.8;float lit=(sea?.25:max(0.,dot(n,L))*.95+.12)*power*120000./(r*r+90000.);
          // The shadow of the crown, soft at its edge.
          vec3 z=p+uSun*((uA.x-p.y)/max(uSun.y,.12));float sh=smoothstep(uA.y+uA.z*1.1,uA.y*.55,length(z.xz-vec2(.92,.38)*uC4.y*uB.w))*(1.-heat*.6);s.rgb*=1.-sh*.46*smoothstep(3.,9.,uB.w);
          s.rgb=s.rgb*(1.+lit*fireC)+fireC*lit*.022;
          if(sea){vec2 g=texture2D(uCurl,p.xz/vec2(12.,12.)+uB.w*.05).rg+texture2D(uCurl,p.zx/3.7-uB.w*.08).rg-1.;vec3 up=normalize(vec3(g.x*.16,1.,g.y*.16)),R=reflect(d,up);float graze=pow(1.-max(0.,dot(-d,up)),3.);s.rgb+=fireC*pow(max(0.,dot(R,normalize(vec3(0.,uA.x*.8,0.)-p))),26.)*min(power,2.4)*(.25+graze)*.75;vec4 m=uTo*vec4(R*1400.+to,1.);vec2 u=m.xy/m.w*.5+.5;float in3=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(1.,.88,u.y)*smoothstep(0.,.05,u.y);if(m.w>0.&&in3>0.){vec4 z2=texture2D(uC,u);s.rgb=mix(s.rgb,film(z2.rgb/max(1.-z2.a,.001)),(1.-z2.a)*(.04+.60*graze)*in3);}}
          s.rgb=mix(s.rgb,vec3(dot(s.rgb,vec3(.33)))*vec3(1.02,.96,.86),uC4.x*.30);}
      else{float l=max(0.,dot(d,normalize(mid)));s.rgb*=1.+power*fireC*(pow(l,6.)*.42+.05)*(1.-uX.w*.4);s.rgb+=fireC*pow(l,40.)*heat*heat*.10;}
      s.rgb*=1.-uC4.x*${CONFIG.gloom.toFixed(2)};float a=c.a;vec3 l=film(c.rgb/max(1.-a,.001));s.rgb=s.rgb*a+l*(1.-a);
      // Streaks of light through the holes, seen in the dust.
      gl_FragColor=vec4(s.rgb,1.);}`;

  const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', sheet = (uniforms, fragmentShader) => { const o = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: VERT, fragmentShader, extensions: { derivatives: true } }); o.userData.level = true; return o; }, half = (w, h) => { const t = new T.WebGLRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType, depthBuffer: false, stencilBuffer: false }); t.texture.generateMipmaps = false; return t; };
  function build() { const X = CL?.boxes?.(); if (V || !X) return !!V; const S = { uN3: { value: X.N3 }, uD3: { value: X.D3 }, uCurl: { value: X.CURL }, uA: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uC4: { value: new T.Vector4() }, uSun: { value: new T.Vector3(0, 1, 0) }, depth: { value: null }, uInv: { value: new T.Matrix4() }, uCam: { value: new T.Vector3() } };
    const march = sheet({ ...S, uSunC: { value: new T.Vector3() }, uTopC: { value: new T.Vector3() }, uLowC: { value: new T.Vector3() }, uGo: { value: new T.Vector4(80, 5, 0, 3) } }, MARCH), blend = sheet({ uNew: { value: null }, uOld: { value: null }, uPx: { value: new T.Vector2() }, uInv: S.uInv, uWas: { value: new T.Matrix4() }, uMove: { value: new T.Vector3() }, uKeep: { value: new T.Vector2(.8, 800) } }, BLEND), lay = sheet({ ...S, uSrc: { value: null }, uC: { value: null }, uTo: { value: new T.Matrix4() }, uX: { value: new T.Vector4(1, 0, 0, 0) }, uLowPx: blend.uniforms.uPx }, LAY);
    V = { S, march, blend, lay, a: null, b: null, c: null, full: null, w: 0, h: 0, n: 0, was: new T.Matrix4(), cam: new T.Vector3(), ok: false }; return true; }
  const TMP = new T.Vector3(), M = new T.Matrix4(), back = v => -Math.log(Math.max(.02, 1 - Math.min(.94, Math.max(.004, v) ** 2.2))) / 1.28;
  // Called by slimo-graphics.js after the sky. go: the same as for the clouds.
  function pass(go) {
    if (!on || Q <= 0 || !go.floatOk || !build()) return null; const lite = go.coarse || go.quality < 2, part = go.coarse ? 2.7 : lite ? 2.3 : 1.85, w = Math.max(64, Math.round(go.size.x / part)), h = Math.max(36, Math.round(go.size.y / part)); if (V.w !== w || V.h !== h) { for (const t of [V.a, V.b, V.c]) t?.dispose(); V.a = half(w, h); V.b = half(w, h); V.c = half(w, h); V.w = w; V.h = h; V.ok = false; }
    if (!V.full || V.full.width !== go.size.x || V.full.height !== go.size.y) { V.full?.dispose(); V.full = new T.WebGLRenderTarget(go.size.x, go.size.y, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }); V.full.texture.generateMipmaps = false; V.full.texture.encoding = T.sRGBEncoding; }
    const f = at(Q), c = go.camera, S = V.S, n = globalThis.SlimoSunlight.now, p = go.pal; S.uA.value.set(f.top, f.R, f.r, f.stem); S.uB.value.set(f.base, f.shock, Math.max(0, f.heat), Q); S.uC4.value.set(f.late, CONFIG.wind, 1, go.night); M.copy(c.matrixWorld).setPosition(0, 0, 0).multiply(c.projectionMatrixInverse); S.uInv.value.copy(M); S.uCam.value.copy(c.position); S.uCam.value.y += go.base - spot.y; S.uCam.value.x -= spot.x; S.uCam.value.z -= spot.z; S.uCam.value.multiplyScalar(1 / K); S.depth.value = go.depth;
    S.uSun.value.set(...go.look).normalize(); if (S.uSun.value.y < .2) { S.uSun.value.y = .2; S.uSun.value.normalize(); } const l = p.light.map(back), s = p.shade.map(back), U = V.march.uniforms; U.uSunC.value.set(...l.map(v => v * 1.02 * CONFIG.sun)); U.uTopC.value.set(...s.map(v => v * .62)); U.uLowC.value.set(s[0] * .30, s[1] * .25, s[2] * .22); V.n = (V.n + 1) % 64; U.uGo.value.set(go.coarse ? 46 : lite ? 58 : 88, go.coarse ? 3 : lite ? 4 : 5, settings.reduced ? 0 : V.n, go.coarse ? 6 : 4); V.blend.uniforms.uPx.value.set(1 / w, 1 / h); void n;
    go.run(V.march, V.c); const B = V.blend.uniforms; B.uNew.value = V.c.texture; B.uOld.value = V.b.texture; B.uWas.value.copy(V.was); B.uMove.value.copy(S.uCam.value).sub(V.cam); const turn = V.dir ? V.dir.distanceTo(c.getWorldDirection(TMP)) : 2; (V.dir ||= new T.Vector3()).copy(c.getWorldDirection(TMP)); const jump = B.uMove.value.length() > 25 || turn > .25; B.uKeep.value.set(V.ok && !jump ? Q < 1.5 ? .45 : .78 : 0, Math.max(80, S.uCam.value.length() * .9)); go.run(V.blend, V.a); { const t = V.a; V.a = V.b; V.b = t; } V.was.copy(c.matrixWorld).setPosition(0, 0, 0).invert().premultiply(c.projectionMatrix); V.cam.copy(S.uCam.value); V.ok = true;
    const Y = V.lay.uniforms; Y.uSrc.value = go.scene; Y.uC.value = V.b.texture; Y.uTo.value.copy(V.was); Y.uX.value.set((.82 - .36 * soft((Q - .3) / .7) * (1 - soft((Q - 2.6) / 4))) * (1 - f.late * .12), f.flash * (settings.reduced ? .25 : 1), (globalThis.SlimoIsles.SEA - spot.y) / K, settings.reduced ? 1 : 0); go.run(V.lay, V.full); return V.full.texture;
  }

  // ------------------------------------------------------------ how it is used. ready(): early, while something else is in the picture.
  let floats = null; const strong = () => { if (floats === null) { const g = renderer.getContext(); floats = !!renderer.capabilities.isWebGL2 && !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); } return floats && settings.quality > 0 && !!CL?.boxes?.(); };
  function ready() { if (settings.quality > 0) CL?.load?.(); if (strong()) build(); else if (!m) makeLow(); }
  function frame(q, x = 0, z = 0) { Q = q; spot.set(x, Math.max(H.at(x, z + 24), globalThis.SlimoIsles.SEA + 2), z); // The land under it goes down, the cloud does not.
    on = strong() && build(); if (on) { if (m) m.visible = false; return; } if (!m) makeLow(); m.visible = q > .05; const k = q * .42; u.uQ.value = k; u.uSoft.value = settings.reduced ? 1 : 0; u.uC.value.set(x, spot.y - H.frame[2], z); m.scale.setScalar(1); m.position.copy(u.uC.value); }
  function hide() { on = false; if (m) m.visible = false; }
  function free() { on = false; if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m = u = null; } if (V) { for (const t of [V.a, V.b, V.c, V.full]) t?.dispose(); for (const o of [V.march, V.blend, V.lay]) o.dispose(); V = null; } quiet(); }

  // ------------------------------------------------------------ what you hear: first nothing. Then the front is there, and everything at once; then it rolls for a long time.
  let sound = null; function boom(power = 1) {
    const c = typeof audio !== 'undefined' && audio?.ctx; if (!c || c.state !== 'running' || sound) return; const t = c.currentTime, out = c.createDynamicsCompressor(), g = c.createGain(); out.threshold.value = -14; out.ratio.value = 9; out.attack.value = .004; out.release.value = .4; g.gain.value = power; out.connect(g).connect(audio.effects); const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .13; d[i] = b * 1.6 + (Math.random() * 2 - 1) * .10; } const all = [];
    const noise = (at, long, f0, f1, v, rise = .01) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), e = c.createGain(); s.buffer = n; s.loop = true; s.playbackRate.value = .7 + Math.random() * .5; k.type = 'lowpass'; k.frequency.setValueAtTime(f0, t + at); k.frequency.exponentialRampToValueAtTime(f1, t + at + long); e.gain.setValueAtTime(.0001, t + at); e.gain.exponentialRampToValueAtTime(v, t + at + rise); e.gain.exponentialRampToValueAtTime(.0004, t + at + long); s.connect(k).connect(e).connect(out); s.start(t + at, Math.random() * 3); s.stop(t + at + long + .05); all.push(s); };
    const low = (at, f0, f1, long, v) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + long); e.gain.setValueAtTime(.0001, t + at); e.gain.exponentialRampToValueAtTime(v, t + at + .02); e.gain.exponentialRampToValueAtTime(.0004, t + at + long); o.connect(e).connect(out); o.start(t + at); o.stop(t + at + long + .05); all.push(o); };
    noise(0, .9, 9000, 500, 1.1, .004); low(0, 74, 21, 3.4, 1.0); low(.07, 47, 24, 6, .8); noise(.05, 7, 900, 90, 1.0, .05); noise(.4, 20, 260, 60, .85, 1.2); noise(1.2, 9, 1500, 300, .16, 1.6); for (const [a, v] of [[1.5, .5], [2.7, .36], [4.6, .28], [6.9, .2], [9.8, .15]]) { noise(a, 3.6, 420, 70, v, .10); low(a, 52, 26, 2.6, v * .7); } for (let i = 0; i < 9; i++) noise(1 + i * .5 + Math.random() * .4, .16, 5200, 900, .05, .004); sound = { g, all };
  }
  function quiet() { if (!sound) return; const s = sound; sound = null; const c = audio.ctx; s.g.gain.setTargetAtTime(0, c.currentTime, .5); setTimeout(() => { for (const q of s.all) try { q.stop(); } catch { /* Already still. */ } s.g.disconnect(); }, 2600); }
  // When the front reaches somebody who stands that far away.
  const reach = far => ((far / K - 40) / CONFIG.shock) ** (1 / .94);
  return { CONFIG, at, ready, frame, hide, free, pass, boom, quiet, reach, get on() { return on; } };
})();
