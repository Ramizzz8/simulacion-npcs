"""Servidor Flask: calcula la simulación en Python y la expone como API JSON.

La web (index.html) detecta esta API y, si está disponible, dibuja lo que calcula Python.
Abierta sin servidor (por ejemplo en GitHub Pages) usa el motor equivalente en JavaScript.
"""

from flask import Flask, jsonify, request, send_from_directory

from simulacion import Mundo

app = Flask(__name__, static_folder=".", static_url_path="")
mundo = Mundo(50)


@app.route("/")
def inicio():
    return send_from_directory(".", "index.html")


@app.get("/api/estado")
def estado():
    return jsonify(motor="python", npcs=len(mundo.npcs))


@app.get("/api/paso")
def paso():
    """Avanza la simulación un paso y devuelve las posiciones de todos los personajes."""
    mundo.paso(colisiones=request.args.get("colisiones", "1") == "1")
    return jsonify(mundo.to_dict())


@app.post("/api/reiniciar")
def reiniciar():
    global mundo
    cantidad = max(1, min(int(request.get_json(force=True).get("cantidad", 50)), 300))
    mundo = Mundo(cantidad)
    return jsonify(mundo.to_dict())


if __name__ == "__main__":
    app.run(debug=True, port=5001)
