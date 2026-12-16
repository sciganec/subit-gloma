#!/usr/bin/env python3
"""Reproduces key numerical claims of the glider/manifold report (standard library only).
Run: python reproduce_glider_manifolds.py"""
import random,collections,time
Nv=[(0,-1),(1,0),(0,1),(-1,0)];Tv=[(1,0),(0,1),(-1,0),(0,-1)]
G=[(0,1),(1,2),(2,0),(2,1),(2,2)]
SURFS=[[22, 10, 11, 8, 14, 23, 9, 21, 3, 6, 1, 2, 20, 18, 4, 16, 15, 19, 13, 17, 12, 7, 0, 5], [20, 14, 9, 5, 17, 3, 21, 15, 13, 2, 18, 23, 16, 8, 1, 7, 12, 4, 10, 22, 0, 6, 19, 11], [8, 23, 13, 17, 6, 14, 4, 9, 0, 7, 16, 18, 20, 2, 5, 22, 10, 3, 11, 21, 12, 19, 15, 1], [13, 4, 8, 15, 1, 7, 17, 5, 2, 12, 18, 20, 9, 0, 22, 3, 21, 6, 10, 23, 11, 16, 14, 19], [8, 7, 16, 12, 10, 17, 22, 1, 0, 19, 4, 20, 3, 15, 18, 13, 2, 5, 14, 9, 11, 23, 6, 21], [8, 12, 22, 6, 17, 23, 3, 14, 0, 15, 18, 20, 1, 16, 7, 9, 13, 4, 10, 21, 11, 19, 2, 5]]
RANDS=[[8, 31, 29, 16, 28, 22, 25, 21, 0, 14, 26, 13, 23, 11, 9, 19, 3, 20, 27, 15, 17, 7, 5, 12, 30, 6, 10, 18, 4, 2, 24, 1], [24, 23, 6, 20, 25, 11, 2, 16, 17, 19, 28, 5, 31, 29, 22, 27, 7, 8, 21, 9, 3, 18, 14, 1, 0, 4, 30, 15, 10, 13, 26, 12], [21, 17, 9, 29, 19, 8, 12, 31, 5, 2, 13, 34, 6, 10, 26, 27, 24, 1, 38, 4, 36, 0, 35, 25, 16, 23, 14, 15, 33, 3, 39, 7, 37, 28, 11, 22, 20, 32, 18, 30], [16, 13, 34, 36, 20, 18, 24, 17, 31, 40, 14, 41, 42, 1, 10, 29, 0, 7, 5, 22, 4, 27, 19, 26, 6, 32, 23, 21, 35, 15, 39, 8, 25, 46, 2, 28, 3, 45, 47, 30, 9, 11, 12, 44, 43, 37, 33, 38]]
MAP45=[18, 32, 30, 20, 27, 24, 38, 16, 21, 36, 23, 31, 28, 34, 26, 17, 7, 15, 0, 39, 3, 8, 35, 10, 5, 33, 14, 4, 12, 37, 2, 11, 1, 25, 13, 22, 9, 29, 6, 19]
def comp(p,q):return [p[q[i]] for i in range(len(p))]
def cyc_lens(p):
    seen=[0]*len(p);L=[]
    for i in range(len(p)):
        if not seen[i]:
            c=0;j=i
            while not seen[j]:seen[j]=1;j=p[j];c+=1
            L.append(c)
    return L
states=[]
for ax in range(3):
    for s in(-1,1):
        o=[t for t in range(3) if t!=ax]
        for a in o:
            for sa in(-1,1):
                b=[t for t in o if t!=a][0]
                for sb in(-1,1):states.append((ax,s,(a,sa),(b,sb)))
ixc={s:i for i,s in enumerate(states)}
def cube_perms():
    r=[ixc[(e[0],e[1],(a,-s),f)] for (a,s,e,f) in states]
    u=[ixc[(f[0],f[1],e,(a,-s))] for (a,s,e,f) in states]
    return r,u
def rotvec(v,i,j):
    al=v[0]*Nv[i][0]+v[1]*Nv[i][1];be=v[0]*Tv[i][0]+v[1]*Tv[i][1]
    return (-al*Nv[j][0]-be*Tv[j][0],-al*Nv[j][1]-be*Tv[j][1])
def lifted_F(sg,F):
    sts=[(a,ex,ey) for a in range(F) for ex in Nv for ey in Nv if ex[0]*ey[0]+ex[1]*ey[1]==0]
    ix={s:i for i,s in enumerate(sts)}
    def cross(st,w):
        a,ex,ey=st;d=ex if w=='r' else ey;side=Nv.index(d);b,j=divmod(sg[a*4+side],4)
        return (b,rotvec(ex,side,j),rotvec(ey,side,j))
    return ix,[ix[cross(s,'r')] for s in sts],[ix[cross(s,'u')] for s in sts]
