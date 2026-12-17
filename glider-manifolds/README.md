# Поведінка глайдера на маніфольдах

Колективна дослідницька праця · 2026-12-15. Глайдер Конвея (B3/S23): локальне правило незмінне, змінюються глобальна топологія, межа й комбінаторна кривина.

**Головна теза:** маніфольд не змінює локальний закон — він діє як оператор на тотожність патерна: повернення, дзеркалення, поглинання межею, смуга смерті біля вершини або конверсія діагональної родини через уламки. Кривина, яку «бачить» глайдер, комбінаторна: вирішує число граней k біля вершини (кутові клітини мають k+4 сусідів), а не дефіцит кута.

## Файли

- [povedinka-hlaidera-na-manifoldakh.md](povedinka-hlaidera-na-manifoldakh.md) — академічний текст дослідження.
- [notatky-doslidzhennia.md](notatky-doslidzhennia.md) — нотатки всіх 27 етапів в одному файлі.
- `glider_manifolds.py` — топології фундаментального прямокутника, напрями, розділеність пар, час взаємодії.
- `curvature.py` — підрозділені тіла й сітки: куб, ромбічний триаконтаедр, ромбічний додекаедр, ромбоедр, лінза, нескінченна підрозділена гіперболічна сітка.
- `reproduce.py` — перевірка головних формул першого етапу.

## Смуга біля вершини за k

| k | Сусіди кутової клітини | Смуга |
|---:|---:|---|
| 2 | 6 | ширина 6: смерть на 4 смугах, уламки на 2 |
| 3 | 7 | ширина 4: смерть 2, уламки 2 |
| 4 | 8 | немає (як площина) |
| ≥5 | k+4 | ширина 2: лише смерть, насичення |

---

## Glider Behaviour on Manifolds: Topology, Combinatorial Curvature, and Mediators

*Collective research work · 2026*

Conway's glider (B3/S23) under an unchanged local rule: period formulas, vertex bands, diagonal families, and rescue

### Abstract

We study the fate of the Game of Life glider (rule B3/S23, period 4, displacement (1, 1) per period) under an unchanged local rule and varying global conditions: identifications of a fundamental rectangle, boundaries, subdivided polyhedral spheres, and the subdivided hyperbolic tiling {4, q}. We show that a manifold does not change the local law; instead, it acts as an operator on the identity of the pattern: identical return on the torus, mirroring on non-orientable surfaces, absorption by a boundary, an affected band near a vertex, and conversion of the diagonal family through debris. The central result on curvature is combinatorial: the width of the band near a vertex depends only on the number k of faces meeting at that vertex (corner cells have k + 4 neighbours) — width 6 for k = 2, width 4 for k = 3, no band for k = 4, and a saturated width of 2 for k ≥ 5 — and does not depend on the angle deficit. For the subdivided hyperbolic tiling, eternal trajectories with period 4N up to isometry are established constructively. Mediators are studied separately: asymmetric patterns convert the diagonal family, five-cell patterns rescue a glider from a death band, and complete annihilation of a clean glider is statistically the most frequent outcome of an interaction (about one third of cases). Every quantitative claim carries a stated epistemic status: proved, verified by exhaustive search within stated bounds, or formulated as an observation.

**Keywords:** cellular automaton; Game of Life; glider; manifold; torus; Klein bottle; projective plane; combinatorial curvature; hyperbolic tiling; glider collisions.
