#!/usr/bin/env python3
"""Re-runs the pair-collision experiment on the 60x60 torus (section 6.1). Standard library only.
Fixed glider at (30,30) (standard orientation, direction (+1,+1)); second glider in one of 8 orientations
(rotations/reflections), offsets -22..22 step 3 on each axis, pairs with |dx|<8 and |dy|<8 removed (1600 configs), 100 generations."""
import collections,time
W=H=60
G=[(0,1),(1,2),(2,0),(2,1),(2,2)]
NB={(x,y):[((x+dx)%W,(y+dy)%H) for dx in(-1,0,1) for dy in(-1,0,1) if (dx,dy)!=(0,0)] for x in range(W) for y in range(H)}
def step(S):
    cnt=collections.Counter(q for c in S for q in NB[c]);return {p for p,k in cnt.items() if k==3 or (k==2 and p in S)}
def orients():
    out=[]
    for rot in range(4):
        for refl in(0,1):
            P=G
            for _ in range(rot):P=[(-y,x) for x,y in P]
            if refl:P=[(-x,y) for x,y in P]
            mx=min(x for x,y in P);my=min(y for x,y in P);out.append(sorted((x-mx,y-my) for x,y in P))
    return out
O=orients()
def norm(S):
    mx=min(x for x,y in S);my=min(y for x,y in S);return frozenset((x-mx,y-my) for x,y in S)
def direction(P):
    S={(x+10,y+10) for x,y in P}
    for _ in range(4):S=step(S)
    return (min(x for x,y in S)-10-min(x for x,y in P),min(y for x,y in S)-10-min(y for x,y in P))
GL=set()
for P in O:
    S={(x+10,y+10) for x,y in P}
    for _ in range(4):GL.add(norm(S));S=step(S)
def comps(S):
    S=set(S);out=[]
    while S:
        st=[S.pop()];c=set(st)
        while st:
            x,y=st.pop()
            for dx in(-1,0,1):
                for dy in(-1,0,1):
                    q=((x+dx)%W,(y+dy)%H)
                    if q in S:S.remove(q);c.add(q);st.append(q)
        out.append(c)
    return out
def unwrap(c):
    xs=sorted({x for x,y in c});ys=sorted({y for x,y in c})
    def cut(vs,M):
        if len(vs)==1:return vs[0]
        g,i=max(((vs[(i+1)%len(vs)]-vs[i])%M,i) for i in range(len(vs)));return vs[(i+1)%len(vs)]
    ox=cut(xs,W);oy=cut(ys,H);return frozenset(((x-ox)%W,(y-oy)%H) for x,y in c)
def classify(P2,off):
    S={(30+x,30+y) for x,y in O[0]}|{(30+off[0]+x,30+off[1]+y) for x,y in P2}
    for _ in range(100):
        S=step(S)
        if not S:return 'annihilated'
    ng=sum(1 for c in comps(S) if norm(unwrap(c)) in GL)
    if ng==2 and len(S)==10:return 'miss'
    return {0:'debris',1:'one_glider'}.get(ng,'other%d'%ng)
def main():
    t0=time.time();dirs=[direction(P) for P in O]
    offs=[(dx,dy) for dx in range(-22,23,3) for dy in range(-22,23,3) if not(abs(dx)<8 and abs(dy)<8)]
    rel=collections.defaultdict(collections.Counter)
    for P,d in zip(O,dirs):
        r='same' if d==dirs[0] else 'opposite' if d==(-dirs[0][0],-dirs[0][1]) else 'perpendicular'
        for off in offs:rel[r][classify(P,off)]+=1
    for r in('same','perpendicular','opposite'):print(r,sum(rel[r].values()),dict(rel[r]))
    print('seconds',round(time.time()-t0,1))
if __name__=='__main__':main()