def nbF(sg,F,n):
    def mv(cell,d,e=(0,0)):
        a,x,y=cell;c=(2*x-n+1+2*d[0],2*y-n+1+2*d[1])
        if abs(c[0])<=n-1 and abs(c[1])<=n-1:return (a,(c[0]+n-1)//2,(c[1]+n-1)//2),e
        side=Nv.index(d);b,j=divmod(sg[a*4+side],4);R=rotvec(c,side,j)
        q=(R[0]+2*n*Nv[j][0],R[1]+2*n*Nv[j][1]);return (b,(q[0]+n-1)//2,(q[1]+n-1)//2),rotvec(e,side,j)
    nb={}
    for a in range(F):
        for x in range(n):
            for y in range(n):
                c=(a,x,y);S=set()
                for dx in(-1,0,1):
                    for dy in(-1,0,1):
                        if dx==dy==0:continue
                        if dx==0 or dy==0:S.add(mv(c,(dx,dy))[0])
                        else:
                            c1,e=mv(c,(dx,0),(0,dy));S.add(mv(c1,e)[0])
                            c1,e=mv(c,(0,dy),(dx,0));S.add(mv(c1,e)[0])
                S.discard(c);nb[c]=list(S)
    return nb,mv
def ref_check(sg,F,n):
    ix,r,u=lifted_F(sg,F);p1=comp(u,r);p2=comp(r,u);nb,mv=nbF(sg,F,n);bad=tot=0
    for a in range(F):
        for dx in(-1,1):
            for dy in(-1,1):
                for x in range(n):
                    for y in range(n):
                        ex=(dx,0);ey=(0,dy);c=(a,x,y);c0=c;e1,e2=ex,ey;t=0
                        while True:
                            c1,e2a=mv(c,e1,e2);_,e1a=mv(c,e1,e1);c2,e1b=mv(c1,e2a,e1a);_,e2b=mv(c1,e2a,e2a)
                            c,e1,e2=c2,e1b,e2b;t+=1
                            if (c,e1,e2)==(c0,ex,ey) or t>200*n:break
                        cx,cy=2*x-n+1,2*y-n+1
                        uu=(cx*ex[0]+cy*ex[1]+n-1)//2;vv=(cx*ey[0]+cy*ey[1]+n-1)//2
                        pr=p1 if uu>=vv else p2;i=ix[(a,ex,ey)];j=pr[i];l=1
                        while j!=i:j=pr[j];l+=1
                        tot+=1;bad+=(t!=n*l)
    return tot,bad
def glider_rule(sg,F,n,trials,seed):
    ix,r,u=lifted_F(sg,F);p1=comp(u,r);p2=comp(r,u);nb,mv=nbF(sg,F,n);rng=random.Random(seed);out=collections.Counter()
    for _ in range(trials):
        a=rng.randrange(F);x0=rng.randrange(1,n-4);y0=rng.randrange(1,n-4)
        if x0==y0:continue
        c=(a,x0+1,y0+1);ex=(1,0);ey=(0,1);i=ix[(a,ex,ey)];pr=p1 if x0>=y0 else p2;j=pr[i];l=1
        while j!=i:j=pr[j];l+=1
        def chk(c,ex,ey):
            _,x,y=c;cx,cy=2*x-n+1,2*y-n+1
            uu=(cx*ex[0]+cy*ex[1]+n-1)//2;vv=(cx*ey[0]+cy*ey[1]+n-1)//2
            return uu==n-1 and vv==0 and len(nb[c])==9
        bad=chk(c,ex,ey)
        for _s in range(n*l):
            c1,ey1=mv(c,ex,ey);_x,ex1=mv(c,ex,ex);c2,ex2=mv(c1,ey1,ex1);_y,ey2=mv(c1,ey1,ey1)
            c,ex,ey=c2,ex2,ey2;bad|=chk(c,ex,ey)
        pred=4*n*l;S={(a,x0+gx,y0+gy) for gx,gy in G};seen={frozenset(S):0};res='none'
        for t in range(1,pred*2+10):
            cnt=collections.Counter(q for c_ in S for q in nb[c_])
            S={p for p,k in cnt.items() if k==3 or (k==2 and p in S)}
            if not S:res='dead';break
            f=frozenset(S)
            if f in seen:res='ok' if t-seen[f]==pred else 'other';break
            seen[f]=t
        out[(bad,res)]+=1
    return dict(out)
def main():
    t0=time.time();R={}
    r,u=cube_perms();rho=cyc_lens(comp(u,r))
    R['cube_rho_cycle_lengths']=(sorted(set(rho)),len(rho))
    R['six_surfaces_ell']=[sorted(set(cyc_lens(comp(lifted_F(s,6)[2],lifted_F(s,6)[1])))) for s in SURFS]
    R['six_surfaces_refcheck_n4_(total,mismatches)']=[ref_check(s,6,4) for s in SURFS]
    R['six_surfaces_glider_n16_(bad_pass,result):count']=[glider_rule(s,6,16,80,1) for s in SURFS]
    R['random_surfaces_glider_n12']=[glider_rule(s,len(s)//4,12,80,5+i) for i,s in enumerate(RANDS)]
    phi=[4*(d//4)+(d+1)%4 for d in range(40)]
    R['map45_vertex_cycles']=sorted(collections.Counter(cyc_lens([phi[MAP45[d]] for d in range(40)])).items())
    R['map45_edge_cycles']=sorted(collections.Counter(cyc_lens(MAP45)).items())
    R['seconds']=round(time.time()-t0,1)
    for k,v in R.items():print(k,v)
if __name__=='__main__':main()