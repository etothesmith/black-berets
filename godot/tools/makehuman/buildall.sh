#!/bin/bash
cd /home/claude/mhtools
for k in $(python3 -c "import json;print(' '.join(json.load(open('specs.json'))))"); do
  s=$(python3 -c "import json;print(json.dumps(json.load(open('specs.json'))['$k']))")
  python3 mhbuild.py "$s" ual.json /tmp/mh_$k.npz >/dev/null && /home/claude/bvenv/bin/python mhbind.py -- /tmp/mh_$k.npz /home/claude/bb2/assets/chars/mh_$k.glb 14000 2>&1 | grep tris | sed "s/^/$k /" &
  while [ $(jobs -r | wc -l) -ge 2 ]; do sleep 1; done
done
wait
