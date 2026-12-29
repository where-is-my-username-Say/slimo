'use strict';

// Sun rays as a camera sees them. First a small picture in which only the open sky near the sun is bright and everything
// solid is black. Then that light is smeared away from the sun, so every crown, tower and ridge cuts its own dark gap.
// The black shapes come from the depth the game has just drawn. Drawing the world a second time in plain black would give
// the same picture for several hundred more draw calls. Dust, wind lines and other effects never write depth, and leaves
// count with their real outline. There are no light-beam meshes anywhere.
globalThis.SlimoSunlight=(()=>{
  const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  // How strong the rays are for a view direction: full when you look towards the sun, nothing with the sun behind you.
  const facing=(forward,sunward)=>smooth(.02,.62,forward.x*sunward.x+forward.y*sunward.y+forward.z*sunward.z);
  function create(T,renderer,scene,camera,sun) {
    const supported=renderer.capabilities.isWebGL2||renderer.extensions.has('WEBGL_depth_texture');
    const size=new T.Vector2(),focus=new T.Vector3(),spot=new T.Vector3(),look=new T.Vector3(),side=new T.Vector3(),rise=new T.Vector3(),direction=new T.Vector3();
    const quadScene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;quadScene.add(quad);
    if(!sun.target.parent)scene.add(sun.target);
    let occlusion=null,scattered=null,wasMeadow=false,disposed=false;
    const vertex='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms,vertexShader:vertex,fragmentShader});
    const occlude=pass({tDepth:{value:null},uSunPos:{value:new T.Vector2()},uAspect:{value:1},uFar:{value:.999}},`
      varying vec2 vUv;uniform highp sampler2D tDepth;uniform vec2 uSunPos;uniform float uAspect,uFar;
      void main(){
        float sky=step(uFar,texture2D(tDepth,vUv).x);vec2 d=(vUv-uSunPos)*vec2(uAspect,1.);float far=length(d);
        // The disc of the sun, its glare, and a little light from the rest of the sky.
        gl_FragColor=vec4(vec3(sky*min(1.,smoothstep(.085,.06,far)+.62*exp(-far*1.7)+.16)),1.);
      }
    `);
    const scatter=pass({tOcclusion:{value:null},uSunPos:{value:new T.Vector2()},uExposure:{value:1.35},uDecay:{value:.955},uDensity:{value:.96},uWeight:{value:1},uLightColor:{value:new T.Color()},uIntensity:{value:0},uSamples:{value:16}},`
      varying vec2 vUv;uniform sampler2D tOcclusion;uniform vec2 uSunPos;uniform vec3 uLightColor;
      uniform float uExposure,uDecay,uDensity,uWeight,uIntensity;uniform int uSamples;
      void main(){
        vec2 go=uSunPos-vUv;
        // Stop where the picture ends. Nothing is known about what hides the sun beyond it.
        vec2 room=vec2(go.x>0.?1.-vUv.x:vUv.x,go.y>0.?1.-vUv.y:vUv.y)/max(abs(go),vec2(.0001));float most=min(1.,min(room.x,room.y));
        // Sixteen even offsets in every 4 by 4 block: the picture pass averages exactly such a block, so no bands and no grain.
        vec2 cell=mod(floor(gl_FragCoord.xy),4.),fine=mod(cell,2.),wide=floor(cell*.5);float jitter=(4.*(2.*wide.x+3.*wide.y-4.*wide.x*wide.y)+2.*fine.x+3.*fine.y-4.*fine.x*fine.y+.5)/16.;
        vec2 pace=go*most*uDensity/float(uSamples),at=vUv+pace*jitter;float decay=pow(uDecay,32./float(uSamples)),keep=1.,light=0.,total=0.;
        for(int i=0;i<32;i++){if(i>=uSamples)break;light+=texture2D(tOcclusion,at).r*keep;total+=keep;keep*=decay;at+=pace;}
        // This small picture does not ask what is sky: the last pass does, with the sharp depth. Asked here, light ran out over every edge in blocks.
        light=light/total*uWeight;light=smoothstep(.02,.62,light)*light;
        gl_FragColor=vec4(sqrt(max(uLightColor*(light*uExposure*uIntensity),vec3(0.))),1.);
      }
    `);
    const target=(w,h)=>{const t=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false});t.texture.generateMipmaps=false;return t;};
    function release(){occlusion?.dispose();scattered?.dispose();occlusion=scattered=null;}
    function follow({meadow,player,sunOffset}){
      if(meadow){if(typeof SlimoShadows==='object'&&SlimoShadows.from)sunOffset=SlimoShadows.from(sunOffset);
        // Moves in steps of 4, each a whole number of shadow pixels, so shadow edges never crawl while you walk.
        focus.set(Math.round(player.x/4)*4,0,Math.round(player.z/4)*4);const lens=sun.shadow.camera,wide=lens.right-lens.left,tall=lens.top-lens.bottom;
        look.copy(sunOffset).normalize();side.set(look.z,0,-look.x).normalize();rise.crossVectors(look,side);
        const stepX=wide/sun.shadow.mapSize.x,stepY=tall/sun.shadow.mapSize.y,u=focus.dot(side),v=focus.dot(rise);focus.addScaledVector(side,Math.round(u/stepX)*stepX-u).addScaledVector(rise,Math.round(v/stepY)*stepY-v);
        if(typeof SlimoShadows==='object'){const at=SlimoShadows.step(focus,sunOffset);if(at!==focus)focus.copy(at);}
        if(!sun.target.position.equals(focus))renderer.shadowMap.needsUpdate=true;
        sun.target.position.copy(focus);sun.position.copy(sunOffset).add(focus);sun.target.updateMatrixWorld();
      }else if(wasMeadow){sun.target.position.set(0,0,0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;}
      wasMeadow=meadow;
    }
    // Where the sun is on the screen, and how strong its rays are from here.
    function aim(){
      if(wasMeadow)direction.set(...now.look);else direction.copy(sun.position).sub(sun.target.position).normalize();camera.getWorldDirection(look);const power=facing(look,direction);
      spot.copy(direction).multiplyScalar(300).add(camera.position).project(camera);const x=spot.x*.5+.5,y=spot.y*.5+.5,off=Math.max(0,-x,x-1)*.8+Math.max(0,-y,y-1)*.22;
      return {x,y,power:power*(1-smooth(.35,1.1,off))};
    }
    // Returns the light to add, or null when there is nothing to see. Values are square roots, so 8 bits are enough.
    // high: half size and 32 samples, otherwise quarter size and 16. Both pictures are kept from frame to frame.
    function trace(depth,high){
      if(disposed||!supported)return null;const at=aim();if(at.power<.01)return null;
      renderer.getDrawingBufferSize(size).multiplyScalar(typeof SlimoGraphics==="object"&&SlimoGraphics.scale||1);const part=high?.5:.25,w=Math.max(1,Math.ceil(size.x*part)),h=Math.max(1,Math.ceil(size.y*part));
      if(!occlusion||occlusion.width!==w||occlusion.height!==h){release();occlusion=target(w,h);scattered=target(w,h);}
      const prior=renderer.getRenderTarget(),o=occlude.uniforms,u=scatter.uniforms,f=camera.far,n=camera.near;
      o.tDepth.value=depth;o.uSunPos.value.set(at.x,at.y);o.uAspect.value=camera.aspect;o.uFar.value=f/(f-n)*(1-n/230); // Further than 230 m is sky.
      u.tOcclusion.value=occlusion.texture;u.uSunPos.value.set(at.x,at.y);u.uSamples.value=high?32:16;u.uIntensity.value=at.power;u.uLightColor.value.copy(sun.color).multiplyScalar(sun.intensity);tint(u.uLightColor.value,T);
      quad.material=occlude;renderer.setRenderTarget(occlusion);renderer.render(quadScene,quadCamera);
      quad.material=scatter;renderer.setRenderTarget(scattered);renderer.render(quadScene,quadCamera);
      renderer.setRenderTarget(prior);return scattered.texture;
    }
    // The plain way, without any picture passes.
    function render(options){if(disposed)return;follow(options);if(options.quality===0)release();renderer.render(scene,camera);}
    return {render,follow,trace,aim,release,get supported(){return supported;},get targets(){return occlusion?[occlusion,scattered]:[];},dispose(){disposed=true;release();quad.geometry.dispose();occlude.dispose();scatter.dispose();}};
  }
  // The hours and their colours: slimo-day.js. The sun really moves, in small steps, so the shadows are drawn anew only now and then and in parts.
  const D=globalThis.SlimoDay,DAY=D?.DAY||1800000;
  function daylight(ms){const h=D?D.hour(ms):12;return {t:(ms%DAY+DAY)%DAY/DAY,h,night:D?D.night(h):0,warm:D?D.warm(h):0};}
  const HOME=[-.5716,.6509,-.4985],now={night:0,warm:0,pal:null,look:HOME.slice(),h:12};let base=null,tones=null;
  // Rays are pale gold at noon, amber in the evening and morning, and faint silver under the moon.
  function tint(out,T){tones||=[new T.Color(1,.9,.62),new T.Color(1,.56,.24),new T.Color(.42,.56,.9)];const power=Math.max(out.r,out.g,out.b);return out.copy(tones[0]).lerp(tones[1],now.warm).lerp(tones[2],now.night).multiplyScalar(power*(1+now.warm*.35-now.night*.35));}
  // How the light and the air change in each land: sun, sky, fog.
  const LAND={meadow:[[1.02,1,.94],[1,1,1],0xa4bd98],hollow:[[.90,1,.82],[.84,1,.80],0x86a582],lake:[[.80,.83,.90],[.66,.74,.88],0xb4d0e6],ruins:[[1.10,.96,.82],[1.04,.96,.88],0xdcb08c],crystals:[[1.02,.92,1.10],[.98,.90,1.14],0xb6a2dc],obsidian:[[1.10,.86,.72],[1.02,.88,.82],0xb08478],candy:[[1.06,1.0,1.0],[1.02,.98,1.04],0xffd0dc],carnival:[[.80,.70,.98],[.74,.70,1.06],0x6a5a8c],clock:[[1.10,1.0,.86],[1.02,.98,.94],0xd0b49a],sky:[[1.06,1.03,1.0],[.98,1.04,1.12],0xbfe2ff],dark:[[1.02,.92,1.0],[.86,.88,1.0],0x5a5674],coral:[[1.04,1.02,.98],[.98,1.02,1.06],0xa8dfe0],desert:[[1.12,1.0,.84],[1.04,.98,.92],0xe8cfa0],sea:[[1.02,1.01,1],[1,1.02,1.06],0xa8cfe0]},air={sun:[1,1,1],sky:[1,1,1],fog:null,on:0};
  function breathe(place,sun,sky,fog,dome,night,cloud,T){
    const id=place?.id||'meadow',L=LAND[id]||LAND.meadow,k=.1;air.fog||=new T.Color(LAND.meadow[2]);air.on+=((place?.deep||0)-air.on)*k;for(let i=0;i<3;i++){air.sun[i]+=(L[0][i]-air.sun[i])*k;air.sky[i]+=(L[1][i]-air.sky[i])*k;}air.fog.lerp((air.ink||=new T.Color()).set(L[2]),k);
    const m=(c,v)=>{c.r*=1+(v[0]-1)*air.on;c.g*=1+(v[1]-1)*air.on;c.b*=1+(v[2]-1)*air.on;};m(sun,air.sun);m(sky,air.sky);fog.lerp(air.fog,air.on*.4*(1-night*.8));
    const gloom=globalThis.SlimoCinema?.on?0:globalThis.SlimoStoryUI?.gloom||0;if(gloom>.01){const ink=air.gloom||=new T.Color(0x6f5aa0);sun.lerp(ink,gloom*.26);sky.lerp(ink,gloom*.2);fog.lerp(ink,gloom*.34*(1-night*.8));} // Nobody has freed this land yet.
    const wall=(globalThis.SlimoFarroadUI?.gloom||0)/.62;if(wall>.01){const lead=new T.Color(0x222d36).multiplyScalar(1-night*.7);sun.lerp(new T.Color(0x9fb0bc),wall*.5);sky.lerp(new T.Color(0x7d909e),wall*.5);fog.lerp(lead,wall*.86);} // In front of the storm the air is lead.
    if(cloud>0){const gray=new T.Color(0x93a3ad).multiplyScalar(1-night*.75);sun.lerp(new T.Color(0xcfdcea),cloud*.7*(1-night*.6));sky.lerp(new T.Color(0xb4c4d6),cloud*.5*(1-night));fog.lerp(gray,cloud*.62);}
    if(dome.uniforms.land){dome.uniforms.land.value.copy(air.fog);dome.uniforms.landOn.value=air.on*(1-night*.8)*(1-cloud*.7);}
  }
  function paint({sun,hemisphere,rim,fog,sky,renderer},ms,live=true,place=null,cloud=0){
    const T=globalThis.THREE,c=n=>new T.Color(n);base||={sun:sun.color.clone(),sky:hemisphere.color.clone(),ground:hemisphere.groundColor.clone(),fog:fog.color.clone(),nightSun:c(0x8fa8ff),nightSky:c(0x7f93d8),nightGround:c(0x2c3a5c),nightFog:c(0x26375c),warmSun:c(0xffa05a),warmSky:c(0xe8b8b0),warmFog:c(0xc99a86)};
    const own=globalThis.SlimoHome?.light||(live?globalThis.SlimoCinema?.light||null:{night:0,warm:0}),real=own||daylight(ms);let {night,warm}=real;const n0=night;now.real=!own;now.h=own?12:real.h;{const k=Math.max(globalThis.SlimoPathsUI?.dark||0,globalThis.SlimoBigWave?.dark||0,globalThis.SlimoMaestroUI?.dark||0);if(k)night=Math.max(night,k*.9);}{const at=typeof place==='string'?place:place?.id;air.eve=(air.eve||0)+((at==='carnival'?1:at==='dark'?.72:0)-(air.eve||0))*.03;air.out=(air.out||0)+((at==='carnival'&&globalThis.SlimoCarnival?.dark(globalThis.SlimoSea?.state.clock||0)===1?1:0)-(air.out||0))*.05;if(air.eve>.004&&!globalThis.SlimoCinema?.light){night=Math.max(night,(.60+.36*air.out)*air.eve);warm=Math.max(warm,.62*air.eve*(1-night*.2));}} /* Over the Haunted Carnival it is always evening. */const mix=(out,day,w,n)=>out.copy(day).lerp(w,warm*.75).lerp(n,night);now.night=night;now.warm=warm;
    if(D){let p=own?D.blend(D.blend(D.at(12),D.at(17.6),warm),D.at(23),night):D.at(real.h);if(!own&&night>n0+.001)p=D.blend(p,D.at(23.5),(night-n0)/Math.max(.001,1-n0));if(air.eve>.01&&!own)p=D.blend(p,D.at(19.1),Math.min(1,air.eve));now.pal=p;now.strong=own?1-night*.45:D.strength(real.h);const look=own?HOME:D.byMoon(real.h)?D.up(D.moonAt(real.h),.03):D.sunAt(real.h),lamp=own?HOME:D.lamp(real.h);now.look=look;now.sun=own?(night>.5?[-HOME[0],-HOME[1],-HOME[2]]:HOME):D.sunAt(real.h);now.moon=own?HOME:D.moonAt(real.h);
      if(typeof meadowSun!=='undefined'){const long=62.98,step=matchMedia('(pointer:coarse)').matches?.045:.021,dot=(meadowSun.x*lamp[0]+meadowSun.y*lamp[1]+meadowSun.z*lamp[2])/meadowSun.length();if(dot<Math.cos(step))meadowSun.set(lamp[0]*long,lamp[1]*long,lamp[2]*long);}}
    const tone=(c,k)=>{const m=Math.max(...c,.001);return c.map(v=>1+(v/m-1)*k);},times=(c,v)=>{c.r*=v[0];c.g*=v[1];c.b*=v[2];};
    if(now.pal){sun.color.copy(base.sun).lerp(base.nightSun,night);times(sun.color,tone(now.pal.sun,.82*(1-night)));hemisphere.color.copy(base.sky);const q=now.pal,m=q.top.map((v,i)=>v*.45+q.low[i]*.55);times(hemisphere.color,tone(m,.55*(1-night)));hemisphere.color.lerp(base.nightSky,night);}else{mix(sun.color,base.sun,base.warmSun,base.nightSun);mix(hemisphere.color,base.sky,base.warmSky,base.nightSky);}mix(hemisphere.groundColor,base.ground,base.ground,base.nightGround);mix(fog.color,base.fog,base.warmFog,base.nightFog);
    // The day values are the ones slimo-graphics.js sets for the meadow.
    {const k=globalThis.SlimoRuins?.sick||0;if(k>.004){air.sick||=new T.Color(0x8c8560);fog.color.lerp(air.sick,k*.75*(1-night*.8));sun.color.lerp(air.sun9||=new T.Color(0xd8b878),k*.55).multiplyScalar(1-k*.34);hemisphere.color.lerp(air.sick,k*.5).multiplyScalar(1-k*.22);}}breathe(live?place:null,sun.color,hemisphere.color,fog.color,sky,night,cloud,T);sun.baseFog||=fog.density;{const q=globalThis.SlimoSea?.storm.value||0;const w=globalThis.SlimoSea?.big.value||0;fog.density=sun.baseFog*(1+cloud*.5+q*4.2+w*.9+(globalThis.SlimoRuins?.sick||0)*2.6)*(globalThis.SlimoJetUI?.thin||1)*(globalThis.SlimoFarroadUI?.clear||1)*(globalThis.SlimoFarzoneUI?.clear||1)*(globalThis.SlimoOrbit?.clear||1)*(globalThis.SlimoTaleFilms?.clear?.()||1);if(w>.01){sun.color.multiplyScalar(1-w*.52*(1-night*.6));hemisphere.color.lerp(air.wet||=new T.Color(0x8fa0ae),w*.45*(1-night)).multiplyScalar(1-w*.24*(1-night));} /* Under storm clouds there is hardly any sun, on the land as on the sea. */if(w>.01)fog.color.lerp(air.gale||=new T.Color(0x46525f),Math.min(.94,w*1.4)*(1-night*.7));const u=globalThis.SlimoSea?.state.under||0,k=globalThis.SlimoSea?.state.murk||0;if(u>.001){air.deep||=new T.Color();air.deep.setRGB(.045,.36,.50).multiplyScalar((1-night*.62)*(1-k*.93));fog.color.lerp(air.deep,u);fog.density+=(.0165+k*.03-fog.density)*u;}if(q>.01)fog.color.lerp(air.dust||=new T.Color(0xd9a868),q*.8*(1-night*.7));}
    // What is far away fades into the sky right behind it: the painted colour of the land is only a hint in it, except in dust and under water.
    {const v=sky.uniforms,get=k=>v[k]?.value||0,L=v.land?.value,q=Math.min(1,(globalThis.SlimoSea?.storm.value||0)),deep=globalThis.SlimoSea?.state.under||0,A=globalThis.SlimoAir,at={storm:get('storm'),gale:get('gale'),land:L?[L.r,L.g,L.b]:[.6,.7,.7],landOn:get('landOn'),warm,night,day:now.pal};if(A){const low=A.sky(at,false),k=Math.max((globalThis.SlimoRuins?.sick||0)*.9,.30*(1-at.gale),q*.85,deep);now.low=low.map((n,i)=>n+([fog.color.r,fog.color.g,fog.color.b][i]-n)*k);now.high=A.sky(at,true);fog.color.setRGB(...now.low);if(v.air)v.air.value.copy(fog.color);}}
    sun.intensity=1.4336*(now.pal?now.strong:1-night*.45)*(1-cloud*.62)*(1-(globalThis.SlimoWeather?.now?.rain||0)*.35);hemisphere.intensity=.7052*(1+cloud*.16)*(now.pal?1-.16*warm*(1-night):1)*(1-(globalThis.SlimoWeather?.now?.rain||0)*.14)*(1-(globalThis.SlimoSea?.big.value||0)*.38)*(1+(globalThis.SlimoSea?.flash.value||0)*1.1);{const S=globalThis.SlimoSea?.state,u=S?.under||0,k=S?.murk||0;if(u>.001){sun.color.lerp(air.blue||=new T.Color(.62,.95,1),u*.6);hemisphere.color.lerp(air.blue,u*.5);hemisphere.groundColor.lerp(air.blue,u*.3);sun.intensity*=1-u*(.12+k*.8);hemisphere.intensity*=1+u*(.28-k*1.05);}}rim.intensity=.231;renderer.toneMappingExposure=.73-.04*warm-.35*night;
    sky.uniforms.night.value=night;sky.uniforms.warm.value=warm;if(now.pal&&sky.uniforms.dOn){const u=sky.uniforms,q=now.pal;u.dOn.value=1;u.dTop.value.setRGB(...q.top);u.dLow.value.setRGB(...q.low);u.dSun.value.setRGB(...q.sun);u.dDir.value.set(...now.sun);u.dMoon.value.set(...now.moon);}
  }
  return Object.freeze({create,daylight,paint,tint,facing,now,DAY});
})();
