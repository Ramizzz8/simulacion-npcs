# Simulación de personajes

Simulación de agentes autónomos que deambulan por un escenario, rebotan en las paredes y chocan entre sí. La física está escrita **dos veces, en Python y en JavaScript**: con el servidor Flask en marcha la calcula Python y la web solo dibuja; abierta sin servidor, todo ocurre en el navegador.

**[▶ Ver la demo en vivo](https://ramizzz8.github.io/simulacion-npcs/)**

![Simulación en marcha](docs/captura.png)

## Características

- Movimiento con trigonometría: cada personaje avanza `cos(ángulo)·v` en X y `sin(ángulo)·v` en Y, con un pequeño cambio de rumbo aleatorio en cada paso.
- Rebote en las paredes reflejando el ángulo y colisiones entre personajes que los separan y los hacen salir en direcciones opuestas.
- Dibujo en `<canvas>` con estelas de movimiento y color según la velocidad.
- Controles en vivo: número de personajes, velocidad, cuánto deambulan, colisiones, estelas y vectores de dirección.
- Clic en el escenario para añadir personajes y <kbd>Espacio</kbd> para pausar.
- La física depende del tiempo real, no de los fotogramas: va igual en una pantalla de 60 Hz que en una de 144 Hz.

## Dos motores, una interfaz

| | Motor JavaScript | Motor Python |
| --- | --- | --- |
| Cuándo se usa | Sin servidor (GitHub Pages, abrir el HTML) | Con `python app.py` |
| Dónde se calcula la física | En el navegador, en cada fotograma | En Flask (`simulacion.py`), en cada petición a `/api/paso` |
| Qué hace el navegador | Calcula y dibuja | Solo dibuja el JSON que recibe |

Al cargar, la página prueba `GET /api/estado`; si responde, cambia al motor Python.

## Tecnologías

Python · Flask · JavaScript · Canvas API · HTML · CSS

## Cómo ejecutarlo

Solo el navegador: abre `index.html`.

Con el motor Python:

```bash
git clone https://github.com/Ramizzz8/simulacion-npcs.git
cd simulacion-npcs
pip install -r requirements.txt
python app.py
```

Abre <http://127.0.0.1:5001>.

## Autor

**Andrés Ramírez** — [GitHub](https://github.com/Ramizzz8) · [LinkedIn](https://www.linkedin.com/in/andr%C3%A9s-ram%C3%ADrez-011936349/)
