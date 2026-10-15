// ===================================================================
// Simulación de personajes
// Motor en JavaScript equivalente al de simulacion.py. Si la página la
// sirve Flask, la física se calcula en Python y aquí solo se dibuja.
// ===================================================================

const ANCHO = 900;
const ALTO = 560;
const aleatorio = (min, max) => min + Math.random() * (max - min);

class Npc {
  constructor(x, y, radio, direccion, velocidad) {
    Object.assign(this, { x, y, radio, direccion, velocidad });
  }

  static aleatorio(x, y) {
    const radio = aleatorio(6, 16);
    return new Npc(
      x ?? aleatorio(radio, ANCHO - radio),
      y ?? aleatorio(radio, ALTO - radio),
      radio,
      aleatorio(0, Math.PI * 2),
      aleatorio(0.6, 3),
    );
  }

  mover(factor, deambular) {
    this.direccion += (Math.random() - 0.5) * deambular;
    this.x += Math.cos(this.direccion) * this.velocidad * factor;
    this.y += Math.sin(this.direccion) * this.velocidad * factor;

    // Rebote: se refleja el ángulo respecto a la pared que se toca
    if (this.x < this.radio || this.x > ANCHO - this.radio) {
      this.direccion = Math.PI - this.direccion;
      this.x = Math.min(Math.max(this.x, this.radio), ANCHO - this.radio);
    }
    if (this.y < this.radio || this.y > ALTO - this.radio) {
      this.direccion = -this.direccion;
      this.y = Math.min(Math.max(this.y, this.radio), ALTO - this.radio);
    }
  }
}

class Mundo {
  constructor(cantidad) {
    this.npcs = Array.from({ length: cantidad }, () => Npc.aleatorio());
  }

  paso({ factor, deambular, colisiones }) {
    this.npcs.forEach((npc) => npc.mover(factor, deambular));
    if (colisiones) this.resolverColisiones();
  }

