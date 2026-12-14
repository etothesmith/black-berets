import re,subprocess,sys
G='/home/claude/godot/Godot_v4.4.1-stable_linux.x86_64'
for it in range(40):
    out=subprocess.run([G,'--headless','--check-only','-s','res://scripts/game.gd'],capture_output=True,text=True,timeout=120); out=out.stdout+out.stderr
    errs=re.findall(r'SCRIPT ERROR: (Parse Error: [^\n]*)\n\s*at: GDScript::reload \((res://scripts/\w+\.gd):(\d+)\)',out)
    errs=[e for e in errs if e[2]!='0']
    if not errs: print('clean'); break
    fixed=False
    for msg,f,ln in errs:
        if 'infer' in msg or 'Variant' in msg:
            p=f.replace('res://',''); L=open(p).read().split('\n'); i=int(ln)-1
            new=re.sub(r'(\bvar \w+)\s*:=',r'\1 =',L[i],count=1)
            if new==L[i]:
                print('cannot fix',msg,f,ln,L[i].strip()); continue
            L[i]=new; open(p,'w').write('\n'.join(L)); fixed=True
        else:
            print('OTHER',msg,f,ln)
    if not fixed: break
