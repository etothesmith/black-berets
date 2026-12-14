import json, struct, sys
def read(p):
    b=open(p,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+l])
if __name__=="__main__":
    j=read(sys.argv[1]); n={x.get('name'):x for x in j['nodes']}
    for k in ['Armature','root','pelvis','upperarm_l','hand_r','Head','thigh_l','foot_l']:
        x=n.get(k,{}); print(k, {a:[round(v,4) for v in x[a]] for a in ('rotation','translation','scale') if a in x})
    print("skins", [len(s['joints']) for s in j.get('skins',[])], "anims", len(j.get('animations',[])))
