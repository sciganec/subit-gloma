import sys
from pathlib import Path
from math import atan2, cos, sin, pi

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "doc" / "GLoMa_report_02_ms"

sys.path.insert(0, str(ENGINE))

from glider_manifolds import Manifold


class Simulation:
    def __init__(self, width=20, height=20):
        self.width = width
        self.height = height
        self.topology = "torus"
        self.generation = 0
        self.history = []
        self.reset()

    def center(self):
        xs = [index % self.width for index in self.live]
        ys = [index // self.width for index in self.live]

        def circular_mean(values, size):
            angles = [2 * pi * value / size for value in values]
            c = sum(cos(a) for a in angles)
            s = sum(sin(a) for a in angles)
            angle = atan2(s, c) % (2 * pi)
            return (angle * size / (2 * pi)) % size

        return {
            "x": circular_mean(xs, self.width),
            "y": circular_mean(ys, self.height)
        }

    def record(self):
        self.history.append({
            "generation": self.generation,
            "population": len(self.live),
            "center": self.center(),
            "live": sorted(self.live)
        })

    def reset(self):
        self.manifold = Manifold(
            self.width,
            self.height,
            self.topology
        )
        self.live = self.manifold.glider(5, 5)
        self.generation = 0
        self.history = []
        self.record()

    def step(self):
        self.live = self.manifold.step(self.live)
        self.generation += 1
        self.record()

    def state(self):
        return {
            "width": self.width,
            "height": self.height,
            "topology": self.topology,
            "generation": self.generation,
            "population": len(self.live),
            "live": sorted(self.live),
            "center": self.center(),
            "trajectory": [
                {
                    "generation": item["generation"],
                    "x": item["center"]["x"],
                    "y": item["center"]["y"]
                }
                for item in self.history
            ],
            "history_length": len(self.history)
        }


simulation = Simulation()
