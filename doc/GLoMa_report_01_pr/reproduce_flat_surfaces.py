#!/usr/bin/env python3
"""Reproduces torus, Klein bottle, cube (12n) and antipodal-pair results (standard library only).
Run: python reproduce_flat_surfaces.py"""
import collections,math,time,random
G=[(0,1),(1,2),(2,0),(2,1),(2,2)]
def life_step(S,nb):
    cnt=collections.Counter(q for c in S for q in nb[c])
    return {p for p,k in cnt.items() if k==3 or (k==2 and p in S)}
def period(S,nb,maxg):
    seen={frozenset(S):0}
    for t in range(1,maxg):
        S=life_step(S,nb)
        if not S:return 'dead'
        f=frozenset(S)
        if f in seen:return t-seen[f]
        seen[f]=t
    return None
def torus_nb(W,H):
    nb={}
    for x in range(W):
        for y in range(H):
            nb[(x,y)]=list({((x+dx)%W,(y+dy)%H) for dx in(-1,0,1) for dy in(-1,0,1) if (dx,dy)!=(0,0)}-{(x,y)})
    return nb
def klein_nb(W,H):
    def f(x,y):
        if y<0:y+=H;x=W-1-x
        elif y>=H:y-=H;x=W-1-x
        return (x%W,y)
    nb={}
    for x in range(W):
        for y in range(H):
            nb[(x,y)]=list({f(x+dx,y+dy) for dx in(-1,0,1) for dy in(-1,0,1) if (dx,dy)!=(0,0)}-{(x,y)})
    return nb
def cube_nb(n):
    def mv(c,d):
        ax,s,p=c;p=list(p)
        axis,sg=d;newv=p[axis]+2*sg
        if abs(newv)<=n-1:
            p[axis]=newv;return (ax,s,tuple(p))
        q=[0,0,0];q[:]=p;q[axis]=sg*n;q[ax]=s*(n-1)
        return (axis,sg,tuple(q))
    cells=[]
    vals=[-n+1+2*i for i in range(n)]
    for ax in range(3):
        for s in(-1,1):
            t=[k for k in range(3) if k!=ax]
            for a in vals:
                for b in vals:
                    p=[0,0,0];p[ax]=s*n;p[t[0]]=a;p[t[1]]=b;cells.append((ax,s,tuple(p)))
    nb={}
    for c in cells:
        ax,s,p=c;t=[k for k in range(3) if k!=ax];S=set()
        for d1 in[(t[0],1),(t[0],-1),(t[1],1),(t[1],-1)]:S.add(mv(c,d1))
        for sa in(-1,1):
            for sb in(-1,1):
                d1=(t[0],sa);d2=(t[1],sb)
                S.add(mv(mv(c,d1),d2));S.add(mv(mv(c,d2),d1))
        S.discard(c);nb[c]=list(S)
    return cells,nb
def ref_path_dist(n,start,vcs):
    def mv(c,d):
        ax,s,p=c;p=list(p);axis,sg=d;newv=p[axis]+2*sg
        if abs(newv)<=n-1:p[axis]=newv;return (ax,s,tuple(p)),d
        q=list(p);q[axis]=sg*n;q[ax]=s*(n-1);return (axis,sg,tuple(q)),(ax,-s)
    ax,s,p=start;t=[k for k in range(3) if k!=ax];d1=(t[0],1);d2=(t[1],1);c=start;m=1e9
    for _ in range(3*n+1):
        for v in vcs:m=min(m,sum((a-b)**2 for a,b in zip(c[2],v[2]))**.5)
        c,d1n=mv(c,d1);c,d2n=mv(c,d2)
        d1=d1n if d1n!=d1 else d1
        d2=d2n if d2n!=d2 else d2
    return m
def antipode(c):
    ax,s,p=c;return (ax,-s,tuple(-v for v in p))
def main():
    t0=time.time();R={}
    rows=[]
    for W,H in[(7,7),(8,12),(9,6),(10,15),(11,13),(6,9)]:
        nb=torus_nb(W,H);S={(2+x,2+y) for x,y in G};P=period(S,nb,4*W*H+10);rows.append((W,H,P,4*W*H//math.gcd(W,H)))
    R['torus_(W,H,period,4*lcm)']=rows
    rows=[]
    for W,H in[(7,7),(8,12),(9,6),(10,15),(11,13),(6,9),(8,8),(12,12)]:
        nb=klein_nb(W,H);S={(2+x,2+y) for x,y in G};P=period(S,nb,16*W*H+10);l=W*H//math.gcd(W,H);rows.append((W,H,P,4*l,(P/(4*l)) if isinstance(P,int) else None))
    R['klein_(W,H,period,4*lcm,ratio)']=rows
    rows=[];rows2=[]
    for n in(8,12,16):
        cells,nb=cube_nb(n);vcs=[c for c in cells if len(nb[c])==7]
        res=collections.Counter();resp=collections.Counter()
        for a in range(0,n-2):
            for b in range(0,n-2):
                if a==b:continue
                S={(2,1,(-n+1+2*(a+x),-n+1+2*(b+y),n)) for x,y in G}
                ref=(2,1,(-n+1+2*(a+1),-n+1+2*(b+1),n))
                safe=ref_path_dist(n,ref,vcs)>=4
                P=period(S,nb,24*n+10);res[(safe,'ok' if P==12*n else str(P))]+=1
                if safe:
                    S2={antipode(c) for c in S};Pp=period(S|S2,nb,24*n+10);resp['ok' if Pp==12*n else str(Pp)]+=1
        rows.append((n,sorted(res.items(),key=str)));rows2.append((n,dict(resp)))
    R['cube_(n,[((safe_start,period==12n?),count)])']=rows
    R['antipodal_pair_on_safe_starts_(n,period==12n?)']=rows2
    rows3=[]
    for n in(8,12,16):
        cells,nb=cube_nb(n);vcs=[c for c in cells if len(nb[c])==7]
        cls={c:min(c,antipode(c)) for c in cells};nbq={}
        for c in cells:
            r=cls[c]
            if r not in nbq:nbq[r]=list({cls[q] for q in nb[c]}-{r})
        resq=collections.Counter()
        for a in range(0,n-2):
            for b in range(0,n-2):
                if a==b:continue
                S={(2,1,(-n+1+2*(a+x),-n+1+2*(b+y),n)) for x,y in G}
                ref=(2,1,(-n+1+2*(a+1),-n+1+2*(b+1),n))
                if ref_path_dist(n,ref,vcs)<4:continue
                P=period({cls[c] for c in S},nbq,24*n+10);resq['ok' if P==12*n else str(P)]+=1
        rows3.append((n,len(nbq),sorted(collections.Counter(len(v) for v in nbq.values()).items()),dict(resq)))
    R['projective_plane_quotient_(n,classes,neighbor_count_hist,period==12n?)']=rows3
    R['seconds']=round(time.time()-t0,1)
    for k,v in R.items():print(k,v)
if __name__=='__main__':main()