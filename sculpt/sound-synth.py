import subprocess,json,numpy as np
from scipy.signal import resample_poly
js="const fs=require('fs'),vm=require('vm');const c=vm.createContext({Float32Array,Map,Math,Object});vm.runInContext(fs.readFileSync('/home/claude/slimo/slimo-audio-synth.js','utf8')+';globalThis.S=SlimoAudioSynth',c);const ctx={createBuffer:(n,l,r)=>{const d=new Float32Array(l);return{getChannelData:()=>d}}};console.log(JSON.stringify([...c.S.createBuffers(ctx,['chirp']).get('chirp').getChannelData(0)]))"
old={'chirp':resample_poly(np.array(json.loads(subprocess.run(['node','-e',js],capture_output=True,text=True).stdout)),640,441)}
