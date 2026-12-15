"""Reproduce the headline checks from the research notes."""
import math
from glider_manifolds import Manifold, torus_period, klein_period, boundary_block_time

# Torus: formula holds iff both sizes >= 5 (checked 3..20)
for W in range(3, 21):
    for H in range(3, 21):
        r = Manifold(W, H, "torus").run()
        clean = (r["transient"] == 0 and r["period"] == torus_period(W, H)
                 and r["pop_min"] == r["pop_max"] == 5)
        assert clean == (W >= 5 and H >= 5), (W, H, r)
print("torus ok")

# Klein: formula for all sizes 5..24
for W in range(5, 25):
    for H in range(5, 25):
        r = Manifold(W, H, "klein").run()
        assert r["transient"] == 0 and r["period"] == klein_period(W, H), (W, H, r)
print("klein ok")

# Boundary: cylinder and Mobius absorb at the same step, into a block
for topo in ("cylinder", "mobius"):
    for W, H, oy in [(16, 32, 2), (13, 16, 0), (21, 32, 9)]:
        r = Manifold(W, H, topo).run(2, oy)
        assert r["period"] == 1 and r["final_pop"] == 4
        assert r["transient"] == boundary_block_time(H, oy), (topo, W, H, oy, r)
print("boundary ok")

# Projective plane: clean fraction (g-6)/g, period 8*lcm (spot sizes)
def is_clean(m, ox, oy, period):
    cells, start = m.glider(ox, oy), frozenset(m.glider(ox, oy))
    for _ in range(period):
        cells = m.step(cells)
        if len(cells) != 5:
            return False
    return frozenset(cells) == start

for W, H in [(16, 16), (20, 10), (18, 12), (16, 15), (21, 14)]:
    m, g = Manifold(W, H, "projective"), math.gcd(W, H)
    clean = sum(is_clean(m, ox, oy, 8 * math.lcm(W, H))
                for ox in range(W) for oy in range(H))
    assert clean == (W * H * (g - 6) // g if g > 6 else 0), (W, H, clean)
    print(f"projective {W}x{H}: {clean} clean launches")
print("all checks passed")
