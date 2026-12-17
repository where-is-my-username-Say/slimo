import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function harness(supported=true){
 const c=vm.createContext({console,performance});for(const f of ['three-r128.min.js','slimo-sunlight.js'])vm.runInContext(readFileSync(new URL('./'+f,import.meta.url),'utf8'),c);
 c.supported=supported;vm.runInContext(`const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.13,720),sun=new T.DirectionalLight(0xffffff,1);scene.add(sun);camera.updateMatrixWorld();sun.shadow.map={texture:new T.Texture()};
 const calls=[],renderer={capabilities:{isWebGL2:supported},extensions:{has:()=>supported},shadowMap:{needsUpdate:false},autoClear:false,target:null,width:1280,height:720,
 getDrawingBufferSize(out){return out.set(this.width,this.height);},getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},render(s,c){calls.push({scene:s,target:this.target,material:s.children.find(x=>x.isMesh)?.material});}};
 const light=SlimoSunlight.create(T,renderer,scene,camera,sun);const options={meadow:true,player:{x:101,z:-51},sunOffset:new T.Vector3(-31,49,-27),quality:1,reduced:false};`,c);return {run:s=>vm.runInContext(s,c),c};
}
const FACE="camera.lookAt(-36,41,-31.4);camera.updateMatrixWorld();light.follow(options);const depth=new T.Texture();";
test('the sun rays read the drawn depth and use two small pictures: quarter size and 16 samples, or half size and 32',()=>{
 const {run}=harness();run(FACE+'var out=light.trace(depth,false)');assert.equal(run('calls.length'),2);assert.equal(run('calls[0].target.width'),320);assert.equal(run('calls[0].target.height'),180);assert.equal(run('calls[0].material.uniforms.tDepth.value===depth'),true);
 assert.equal(run('calls[1].material.uniforms.tOcclusion.value===calls[0].target.texture'),true);assert.equal(run('out===calls[1].target.texture'),true);assert.equal(run('calls[1].material.uniforms.uSamples.value'),16);
 for(const u of ['tOcclusion','uSunPos','uExposure','uDecay','uDensity','uWeight','uLightColor','uIntensity'])assert.ok(run(`'${u}' in calls[1].material.uniforms`),u);
 run('light.trace(depth,true)');assert.equal(run('calls[3].target.width'),640);assert.equal(run('calls[3].material.uniforms.uSamples.value'),32);assert.equal(run('renderer.target'),null);
 assert.ok(Math.abs(run('sun.target.position.x')-100)<.1);assert.ok(Math.abs(run('sun.position.x-sun.target.position.x')+31)<1e-6);
});
test('the rays are strongest towards the sun and cost nothing with the sun behind you',()=>{
 const {run}=harness();run(FACE+'var to=light.aim()');assert.ok(run('to.power')>.95);assert.ok(Math.abs(run('to.x')-.5)<.15&&Math.abs(run('to.y')-.5)<.2);
 run('camera.lookAt(36,-41,31.4);camera.updateMatrixWorld();var none=light.trace(depth,true)');assert.equal(run('none'),null);assert.equal(run('calls.length'),0);
 let last=2;for(const a of [0,.5,1,1.5,2,3]){const v=run(`SlimoSunlight.facing({x:Math.sin(${a}),y:0,z:Math.cos(${a})},{x:0,y:0,z:1})`);assert.ok(v<=last);last=v;}assert.equal(last,0);
});
test('rays are gold at noon, amber at dusk and silver at night',()=>{
 const {run}=harness();const tone=(night,warm)=>{run(`SlimoSunlight.now.night=${night};SlimoSunlight.now.warm=${warm};var c=SlimoSunlight.tint(new T.Color(1,1,1),T)`);return run('[c.r,c.g,c.b]');};const noon=tone(0,0),dusk=tone(0,1),moon=tone(1,0);
 assert.ok(noon[0]>noon[2]&&noon[1]>.8);assert.ok(dusk[1]/dusk[0]<noon[1]/noon[0]);assert.ok(moon[2]>moon[0]&&moon[2]<noon[0]);
});
test('low quality draws plainly, resizing and switching off free both pictures',()=>{
 const {run}=harness();run(FACE+'light.trace(depth,false);let gone=0;for(const t of light.targets)t.addEventListener("dispose",()=>gone++);renderer.width=800;light.trace(depth,false)');assert.equal(run('gone'),2);assert.equal(run('light.targets.length'),2);
 run('for(const t of light.targets)t.addEventListener("dispose",()=>gone++);const was=calls.length;options.quality=0;light.render(options)');assert.equal(run('gone'),4);assert.equal(run('light.targets.length'),0);assert.equal(run('calls.length-was'),1);
 run('options.meadow=false;light.render(options)');assert.equal(run('sun.target.position.length()'),0);run('light.dispose();const n=calls.length;light.render(options);light.trace(depth,true)');assert.equal(run('calls.length-n'),0);
 const off=harness(false);off.run(FACE);assert.equal(off.run('light.trace(depth,true)'),null);
});
test('no fake light beams are left in the scene',()=>{const trees=readFileSync(new URL('./slimo-trees.js',import.meta.url),'utf8');assert.doesNotMatch(trees,/aBeam|beams/);});