  resolverColisiones() {
    const n = this.npcs;
    for (let i = 0; i < n.length; i++) {
      for (let j = i + 1; j < n.length; j++) {
        const a = n[i];
        const b = n[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distancia = Math.hypot(dx, dy) || 0.01;
        const solape = a.radio + b.radio - distancia;
        if (solape > 0) {
          const angulo = Math.atan2(dy, dx);
          a.x -= (Math.cos(angulo) * solape) / 2;
          a.y -= (Math.sin(angulo) * solape) / 2;
          b.x += (Math.cos(angulo) * solape) / 2;
          b.y += (Math.sin(angulo) * solape) / 2;
          a.direccion = angulo + Math.PI;
          b.direccion = angulo;
        }
      }
    }
  }
}

// ------------------------- Interfaz -------------------------
const lienzo = document.querySelector('#lienzo');
const ctx = lienzo.getContext('2d');
const $ = (id) => document.getElementById(id);
const controles = {
  cantidad: $('cantidad'),
  velocidad: $('velocidad'),
  deambular: $('deambular'),
  colisiones: $('colisiones'),
  estelas: $('estelas'),
  vectores: $('vectores'),
};

let mundo = new Mundo(+controles.cantidad.value);
let enPausa = false;
let motorPython = false;

// Color según la velocidad: de cian (lento) a naranja (rápido)
const colorDe = (npc) => `hsl(${180 - Math.min(npc.velocidad / 3, 1) * 160} 80% 58%)`;

// Últimas posiciones de cada personaje, para dibujar su estela
let estelas = [];
const LARGO_ESTELA = 20;

function dibujar(npcs) {
  ctx.fillStyle = '#04161b';
  ctx.fillRect(0, 0, ANCHO, ALTO);

  npcs.forEach((npc, i) => {
    const estela = (estelas[i] ??= []);
    estela.push({ x: npc.x, y: npc.y });
    if (estela.length > LARGO_ESTELA) estela.shift();

    if (controles.estelas.checked) {
      estela.forEach((p, k) => {
        const t = (k + 1) / estela.length;
        ctx.beginPath();
        ctx.arc(p.x, p.y, npc.radio * t, 0, Math.PI * 2);
        ctx.fillStyle = colorDe(npc).replace(')', ` / ${t * 0.25})`);
        ctx.fill();
      });
    }

    ctx.beginPath();
    ctx.arc(npc.x, npc.y, npc.radio, 0, Math.PI * 2);
    ctx.fillStyle = colorDe(npc);
    ctx.shadowColor = colorDe(npc);
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    if (controles.vectores.checked) {
      ctx.beginPath();
      ctx.moveTo(npc.x, npc.y);
      ctx.lineTo(npc.x + Math.cos(npc.direccion) * npc.radio * 2.2, npc.y + Math.sin(npc.direccion) * npc.radio * 2.2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  estelas.length = npcs.length;
  $('contador').textContent = npcs.length;
}

// Contador de fotogramas por segundo
let fotogramas = 0;
let ultimoSegundo = performance.now();
function contarFps(ahora) {
  fotogramas++;
  if (ahora - ultimoSegundo >= 1000) {
    $('fps').textContent = fotogramas;
    fotogramas = 0;
    ultimoSegundo = ahora;
  }
}

// Bucle con el motor JavaScript. La física se escala por el tiempo real transcurrido
// (referencia: 60 fps), así va igual de rápida en una pantalla de 60 Hz que en una de 144 Hz.
let ultimoFotograma = performance.now();
function bucleJs(ahora) {
  const dt = Math.min((ahora - ultimoFotograma) / (1000 / 60), 3);
  ultimoFotograma = ahora;
  if (!enPausa) {
    mundo.paso({
      factor: +controles.velocidad.value * dt,
      deambular: +controles.deambular.value * dt,
      colisiones: controles.colisiones.checked,
    });
  }
  dibujar(mundo.npcs);
  contarFps(ahora);
  requestAnimationFrame(bucleJs);
}

// Bucle con el motor Python: pide cada paso a la API de Flask
async function buclePython() {
  if (!enPausa) {
    const datos = await (await fetch(`api/paso?colisiones=${controles.colisiones.checked ? 1 : 0}`)).json();
    dibujar(datos.npcs);
  }
  contarFps(performance.now());
  setTimeout(buclePython, 1000 / 40);
}

async function reiniciar() {
  const cantidad = +controles.cantidad.value;
  estelas = [];
  if (motorPython) {
    await fetch('api/reiniciar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cantidad }) });
  } else {
    mundo = new Mundo(cantidad);
  }
}

// ------------------------- Eventos -------------------------
const etiquetas = {
  cantidad: (v) => v,
  velocidad: (v) => `${v}×`,
  deambular: (v) => (+v).toFixed(2),
};
for (const [id, formato] of Object.entries(etiquetas)) {
  controles[id].addEventListener('input', () => ($(`valor-${id}`).textContent = formato(controles[id].value)));
}
controles.cantidad.addEventListener('change', reiniciar);
$('reiniciar').addEventListener('click', reiniciar);
$('pausa').addEventListener('click', () => {
  enPausa = !enPausa;
  $('pausa').textContent = enPausa ? '▶ Reanudar' : '⏸ Pausa';
});
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    $('pausa').click();
  }
});

// Clic en el escenario: añade un personaje en ese punto (motor JavaScript)
lienzo.addEventListener('click', (e) => {
  if (motorPython) return;
  const r = lienzo.getBoundingClientRect();
  mundo.npcs.push(Npc.aleatorio(((e.clientX - r.left) / r.width) * ANCHO, ((e.clientY - r.top) / r.height) * ALTO));
  $('pista').style.opacity = 0;
});

// ------------------------- Arranque -------------------------
// Si existe la API de Flask se usa el motor Python; si no (p. ej. GitHub Pages), el de JavaScript.
(async () => {
  try {
    const respuesta = await fetch('api/estado', { signal: AbortSignal.timeout(800) });
    motorPython = respuesta.ok && (await respuesta.json()).motor === 'python';
  } catch {
    motorPython = false;
  }
  $('motor').textContent = `Motor: ${motorPython ? 'Python · Flask' : 'JavaScript'}`;
  $('motor').classList.add(motorPython ? 'python' : 'js');

  if (motorPython) {
    // En modo Python la velocidad, el deambular y los clics los decide el servidor
    ['velocidad', 'deambular'].forEach((id) => (controles[id].disabled = true));
    $('pista').textContent = 'La física se está calculando en Python';
    await reiniciar();
    buclePython();
  } else {
    requestAnimationFrame(bucleJs);
  }
})();
