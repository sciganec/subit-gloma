"""Glider (Conway B3/S23) on discrete manifolds.

Fundamental rectangle W x H with edge identifications:
  plane      both pairs are boundaries (dead outside)
  cylinder   x straight identification, y boundary
  mobius     x flipped identification,  y boundary
  torus      x straight, y straight
  klein      x flipped,  y straight
  projective x flipped,  y flipped

Neighbour counting: by default each of the 8 directions counts, even if two
directions land on the same cell (multiplicity). With distinct=True a cell
counts once however many directions reach it. The two conventions differ
only where the discrete identification folds a neighbourhood onto itself:
tiny sizes and the corner singularity of the projective plane.
"""
from collections import Counter
import math

GLIDER = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)]  # moves SE, period 4, step (1,1)


def normalize(x, y, W, H, topo):
    for _ in range(8):
        changed = False
        if x < 0 or x >= W:
            if topo == "plane":
                return None
            if topo in ("mobius", "klein", "projective"):
                y = H - 1 - y
            x %= W
            changed = True
        if topo in ("torus", "klein", "projective"):
            if y < 0 or y >= H:
                if topo == "projective":
                    x = W - 1 - x
                y %= H
                changed = True
        elif not (0 <= y < H):
            return None
        if not changed:
            break
    return (x, y) if 0 <= x < W and 0 <= y < H else None


class Manifold:
    def __init__(self, W, H, topo, distinct=False):
        self.W, self.H, self.topo, self.distinct = W, H, topo, distinct
        self.neighbours = []
        for y in range(H):
            for x in range(W):
                ns = []
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        if dx == dy == 0:
                            continue
                        p = normalize(x + dx, y + dy, W, H, topo)
                        if p is not None:
                            ns.append(p[1] * W + p[0])
                if distinct:
                    ns = sorted(set(ns) - {y * W + x})
                self.neighbours.append(ns)

    def step(self, cells):
        cnt = Counter()
        for c in cells:
            for n in self.neighbours[c]:
                cnt[n] += 1
        return {p for p, k in cnt.items() if k == 3 or (k == 2 and p in cells)}

    def glider(self, ox=0, oy=0):
        cells = set()
        for dx, dy in GLIDER:
            p = normalize(ox + dx, oy + dy, self.W, self.H, self.topo)
            if p is not None:
                cells.add(p[1] * self.W + p[0])
        return cells

    def run(self, ox=0, oy=0, max_steps=20000, cells=None):
        """Return dict: outcome death|cycle|unresolved, transient, period,
        final_pop, pop_min, pop_max."""
        cells = self.glider(ox, oy) if cells is None else set(cells)
        seen, pops = {}, []
        for t in range(max_steps + 1):
            pops.append(len(cells))
            if not cells:
                return dict(outcome="death", transient=t, period=0,
                            final_pop=0, pop_min=min(pops), pop_max=max(pops))
            key = frozenset(cells)
            if key in seen:
                return dict(outcome="cycle", transient=seen[key],
                            period=t - seen[key], final_pop=len(cells),
                            pop_min=min(pops), pop_max=max(pops))
            seen[key] = t
            cells = self.step(cells)
        return dict(outcome="unresolved", transient=max_steps, period=0,
                    final_pop=len(cells), pop_min=min(pops), pop_max=max(pops))


def torus_period(W, H):
    return 4 * math.lcm(W, H)


def klein_period(W, H):
    """x-flip Klein bottle. Orientation after the translation return is
    flipped iff the number of x-circuits lcm(W,H)/W is odd."""
    L = math.lcm(W, H)
    return 4 * L if (L // W) % 2 == 0 else 8 * L


def boundary_block_time(H, oy):
    """SE glider, south boundary, no interference: step at which the
    resulting 2x2 block first appears. Independent of W and of whether
    the x-identification is straight (cylinder) or flipped (Mobius)."""
    return 4 * (H - oy) - 9


def _transform(cells, fn):
    out = [fn(x, y) for x, y in cells]
    mx, my = min(x for x, y in out), min(y for x, y in out)
    return [(x - mx, y - my) for x, y in out]


PATTERNS = {
    "SE": GLIDER,
    "SW": _transform(GLIDER, lambda x, y: (-x, y)),
    "NE": _transform(GLIDER, lambda x, y: (x, -y)),
    "NW": _transform(GLIDER, lambda x, y: (-x, -y)),
}


def place(manifold, direction, ox, oy):
    cells = set()
    for dx, dy in PATTERNS[direction]:
        p = normalize(ox + dx, oy + dy, manifold.W, manifold.H, manifold.topo)
        if p is not None:
            cells.add(p[1] * manifold.W + p[0])
    return cells


def first_interaction(manifold, cells, max_steps=5000):
    """First step where population differs from two intact gliders (10),
    or None if the pair never interacts within max_steps."""
    cells = set(cells)
    for t in range(max_steps + 1):
        if len(cells) != 10:
            return t
        cells = manifold.step(cells)
    return None


def separated(manifold, A, B):
    """True if no cell of A is within Chebyshev distance 2 of a cell of B
    (haloes do not overlap, so the pair starts non-interacting)."""
    halo = set(B)
    for c in B:
        for n in manifold.neighbours[c]:
            halo.add(n)
            halo.update(manifold.neighbours[n])
    return not (set(A) & halo)


def interaction_time(manifold, A, B, max_steps=2000):
    """First step where the pair's evolution differs from the union of the
    two single-glider evolutions, or None. This separates a genuine pair
    interaction from boundary absorption or singularity debris that a
    single glider would produce anyway."""
    pair, a, b = set(A) | set(B), set(A), set(B)
    for t in range(max_steps + 1):
        if pair != (a | b):
            return t
        pair, a, b = manifold.step(pair), manifold.step(a), manifold.step(b)
    return None
