# Puts one new cue into sounds.bin and leaves every other sound as it is, byte for byte. python3 add-sound.py cheep
import json,os,re,struct,sys,tempfile
here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here); want=sys.argv[1]; game=os.path.join(here,'..','sounds.bin'); src=open(os.path.join(here,'make-sounds.py')).read(); real=open(os.path.join(here,'sound-real.py')).read()
head=src[:src.index("\ncue('")]; main=src[src.index("if __name__=='__main__':"):]; line=next(l for l in real.split('\n') if l.startswith("cue('%s'"%want)); tools=real[:real.index("# hits")]
work=tempfile.mkdtemp(); os.makedirs(work+'/out'); os.chdir(work); g={'__name__':'__main__','__file__':os.path.join(here,'make-sounds.py')}
exec(head,g); g.setdefault('c',{}); g['raw0']=g['raw']; exec(tools,g); g['c'].clear(); exec(line,g); g['amb']={}; g['AMB']={}; exec(main.replace('/home/claude/slimo/sounds.bin',work+'/new.bin'),g)
def read(p): b=open(p,'rb').read(); n=struct.unpack('<I',b[:4])[0]; return json.loads(b[4:4+n]),b[4+n:]
(h,d),(h2,d2)=read(game),read(work+'/new.bin'); assert h['rate']==h2['rate']; rows=h2['cues'][want]
if want in h['cues']: sys.exit(want+' is in it already')
for r in rows: r[0]+=len(d) # places are bytes
h['cues'][want]=rows; j=json.dumps(h,separators=(',',':')).encode(); j+=b' '*((-len(j))%4); open(game,'wb').write(struct.pack('<I',len(j))+j+d+d2); print(want,len(rows),'takes',[round(r[1]/h['rate'],2) for r in rows],work)
