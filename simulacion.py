"""Motor de la simulación en Python: personajes (NPC) que deambulan, rebotan y chocan."""

import math
import random

ANCHO, ALTO = 900, 560


class Npc:
    def __init__(self, x, y, radio, direccion, velocidad):
        self.x = x
        self.y = y
        self.radio = radio
        self.direccion = direccion      # ángulo en radianes
        self.velocidad = velocidad      # píxeles por paso

    @classmethod
    def aleatorio(cls):
        radio = random.uniform(6, 16)
        return cls(
            random.uniform(radio, ANCHO - radio),
            random.uniform(radio, ALTO - radio),
            radio,
            random.uniform(0, 2 * math.pi),
            random.uniform(0.6, 3),
        )

    def mover(self, deambular=0.2):
        # Pequeño cambio aleatorio de rumbo: da sensación de movimiento orgánico
        self.direccion += (random.random() - 0.5) * deambular
        self.x += math.cos(self.direccion) * self.velocidad
        self.y += math.sin(self.direccion) * self.velocidad

        # Rebote en las paredes: se refleja la componente del vector que choca
        if self.x < self.radio or self.x > ANCHO - self.radio:
            self.direccion = math.pi - self.direccion
            self.x = min(max(self.x, self.radio), ANCHO - self.radio)
        if self.y < self.radio or self.y > ALTO - self.radio:
            self.direccion = -self.direccion
            self.y = min(max(self.y, self.radio), ALTO - self.radio)

    def to_dict(self):
        return {"x": round(self.x, 2), "y": round(self.y, 2), "radio": round(self.radio, 2),
                "direccion": round(self.direccion, 4), "velocidad": round(self.velocidad, 3)}


class Mundo:
    def __init__(self, cantidad=50):
        self.npcs = [Npc.aleatorio() for _ in range(cantidad)]

    def paso(self, colisiones=True):
        for npc in self.npcs:
            npc.mover()
        if colisiones:
            self._resolver_colisiones()

    def _resolver_colisiones(self):
        """Si dos personajes se solapan, se separan y cada uno sale en dirección contraria al otro."""
        for i, a in enumerate(self.npcs):
            for b in self.npcs[i + 1:]:
                dx, dy = b.x - a.x, b.y - a.y
                distancia = math.hypot(dx, dy) or 0.01
                solape = a.radio + b.radio - distancia
                if solape > 0:
                    angulo = math.atan2(dy, dx)
                    a.x -= math.cos(angulo) * solape / 2
                    a.y -= math.sin(angulo) * solape / 2
                    b.x += math.cos(angulo) * solape / 2
                    b.y += math.sin(angulo) * solape / 2
                    a.direccion = angulo + math.pi
                    b.direccion = angulo

    def to_dict(self):
        return {"ancho": ANCHO, "alto": ALTO, "npcs": [n.to_dict() for n in self.npcs]}
