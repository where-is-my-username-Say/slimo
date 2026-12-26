# data.json (export.py) into slimo-farlands.js
import re
f='/home/claude/slimo/slimo-farlands.js'; s=open(f).read(); d=open('/home/claude/far/data.json').read(); s=re.sub(r'  const DATA = \{.*\};\n',lambda m:'  const DATA = '+d+';\n',s,count=1); open(f,'w').write(s)
