#!/usr/bin/env python3
"""
==============================================================================
  DESAFIANDO A LA PATRIA MILAGRO — generar_sonidos.py
  Toda la música y los efectos se crean con matemáticas (síntesis):
  cumbia original con tambor alegre, llamador, guache, bajo y gaita.
  Nada descargado, nada con derechos de autor.

  USO:   python scripts/generar_sonidos.py    (necesita numpy y ffmpeg)
==============================================================================
"""
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
SALIDA = Path(__file__).resolve().parent.parent / "juego" / "audio"
rng = np.random.default_rng(2026)


# ----------------------------------------------------------------------------
#  Herramientas básicas
# ----------------------------------------------------------------------------
def tiempo(seg):
    return np.arange(int(seg * SR)) / SR


def nota(nombre):
    """'A3' -> frecuencia en Hz"""
    nombres = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3,
               "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    letra, octava = nombre[:-1], int(nombre[-1])
    return 440.0 * 2 ** ((nombres[letra] + (octava - 4) * 12) / 12)


def paso_bajo(x, corte):
    """Filtro paso-bajo de un polo. corte puede ser número o arreglo (filtro que se mueve)."""
    corte = np.broadcast_to(np.asarray(corte, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * corte / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def paso_bajo_rapido(x, corte):
    """Paso-bajo fijo usando FFT (para señales largas)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / corte) ** 4)
    return np.fft.irfft(X, len(x))


def reverb(x, segundos=2.5, mezcla=0.35):
    """Reverb por convolución con ruido que decae (en estéreo)."""
    n = int(segundos * SR)
    t = np.arange(n) / SR
    salida = []
    for canal in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 4.5 / segundos)
        ir = paso_bajo_rapido(ir, 6000)
        ir /= np.sqrt(np.sum(ir ** 2))
        L = len(x) + n
        y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[: len(x)]
        salida.append(x * (1 - mezcla) + y * mezcla)
    return np.stack(salida, axis=1)


def envolvente(n, ataque, caida):
    e = np.ones(n)
    a = int(ataque * SR)
    c = int(caida * SR)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if c:
        e[-c:] *= np.linspace(1, 0, c) ** 2
    return e


def normalizar(x, pico=0.9):
    m = np.max(np.abs(x))
    return x if m == 0 else x / m * pico


def a_estereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def loop_perfecto(x, cruce=3.0):
    """Mezcla el final con el principio para que el loop no se note."""
    n = int(cruce * SR)
    x = x.copy()
    f = np.linspace(0, 1, n)[:, None] if x.ndim == 2 else np.linspace(0, 1, n)
    x[:n] = x[:n] * f + x[-n:] * (1 - f)
    return x[:-n]


def guardar(nombre, x):
    x = a_estereo(normalizar(x))
    SALIDA.mkdir(parents=True, exist_ok=True)
    wav = SALIDA / f"{nombre}.wav"
    datos = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(datos.tobytes())
    if shutil.which("ffmpeg"):
        mp3 = SALIDA / f"{nombre}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                        "-codec:a", "libmp3lame", "-q:a", "3", str(mp3)], check=True)
        wav.unlink()
        print(f"  ✓ {mp3.name}")
    else:
        print(f"  ✓ {wav.name}  (instala ffmpeg para tener .mp3)")



# ----------------------------------------------------------------------------
#  Utilidades
# ----------------------------------------------------------------------------
def mezclar_en(destino, sonido, inicio, vol=1.0):
    i = int(inicio * SR)
    if i >= len(destino):
        return
    fin = min(len(destino), i + len(sonido))
    destino[i:fin] += sonido[: fin - i] * vol


def ruido(n):
    return rng.standard_normal(n)


def pasa_altos(x, corte):
    return x - paso_bajo_rapido(x, corte)


# ----------------------------------------------------------------------------
#  Instrumentos de cumbia
# ----------------------------------------------------------------------------
def guache(fuerte=False):
    """Guache / maracas: ráfaga corta de ruido agudo."""
    t = tiempo(0.09)
    x = pasa_altos(ruido(len(t)), 4500) * np.exp(-t * (45 if fuerte else 70))
    return x * (1.0 if fuerte else 0.55)


def llamador():
    """Tambor llamador: golpe grave y seco en el contratiempo."""
    t = tiempo(0.35)
    x = np.sin(2 * np.pi * (95 + 60 * np.exp(-t * 40)) * t) * np.exp(-t * 14)
    x += paso_bajo_rapido(ruido(len(t)), 900) * np.exp(-t * 40) * 0.5
    return x


def alegre(tono=1.0, fuerza=1.0):
    """Tambor alegre: el que 'improvisa', más agudo."""
    t = tiempo(0.25)
    f = 210 * tono
    x = np.sin(2 * np.pi * (f + 90 * np.exp(-t * 50)) * t) * np.exp(-t * 18)
    x += pasa_altos(ruido(len(t)), 1500) * np.exp(-t * 60) * 0.35
    return x * fuerza


def bajo(f, dur):
    t = tiempo(dur)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.15 * np.sin(2 * np.pi * 3 * f * t)
    return x * np.exp(-t * 3) * envolvente(len(t), 0.005, 0.05)


def gaita(f, dur, vibrato=5.5):
    """Gaita (flauta indígena de la cumbia): seno con vibrato y soplo."""
    t = tiempo(dur)
    vib = 1 + 0.012 * np.sin(2 * np.pi * vibrato * t) * np.clip(t * 4, 0, 1)
    fase = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(fase) + 0.25 * np.sin(2 * fase) + 0.08 * np.sin(3 * fase)
    soplo = pasa_altos(ruido(len(t)), 2500) * 0.06
    return (x + soplo) * envolvente(len(t), 0.04, min(0.12, dur * 0.4))


def acordeon(fs, dur):
    """Golpecito de acordeón (vallenatero) para los contratiempos."""
    t = tiempo(dur)
    x = np.zeros_like(t)
    for f in fs:
        for d in (1.0, 1.006):        # dos lengüetas un poco desafinadas
            ph = 2 * np.pi * f * d * t
            x += np.sign(np.sin(ph)) * 0.25 + np.sin(ph) * 0.5
    return paso_bajo_rapido(x, 3200) * envolvente(len(t), 0.01, dur * 0.5)


ACORDES = {"Am": ["A3", "C4", "E4"], "E": ["E3", "G#3", "B3"], "Dm": ["D3", "F3", "A3"], "G": ["G3", "B3", "D4"],
           "C": ["C3", "E3", "G3"], "Em": ["E3", "G3", "B3"], "B": ["B2", "D#3", "F#3"]}


def cumbia(bpm=100, progresion=("Am", "E", "E", "Am", "Dm", "Am", "E", "Am"), melodia=None, oscura=False):
    negra = 60 / bpm
    compas = negra * 2                         # cumbia en 2/4
    total = compas * len(progresion) * 2       # dos vueltas
    x = np.zeros(int((total + 3) * SR))
    for vuelta in range(2):
        for i, ac in enumerate(progresion):
            t0 = (vuelta * len(progresion) + i) * compas
            notas = ACORDES[ac]
            raiz = nota(notas[0]) / 2
            # bajo: tiempo 1 y "y" del 2 (síncopa típica)
            mezclar_en(x, bajo(raiz, negra * 0.9), t0, 0.9)
            mezclar_en(x, bajo(raiz * 1.5, negra * 0.45), t0 + negra * 1.5, 0.7)
            # guache: semicorcheas con acento en el contratiempo
            for k in range(8):
                mezclar_en(x, guache(fuerte=(k % 2 == 1)), t0 + k * negra / 4, 0.5)
            # llamador en el contratiempo de cada tiempo
            mezclar_en(x, llamador(), t0 + negra * 0.5, 0.8)
            mezclar_en(x, llamador(), t0 + negra * 1.5, 0.8)
            # tambor alegre: repique que varía
            for k in range(4):
                if rng.random() < (0.55 if not oscura else 0.35):
                    mezclar_en(x, alegre(1 + rng.choice([0, 0.2, 0.45]), 0.6 + 0.4 * rng.random()), t0 + k * negra / 2 + rng.choice([0, negra / 4]), 0.55)
            # acordeón en los contratiempos
            if not oscura:
                for k in (0.5, 1.5):
                    mezclar_en(x, acordeon([nota(n) for n in notas], negra * 0.35), t0 + negra * k, 0.22)
            else:
                mezclar_en(x, acordeon([nota(n) / 2 for n in notas], compas * 0.95), t0, 0.12)
    # melodía de gaita (original)
    if melodia:
        t = 0.0
        while t < total - 0.5:
            for n, dur in melodia:
                if t >= total - 0.5:
                    break
                if n != "-":
                    mezclar_en(x, gaita(nota(n), dur * negra * 0.95, 4.5 if oscura else 5.5), t, 0.32)
                t += dur * negra
    x = paso_bajo_rapido(x, 9000)
    return loop_perfecto(reverb(normalizar(x), 1.4 if not oscura else 2.8, 0.18 if not oscura else 0.35), 1.0)


MELODIA_FIESTA = [("E5", 1), ("C5", .5), ("D5", .5), ("E5", 1), ("A4", 1), ("-", .5), ("G#4", .5), ("B4", 1), ("E5", 1), ("D5", 1),
                  ("C5", .5), ("B4", .5), ("A4", 1), ("C5", 1), ("E5", .5), ("F5", .5), ("E5", 1), ("D5", .5), ("C5", .5), ("B4", 2), ("-", 2),
                  ("A5", 1), ("G5", .5), ("F5", .5), ("E5", 1), ("C5", 1), ("D5", .5), ("E5", .5), ("D5", .5), ("B4", .5), ("A4", 2), ("-", 2)]
MELODIA_MISTERIO = [("E4", 2), ("F4", 1), ("E4", 1), ("D#4", 2), ("-", 2), ("B4", 2), ("C5", 1), ("B4", 1), ("A4", 3), ("-", 1),
                    ("E5", 1.5), ("D5", .5), ("C5", 1), ("B4", 1), ("A4", 2), ("G#4", 2), ("-", 4)]


# ----------------------------------------------------------------------------
#  Efectos
# ----------------------------------------------------------------------------
def barrido(f0, f1, dur, forma="seno"):
    t = tiempo(dur)
    f = f0 * (f1 / f0) ** (t / dur)
    fase = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(fase) if forma == "seno" else np.sign(np.sin(fase)) * 0.5)


def arepa():
    x = np.zeros(int(0.8 * SR))
    for i, n in enumerate(["C5", "E5", "G5", "C6"]):
        t = tiempo(0.35)
        mezclar_en(x, np.sin(2 * np.pi * nota(n) * t) * np.exp(-t * 8), i * 0.07, 0.6)
    t = tiempo(0.8)
    x += pasa_altos(ruido(len(t)), 5000) * np.exp(-t * 4) * 0.12        # "chisss" de la parrilla
    return reverb(x, 0.8, 0.2)


def nivel():
    x = np.zeros(int(2.2 * SR))
    notas = ["C5", "E5", "G5", "C6", "G5", "C6", "E6"]
    tiempos = [0, 0.12, 0.24, 0.36, 0.6, 0.72, 0.9]
    for n, t0 in zip(notas, tiempos):
        t = tiempo(0.9)
        tono = np.sign(np.sin(2 * np.pi * nota(n) * t)) * 0.25 + np.sin(2 * np.pi * nota(n) * t) * 0.4
        mezclar_en(x, tono * np.exp(-t * 4), t0)
    mezclar_en(x, alegre(1.2), 0.9, 0.8)
    mezclar_en(x, llamador(), 0.9, 0.9)
    return reverb(x, 1.5, 0.25)


def pito():
    """Pito de agente de tránsito: dos pitazos con trino."""
    x = np.zeros(int(0.9 * SR))
    for t0, d in [(0, 0.22), (0.32, 0.45)]:
        t = tiempo(d)
        f = 2900 + 180 * np.sign(np.sin(2 * np.pi * 32 * t))
        tono = np.sin(2 * np.pi * np.cumsum(f) / SR) + pasa_altos(ruido(len(t)), 3000) * 0.15
        mezclar_en(x, tono * envolvente(len(t), 0.01, 0.04), t0, 0.6)
    return x


def ladrido():
    x = np.zeros(int(0.8 * SR))
    for t0 in (0, 0.28):
        t = tiempo(0.18)
        f = 520 * np.exp(-t * 4)
        voz = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + ruido(len(t)) * 0.3
        voz = paso_bajo_rapido(voz, 2200) - paso_bajo_rapido(voz, 300)
        mezclar_en(x, voz * envolvente(len(t), 0.005, 0.08), t0)
    return np.tanh(x * 2)


def moto():
    t = tiempo(1.6)
    rpm = 60 + 70 * np.clip(t / 0.8, 0, 1) ** 0.6
    fase = 2 * np.pi * np.cumsum(rpm) / SR
    x = (np.sign(np.sin(fase)) * 0.5 + np.sin(fase * 2) * 0.3) * (1 + 0.3 * np.sin(fase * 0.5))
    x = paso_bajo_rapido(x + ruido(len(t)) * 0.15, 1800)
    return x * envolvente(len(t), 0.05, 0.5)


def bramido():
    t = tiempo(1.3)
    f = 85 + 25 * np.sin(np.pi * t / 1.3)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = paso_bajo_rapido(saw + ruido(len(t)) * 0.4, 700)
    return np.tanh(x * 2.5) * envolvente(len(t), 0.1, 0.5)


def lamento():
    """Llanto lejano (fantasmal), sin palabras."""
    t = tiempo(2.6)
    f = 520 * (1 - 0.35 * np.clip(t / 2.6, 0, 1)) * (1 + 0.03 * np.sin(2 * np.pi * 6 * t))
    fase = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(fase) + 0.4 * np.sin(2 * fase + 0.5) + 0.1 * np.sin(3 * fase)
    x *= (0.6 + 0.4 * np.sin(2 * np.pi * 1.2 * t)) * envolvente(len(t), 0.3, 0.8)
    return reverb(x, 3.0, 0.5)


def bip(f, dur):
    t = tiempo(dur)
    return (np.sign(np.sin(2 * np.pi * f * t)) * 0.35 + np.sin(2 * np.pi * f * t) * 0.3) * envolvente(len(t), 0.005, 0.05)


def derrota():
    x = np.zeros(int(2.6 * SR))
    for i, n in enumerate(["G4", "F#4", "F4", "E4"]):
        d = 0.35 if i < 3 else 1.2
        t = tiempo(d)
        f = nota(n) * (1 - (0.04 * t / d if i == 3 else 0))
        tono = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
        mezclar_en(x, paso_bajo_rapido(tono, 1800) * envolvente(len(t), 0.02, 0.1) * (1 + 0.2 * np.sin(2 * np.pi * 6 * t) * (i == 3)), i * 0.4, 0.5)
    return reverb(x, 1.2, 0.2)


def victoria():
    x = np.zeros(int(3.6 * SR))
    melodia = [("C5", 0, .2), ("C5", .2, .2), ("C5", .4, .2), ("C5", .6, .5), ("G#4", 1.1, .5), ("A#4", 1.6, .5), ("C5", 2.1, .25), ("A#4", 2.35, .2), ("C5", 2.6, 1.0)]
    for n, t0, d in melodia:
        t = tiempo(d)
        tono = np.sign(np.sin(2 * np.pi * nota(n) * t)) * 0.3 + np.sin(2 * np.pi * nota(n) * 2 * t) * 0.2
        mezclar_en(x, tono * envolvente(len(t), 0.01, 0.06), t0)
    for k in range(12):
        mezclar_en(x, alegre(1 + (k % 3) * 0.2), 2.1 + k * 0.1, 0.4)
    return reverb(x, 1.6, 0.25)


def unirse():
    x = np.zeros(int(0.6 * SR))
    for i, n in enumerate(["G5", "C6"]):
        t = tiempo(0.4)
        mezclar_en(x, np.sin(2 * np.pi * nota(n) * t) * np.exp(-t * 8), i * 0.1, 0.6)
    return x


def clic():
    t = tiempo(0.08)
    return np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 60)


# ----------------------------------------------------------------------------
#  VALLENATO ORIGINAL (al estilo de la música vieja colombiana, melodías propias)
#  acordeón de botones (3 lengüetas: "musette"), caja vallenata, guacharaca y bajo
# ----------------------------------------------------------------------------
def acordeon_nota(f, dur, fuelle=1.0):
    """Nota de acordeón diatónico: tres lengüetas desafinadas + fuelle."""
    t = tiempo(dur)
    x = np.zeros_like(t)
    for d, v in ((1.0, 0.5), (1.0045, 0.35), (0.9958, 0.35)):
        ph = 2 * np.pi * f * d * t
        # lengüeta: onda rica en armónicos impares y pares
        x += v * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph) + 0.2 * np.sin(4 * ph) + 0.12 * np.sin(5 * ph))
    trem = 1 + 0.06 * np.sin(2 * np.pi * 6.2 * t) * fuelle            # vibración del fuelle
    x = paso_bajo_rapido(x * trem, 4200)
    return x * envolvente(len(t), 0.012, min(0.06, dur * 0.3))


def caja(golpe="abierto"):
    """Caja vallenata: parche de cuero golpeado con la mano."""
    t = tiempo(0.28)
    if golpe == "abierto":
        x = np.sin(2 * np.pi * (180 + 70 * np.exp(-t * 60)) * t) * np.exp(-t * 16)
        x += paso_bajo_rapido(ruido(len(t)), 2500) * np.exp(-t * 45) * 0.4
    elif golpe == "tapado":
        x = np.sin(2 * np.pi * (150 + 40 * np.exp(-t * 80)) * t) * np.exp(-t * 40)
        x += pasa_altos(ruido(len(t)), 1200) * np.exp(-t * 90) * 0.5
    else:  # "borde" / repique
        x = pasa_altos(ruido(len(t)), 2200) * np.exp(-t * 55) * 0.9
        x += np.sin(2 * np.pi * 420 * t) * np.exp(-t * 50) * 0.4
    return x


def guacharaca(largo=False):
    """Guacharaca: raspado (ruido con 'dientes' de la caña)."""
    dur = 0.22 if largo else 0.08
    t = tiempo(dur)
    dientes = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (110 if largo else 160) * t))
    x = pasa_altos(ruido(len(t)), 3000) * dientes
    return x * envolvente(len(t), 0.01, dur * 0.6) * (0.8 if largo else 0.6)


ACORDES_V = {"G": (["G3", "B3", "D4"], "G2"), "D": (["F#3", "A3", "D4"], "D2"), "C": (["C4", "E4", "G4"], "C2"),
             "Em": (["E3", "G3", "B3"], "E2"), "Am": (["A3", "C4", "E4"], "A2"), "B7": (["F#3", "A3", "B3"], "B1"),
             "Dm": (["D3", "F3", "A3"], "D2"), "E7": (["E3", "G#3", "D4"], "E2"), "A": (["A3", "C#4", "E4"], "A2")}


def vallenato(bpm, progresion, melodia, vueltas=2, oscuro=False):
    """Ritmo de paseo vallenato en 2/4."""
    negra = 60 / bpm
    compas = negra * 2
    total = compas * len(progresion) * vueltas
    x = np.zeros(int((total + 3) * SR))
    for v in range(vueltas):
        for i, ac in enumerate(progresion):
            t0 = (v * len(progresion) + i) * compas
            notas, raiz = ACORDES_V[ac]
            fr = nota(raiz)
            # bajo: 1 y 2 alternando raíz y quinta (paseo)
            mezclar_en(x, bajo(fr, negra * 0.8), t0, 1.0)
            mezclar_en(x, bajo(fr * 1.5, negra * 0.4), t0 + negra, 0.8)
            mezclar_en(x, bajo(fr, negra * 0.4), t0 + negra * 1.5, 0.6)
            # caja: abierto en 1, tapado en el "y", repiques
            mezclar_en(x, caja("abierto"), t0, 0.8)
            mezclar_en(x, caja("tapado"), t0 + negra * 0.5, 0.55)
            mezclar_en(x, caja("abierto"), t0 + negra, 0.7)
            mezclar_en(x, caja("tapado"), t0 + negra * 1.5, 0.55)
            if rng.random() < 0.4:
                mezclar_en(x, caja("borde"), t0 + negra * 1.75, 0.5)
            # guacharaca: largo-corto-corto en cada tiempo
            for k in range(2):
                b = t0 + k * negra
                mezclar_en(x, guacharaca(True), b, 0.45)
                mezclar_en(x, guacharaca(), b + negra * 0.5, 0.4)
                mezclar_en(x, guacharaca(), b + negra * 0.75, 0.35)
            # bajos del acordeón (mano izquierda) en contratiempo
            for k in (0.5, 1.5):
                mezclar_en(x, acordeon_nota(nota(notas[0]) / 2, negra * 0.3) + acordeon_nota(nota(notas[1]) / 2, negra * 0.3), t0 + negra * k, 0.18 if not oscuro else 0.1)
    # mano derecha del acordeón: melodía con terceras (como en los vallenatos viejos)
    t = 0.0
    while t < total - 0.3:
        for n, dur in melodia:
            if t >= total - 0.3:
                break
            if n != "-":
                f = nota(n)
                d = dur * negra
                s = acordeon_nota(f, d * 0.97)
                if dur >= 1 and not oscuro:
                    s = s + 0.6 * acordeon_nota(f * 2 ** (-4 / 12), d * 0.97)       # tercera abajo
                # adorno: floreo rápido al inicio de notas largas
                if dur >= 1.5:
                    mezclar_en(x, acordeon_nota(f * 2 ** (2 / 12), negra * 0.12), t, 0.25)
                    t_off = negra * 0.12
                else:
                    t_off = 0
                mezclar_en(x, s, t + t_off, 0.42 if not oscuro else 0.32)
            t += dur * negra
    x = paso_bajo_rapido(x, 8500)
    return loop_perfecto(reverb(normalizar(x), 1.2 if not oscuro else 2.4, 0.16 if not oscuro else 0.32), 1.0)


MELODIA_PASEO = [("D5", .5), ("E5", .5), ("D5", .5), ("B4", .5), ("G4", 1), ("A4", .5), ("B4", .5), ("C5", 1), ("B4", .5), ("A4", .5), ("F#4", 1.5), ("-", .5),
                 ("A4", .5), ("B4", .5), ("C5", .5), ("D5", .5), ("E5", 1), ("D5", .5), ("C5", .5), ("B4", .5), ("A4", .5), ("B4", .5), ("G4", .5), ("G4", 2),
                 ("B4", .5), ("D5", .5), ("G5", 1), ("F#5", .5), ("E5", .5), ("D5", 1), ("C5", .5), ("B4", .5), ("A4", 1.5), ("-", .5),
                 ("F#4", .5), ("A4", .5), ("D5", 1), ("C5", .5), ("B4", .5), ("A4", .5), ("G4", .5), ("F#4", .5), ("A4", .5), ("G4", 2)]
MELODIA_SON = [("A4", 1), ("C5", .5), ("B4", .5), ("A4", 1), ("E4", 1), ("F4", .5), ("E4", .5), ("D4", .5), ("E4", .5), ("A4", 2),
               ("C5", .5), ("D5", .5), ("E5", 1.5), ("D5", .5), ("C5", .5), ("B4", .5), ("G#4", 1), ("A4", 1), ("B4", 1), ("E4", 2),
               ("E5", 1), ("D5", .5), ("C5", .5), ("B4", 1), ("A4", 1), ("G#4", .5), ("A4", .5), ("B4", .5), ("E4", .5), ("A4", 3), ("-", 1)]


# ----------------------------------------------------------------------------
#  Efectos realistas para la primera persona
# ----------------------------------------------------------------------------
def formante(x, fs, ancho=120):
    """Filtro de banda aproximado (para voz y respiración)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = np.zeros_like(f)
    for fc, g in fs:
        H += g * np.exp(-0.5 * ((f - fc) / ancho) ** 2)
    return np.fft.irfft(X * H, len(x))


def salto_real():
    """Impulso del salto: suela que raspa + 'jah' del aliento + ropa."""
    x = np.zeros(int(0.5 * SR))
    t = tiempo(0.09)
    raspon = pasa_altos(ruido(len(t)), 1800) * np.exp(-t * 35)
    mezclar_en(x, raspon, 0.0, 0.7)
    t2 = tiempo(0.28)
    aliento = formante(ruido(len(t2)), [(700, 1), (1200, 0.7), (2600, 0.3)], 180)
    voz = np.sin(2 * np.pi * (180 - 40 * t2) * t2) * 0.25 + np.sin(2 * np.pi * (360 - 80 * t2) * t2) * 0.1
    mezclar_en(x, (aliento + voz) * envolvente(len(t2), 0.015, 0.2), 0.02, 0.9)
    t3 = tiempo(0.35)
    ropa = paso_bajo_rapido(pasa_altos(ruido(len(t3)), 600), 3500) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 7 * t3))) * envolvente(len(t3), 0.05, 0.25)
    mezclar_en(x, ropa, 0.05, 0.35)
    return x


def aterrizaje():
    """Caída al piso: golpe grave de los dos pies + gravilla + exhalación."""
    x = np.zeros(int(0.6 * SR))
    t = tiempo(0.3)
    golpe = np.sin(2 * np.pi * (60 + 80 * np.exp(-t * 40)) * t) * np.exp(-t * 18)
    golpe += paso_bajo_rapido(ruido(len(t)), 700) * np.exp(-t * 30) * 0.8
    mezclar_en(x, golpe, 0, 1.0)
    mezclar_en(x, golpe * 0.6, 0.025, 1.0)
    t2 = tiempo(0.25)
    grava = pasa_altos(ruido(len(t2)), 3500) * np.exp(-t2 * 18) * (rng.random(len(t2)) > 0.85)
    mezclar_en(x, grava, 0.01, 0.6)
    t3 = tiempo(0.25)
    mezclar_en(x, formante(ruido(len(t3)), [(500, 1), (1000, 0.5)], 150) * envolvente(len(t3), 0.02, 0.2), 0.05, 0.4)
    return x


def paso(variante=0):
    """Paso en andén de concreto (zapato de goma)."""
    rng2 = np.random.default_rng(100 + variante)
    t = tiempo(0.18)
    tacon = np.sin(2 * np.pi * (90 + 40 * rng2.random()) * t) * np.exp(-t * 55)
    suela = pasa_altos(rng2.standard_normal(len(t)), 1500 + 500 * variante) * np.exp(-t * (30 + 10 * variante))
    return tacon * 0.9 + suela * 0.5


def latido():
    x = np.zeros(int(0.9 * SR))
    for k, (ini, v) in enumerate(((0, 1.0), (0.22, 0.75))):
        t = tiempo(0.25)
        g = np.sin(2 * np.pi * (48 + 30 * np.exp(-t * 30)) * t) * np.exp(-t * 16)
        mezclar_en(x, g, ini, v)
    return paso_bajo_rapido(x, 300)


def respiracion():
    """Jadeo de cansancio (se usa en loop cuando se acaba la energía)."""
    total = 2.4
    x = np.zeros(int(total * SR))
    for k in range(4):
        t = tiempo(0.32)
        inh = formante(ruido(len(t)), [(1600, 0.6), (2800, 0.5)], 300) * envolvente(len(t), 0.1, 0.15)
        t2 = tiempo(0.4)
        exh = formante(ruido(len(t2)), [(650, 1), (1100, 0.6)], 200) * envolvente(len(t2), 0.03, 0.3)
        mezclar_en(x, inh, k * 0.6, 0.5)
        mezclar_en(x, exh, k * 0.6 + 0.28, 0.8)
    return x


def susto():
    """Golpe de miedo: cuerdas disonantes + golpe grave + grito metálico."""
    t = tiempo(1.6)
    x = np.zeros_like(t)
    for f in (233, 247, 262, 466, 494, 988, 1047):
        ph = 2 * np.pi * f * t * (1 + 0.004 * np.sin(2 * np.pi * 7 * t))
        x += np.sign(np.sin(ph)) * 0.12 + np.sin(ph) * 0.1
    x = paso_bajo_rapido(x, 6000) * np.exp(-t * 2.2)
    x += np.sin(2 * np.pi * (45 + 60 * np.exp(-t * 12)) * t) * np.exp(-t * 3) * 1.2
    x += pasa_altos(ruido(len(t)), 2000) * np.exp(-t * 6) * 0.4
    return reverb(normalizar(x), 2.0, 0.3)


def gruñido():
    t = tiempo(1.1)
    f = 70 + 15 * np.sin(2 * np.pi * 3 * t)
    fase = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(fase)) * 0.5 + np.sin(fase * 2) * 0.3
    x *= 0.6 + 0.4 * rng.random(len(t))
    x = formante(x, [(300, 1), (700, 0.6), (1400, 0.3)], 160)
    return x * envolvente(len(t), 0.1, 0.4)


def estacion():
    """Timbre de estación: din-don (llegaste a la salida)."""
    x = np.zeros(int(2.2 * SR))
    for k, n in enumerate(("E5", "C5", "G5")):
        t = tiempo(1.4)
        f = nota(n)
        s = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 4)) * np.exp(-t * 2.5)
        mezclar_en(x, s, k * 0.35, 0.8)
    return reverb(x, 1.6, 0.25)


def linterna():
    t = tiempo(0.06)
    return (np.sin(2 * np.pi * 2500 * t) + pasa_altos(ruido(len(t)), 3000)) * np.exp(-t * 90)


def ambiente_ciudad():
    """Ciudad de fondo: rumor de tráfico lejano, pitos, viento."""
    dur = 24
    t = tiempo(dur)
    x = paso_bajo_rapido(ruido(len(t)), 220) * 0.8
    x += paso_bajo_rapido(ruido(len(t)), 900) * (0.25 + 0.15 * np.sin(2 * np.pi * 0.07 * t))
    for k in range(7):
        ini = rng.random() * (dur - 1)
        tt = tiempo(0.25 + rng.random() * 0.3)
        f = 380 + rng.random() * 160
        pito_ = (np.sign(np.sin(2 * np.pi * f * tt)) * 0.3 + np.sin(2 * np.pi * f * 1.26 * tt) * 0.3) * envolvente(len(tt), 0.01, 0.05)
        mezclar_en(x, paso_bajo_rapido(pito_, 1800), ini, 0.12)
    return loop_perfecto(reverb(normalizar(x), 2.5, 0.4), 2.0)


# ----------------------------------------------------------------------------
#  Gente y tráfico (NPCs)
# ----------------------------------------------------------------------------
def grito(tono=1.0):
    """'¡Aaay!' de un transeúnte asustado: voz con formantes de 'a' que sube y baja."""
    dur = 0.75
    t = tiempo(dur)
    f0 = (300 + 160 * np.sin(np.pi * t / dur) - 80 * t) * tono
    fase = 2 * np.pi * np.cumsum(f0 * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))) / SR
    voz = sum(np.sin(k * fase) / k ** 0.9 for k in range(1, 18))
    voz = formante(voz, [(850 * tono, 1.0), (1250 * tono, 0.7), (2800, 0.25)], 140)
    aire = formante(ruido(len(t)), [(900, 0.3), (2500, 0.2)], 300)
    return (voz + aire * 0.15) * envolvente(len(t), 0.03, 0.25)


def bocina():
    """Pito de carro (dos tonos desafinados, como los taxis)."""
    dur = 0.55
    t = tiempo(dur)
    x = np.zeros_like(t)
    for f in (415, 523):
        x += np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * 2 * t) * 0.15
    x = paso_bajo_rapido(x, 2600)
    return x * envolvente(len(t), 0.01, 0.06)


def frenazo():
    dur = 0.9
    t = tiempo(dur)
    f = 2300 + 300 * np.sin(2 * np.pi * 9 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + pasa_altos(ruido(len(t)), 3000) * 0.4
    return x * envolvente(len(t), 0.02, 0.4)


def motor_carro():
    """Motor que pasa (para cuando un carro va cerca)."""
    dur = 1.6
    t = tiempo(dur)
    f = 48 + 18 * np.sin(np.pi * t / dur)
    fase = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(fase)) * 0.3 + np.sin(fase * 2) * 0.3 + paso_bajo_rapido(ruido(len(t)), 400) * 0.6
    x = paso_bajo_rapido(x, 900)
    return x * np.sin(np.pi * t / dur) ** 2


def gente():
    """Murmullo de gente en la calle (loop)."""
    dur = 12
    x = np.zeros(int(dur * SR))
    for k in range(70):
        ini = rng.random() * (dur - 0.6)
        n = rng.uniform(0.15, 0.45)
        t = tiempo(n)
        f0 = rng.uniform(110, 260)
        fase = 2 * np.pi * f0 * t * (1 + 0.05 * np.sin(2 * np.pi * rng.uniform(3, 7) * t))
        voz = sum(np.sin(j * fase) / j for j in range(1, 10))
        voz = formante(voz, [(rng.choice([500, 700, 900]), 1), (rng.choice([1100, 1500, 2200]), 0.6)], 160)
        mezclar_en(x, voz * envolvente(len(t), 0.03, n * 0.4), ini, rng.uniform(0.05, 0.15))
    x = paso_bajo_rapido(x, 3000)
    return loop_perfecto(reverb(normalizar(x), 1.5, 0.35), 1.0)


MELODIA_PUYA = [("A4", .5), ("D5", .5), ("F#5", .5), ("E5", .5), ("D5", .5), ("C#5", .5), ("D5", 1), ("A4", .5), ("B4", .5), ("C#5", .5), ("E5", .5), ("D5", 1.5), ("-", .5),
                ("F#5", .5), ("G5", .5), ("A5", 1), ("G5", .5), ("F#5", .5), ("E5", .5), ("D5", .5), ("E5", .5), ("C#5", .5), ("A4", 2),
                ("D5", .5), ("E5", .5), ("F#5", .5), ("D5", .5), ("G5", 1), ("F#5", .5), ("E5", .5), ("D5", .5), ("C#5", .5), ("B4", .5), ("C#5", .5), ("D5", 2)]
ACORDES_V.update({"D_": (["D4", "F#4", "A4"], "D2"), "A7": (["C#4", "E4", "G4"], "A2"), "G_": (["D4", "G4", "B4"], "G2")})


# ----------------------------------------------------------------------------
#  MÁS MÚSICA COLOMBIANA (todo original): champeta, salsa caleña, porro, joropo
# ----------------------------------------------------------------------------
def pulsada(f, dur, brillo=0.5, decaimiento=0.996):
    """Cuerda pulsada (algoritmo Karplus-Strong): guitarra, cuatro, arpa."""
    n = int(dur * SR)
    periodo = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, periodo)
    if brillo < 1:
        buf = np.convolve(buf, np.ones(3) / 3, mode="same") * (1 - brillo) + buf * brillo
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % periodo]
        buf[i % periodo] = decaimiento * 0.5 * (buf[i % periodo] + buf[(i + 1) % periodo])
    return out * envolvente(n, 0.002, min(0.05, dur * 0.3))


def bombo(f=55):
    t = tiempo(0.4)
    return np.sin(2 * np.pi * (f + 90 * np.exp(-t * 35)) * t) * np.exp(-t * 9)


def palmas():
    t = tiempo(0.18)
    x = np.zeros_like(t)
    for k, d in enumerate((0, 0.008, 0.017)):
        i = int(d * SR)
        m = len(t) - i
        x[i:] += pasa_altos(ruido(m), 1200) * np.exp(-np.arange(m) / SR * 40) * (0.6 if k else 1)
    return x


def campana(f=820):
    t = tiempo(0.25)
    return (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.48 * t)) * np.exp(-t * 18)


def clave():
    t = tiempo(0.08)
    return np.sin(2 * np.pi * 2500 * t) * np.exp(-t * 70)


def conga(tono=1.0, abierta=True):
    t = tiempo(0.3)
    f = 220 * tono
    x = np.sin(2 * np.pi * (f + 40 * np.exp(-t * 60)) * t) * np.exp(-t * (14 if abierta else 40))
    return x + pasa_altos(ruido(len(t)), 2000) * np.exp(-t * 80) * 0.3


def metal(f, dur, brillo=1.0):
    """Trompeta / trombón / clarinete sintético (diente de sierra filtrado)."""
    t = tiempo(dur)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 3, 0, 1)
    fase = np.cumsum(f * vib) / SR
    x = 2 * (fase % 1) - 1
    x = paso_bajo_rapido(x, 1800 + 2500 * brillo)
    return x * envolvente(len(t), 0.03, min(0.08, dur * 0.4))


def piano(fs, dur):
    t = tiempo(dur)
    x = np.zeros_like(t)
    for f in fs:
        x += (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) + 0.15 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 4)
    return x * envolvente(len(t), 0.003, 0.05)


def melodia_en(x, melodia, negra, total, instrumento, vol):
    t = 0.0
    while t < total - 0.3:
        for n, dur in melodia:
            if t >= total - 0.3:
                break
            if n != "-":
                mezclar_en(x, instrumento(nota(n), dur * negra * 0.95), t, vol)
            t += dur * negra


def champeta(bpm=104):
    """Champeta (Cartagena / Barranquilla): bombo fuerte, guitarra africana aguda, bajo de picó."""
    negra = 60 / bpm
    prog = [("A2", ["A4", "C#5", "E5"]), ("D2", ["D5", "F#5", "A5"]), ("E2", ["E4", "G#4", "B4"]), ("A2", ["A4", "C#5", "E5"])]
    compas = negra * 4
    total = compas * len(prog) * 2
    x = np.zeros(int((total + 3) * SR))
    for v in range(2):
        for i, (b, ac) in enumerate(prog):
            t0 = (v * len(prog) + i) * compas
            for k in range(4):
                mezclar_en(x, bombo(50), t0 + k * negra, 1.0)
                if k % 2:
                    mezclar_en(x, palmas(), t0 + k * negra, 0.5)
                mezclar_en(x, guache(True), t0 + k * negra + negra / 2, 0.35)
            for k, (o, d) in enumerate(((0, .75), (.75, .25), (1.5, .5), (2, .75), (2.75, .25), (3.5, .5))):
                mezclar_en(x, bajo(nota(b) * (1.5 if k == 3 else 1), d * negra), t0 + o * negra, 0.9)
            # guitarra "soukous": arpegio rapidito en semicorcheas
            for k in range(16):
                f = nota(ac[[0, 1, 2, 1][k % 4]]) * (2 if k % 8 >= 6 else 1)
                mezclar_en(x, pulsada(f, negra * 0.4, 0.9, 0.994), t0 + k * negra / 4, 0.22)
    x = paso_bajo_rapido(x, 9000)
    return loop_perfecto(reverb(normalizar(x), 1.0, 0.12), 1.0)


def salsa(bpm=190):
    """Salsa caleña: clave 2-3, campana, congas, piano montuno, bajo tumbao y metales."""
    negra = 60 / bpm
    prog = [("C", ["C4", "E4", "G4"], "C2"), ("F", ["F4", "A4", "C5"], "F2"), ("G", ["G4", "B4", "D5"], "G2"), ("C", ["C4", "E4", "G4"], "C2")]
    compas = negra * 4
    total = compas * len(prog) * 4
    x = np.zeros(int((total + 3) * SR))
    golpes_clave = [1, 2, 4, 5.5, 7]      # clave 2-3 en corcheas de dos compases (tiempos)
    for v in range(4):
        for i, (_, ac, raiz) in enumerate(prog):
            t0 = (v * len(prog) + i) * compas
            if i % 2 == 0:
                for g in golpes_clave:
                    mezclar_en(x, clave(), t0 + g * negra, 0.5)
            for k in range(8):
                mezclar_en(x, campana(820 if k % 2 == 0 else 650), t0 + k * negra / 2, 0.25)
            mezclar_en(x, conga(1.0, False), t0 + negra * 1.5, 0.5)
            mezclar_en(x, conga(1.0, True), t0 + negra * 3, 0.6)
            mezclar_en(x, conga(1.35, True), t0 + negra * 3.5, 0.6)
            # bajo tumbao: "y" del 2 y el 4
            mezclar_en(x, bajo(nota(raiz), negra * 1.2), t0 + negra * 1.5, 1.0)
            mezclar_en(x, bajo(nota(raiz) * 1.5, negra * 1.0), t0 + negra * 3, 0.9)
            # piano montuno: síncopas
            for o in (0, 0.5, 1.5, 2, 3, 3.5):
                mezclar_en(x, piano([nota(n) for n in ac], negra * 0.4), t0 + o * negra, 0.18)
    MELO = [("E5", 1), ("G5", 1), ("E5", .5), ("D5", .5), ("C5", 1), ("-", 1), ("A5", 1), ("G5", .5), ("F5", .5), ("D5", 1), ("-", 1),
            ("B4", .5), ("D5", .5), ("G5", 1), ("F5", .5), ("D5", .5), ("B4", 1), ("-", 1), ("C5", .5), ("E5", .5), ("G5", 1), ("C6", 1), ("-", 2)]
    melodia_en(x, MELO, negra, total, lambda f, d: metal(f, d, 1.0) + 0.5 * metal(f * 2 ** (-4 / 12), d, 0.7), 0.28)
    x = paso_bajo_rapido(x, 10000)
    return loop_perfecto(reverb(normalizar(x), 1.2, 0.15), 1.0)


def porro(bpm=112):
    """Porro sabanero (banda pelayera de la corraleja): bombo, platillos y metales."""
    negra = 60 / bpm
    prog = [("F", ["F3", "A3", "C4"], "F2"), ("C", ["E3", "G3", "C4"], "C2"), ("C", ["E3", "G3", "C4"], "C2"), ("F", ["F3", "A3", "C4"], "F2")]
    compas = negra * 2
    total = compas * len(prog) * 4
    x = np.zeros(int((total + 3) * SR))
    for v in range(4):
        for i, (_, ac, raiz) in enumerate(prog):
            t0 = (v * len(prog) + i) * compas
            mezclar_en(x, bombo(60), t0, 1.0)
            mezclar_en(x, bombo(60), t0 + negra * 1.5, 0.7)
            for k in range(4):
                mezclar_en(x, pasa_altos(ruido(int(0.15 * SR)), 5000) * np.exp(-tiempo(0.15) * 25), t0 + k * negra / 2, 0.25 if k % 2 else 0.12)
            mezclar_en(x, metal(nota(raiz), negra * 0.8, 0.3), t0, 0.5)                       # bombardino/tuba
            mezclar_en(x, metal(nota(raiz) * 1.5, negra * 0.6, 0.3), t0 + negra, 0.45)
            for o in (0.5, 1.5):
                mezclar_en(x, sum(metal(nota(n), negra * 0.3, 0.5) for n in ac) / 3, t0 + o * negra, 0.35)   # trombones
    MELO = [("C5", .5), ("F5", .5), ("A5", 1), ("G5", .5), ("F5", .5), ("E5", 1), ("G5", 1), ("C5", 1), ("-", 1),
            ("E5", .5), ("G5", .5), ("C6", 1), ("A5", .5), ("G5", .5), ("F5", 1), ("A5", .5), ("G5", .5), ("F5", 2), ("-", 1)]
    melodia_en(x, MELO, negra, total, lambda f, d: metal(f, d, 1.2), 0.32)                     # trompetas
    melodia_en(x, MELO, negra, total, lambda f, d: metal(f / 2, d, 0.6) * 0.6, 0.2)            # clarinete abajo
    x = paso_bajo_rapido(x, 9500)
    return loop_perfecto(reverb(normalizar(x), 1.4, 0.15), 1.0)


def joropo(bpm=165):
    """Joropo llanero: arpa, cuatro rasgueado y maracas, en 3/4 con sabor a llano."""
    negra = 60 / bpm
    prog = [("D", ["D4", "F#4", "A4"], "D2"), ("A", ["C#4", "E4", "A4"], "A1"), ("A", ["C#4", "E4", "A4"], "A1"), ("D", ["D4", "F#4", "A4"], "D2")]
    compas = negra * 3
    total = compas * len(prog) * 4
    x = np.zeros(int((total + 3) * SR))
    for v in range(4):
        for i, (_, ac, raiz) in enumerate(prog):
            t0 = (v * len(prog) + i) * compas
            # bajo del arpa (bordoneo) en 1 y 3
            mezclar_en(x, pulsada(nota(raiz), negra * 1.2, 0.4, 0.997), t0, 0.8)
            mezclar_en(x, pulsada(nota(raiz) * 1.5, negra * 1, 0.4, 0.997), t0 + 2 * negra, 0.6)
            # cuatro rasgueado
            for k, o in enumerate((0, 1, 1.5, 2)):
                for m, n in enumerate(ac):
                    mezclar_en(x, pulsada(nota(n), negra * 0.5, 0.8, 0.993), t0 + o * negra + m * 0.008, 0.12)
            # maracas
            for k in range(6):
                mezclar_en(x, guache(k % 2 == 0), t0 + k * negra / 2, 0.45)
    # arpa: melodía rápida en corcheas (original)
    MELO = [("A5", .5), ("F#5", .5), ("D5", .5), ("F#5", .5), ("A5", .5), ("D6", .5), ("C#6", .5), ("A5", .5), ("E5", .5), ("C#5", .5), ("E5", .5), ("A5", .5),
            ("G5", .5), ("E5", .5), ("C#5", .5), ("E5", .5), ("G5", .5), ("B5", .5), ("A5", .5), ("F#5", .5), ("D5", .5), ("F#5", .5), ("A5", 1)]
    melodia_en(x, MELO, negra, total, lambda f, d: pulsada(f, d * 1.6, 0.95, 0.996), 0.3)
    x = paso_bajo_rapido(x, 10000)
    return loop_perfecto(reverb(normalizar(x), 1.3, 0.16), 1.0)


# ----------------------------------------------------------------------------
#  Espuma de carnaval y El Doctor
# ----------------------------------------------------------------------------
def espuma():
    """¡Psssst! de la lata de espuma."""
    t = tiempo(0.28)
    x = pasa_altos(ruido(len(t)), 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 35 * t))
    x += pasa_altos(ruido(len(t)), 6000) * 0.4
    return x * envolvente(len(t), 0.01, 0.12)


def plop():
    """Espumazo en la cara."""
    t = tiempo(0.3)
    x = np.sin(2 * np.pi * (500 * np.exp(-t * 18) + 120) * t) * np.exp(-t * 14)
    x += paso_bajo_rapido(ruido(len(t)), 2500) * np.exp(-t * 25) * 0.6
    return x


def doctor():
    """Entrada de El Doctor: metales graves y solemnes + redoble."""
    dur = 2.6
    x = np.zeros(int(dur * SR))
    for k, (ac, ini) in enumerate(((["D3", "F3", "A3"], 0.0), (["C#3", "E3", "A3"], 0.7), (["D3", "F3", "A#3"], 1.2))):
        d = 0.6 if k < 2 else 1.4
        s = sum(metal(nota(n), d, 0.7) for n in ac) + metal(nota(ac[0]) / 2, d, 0.4)
        mezclar_en(x, s, ini, 0.35)
    for k in range(18):
        t = tiempo(0.08)
        mezclar_en(x, pasa_altos(ruido(len(t)), 1500) * np.exp(-t * 40), k * 0.035, 0.25 + k * 0.02)
    mezclar_en(x, bombo(45), 1.2, 1.0)
    return reverb(normalizar(x), 2.0, 0.3)


# ----------------------------------------------------------------------------
#  Armas de caricatura: cauchera, tejo y noqueos
# ----------------------------------------------------------------------------
def cauchera():
    """¡Tuang! del caucho de la cauchera."""
    t = tiempo(0.3)
    f = 180 + 420 * np.exp(-t * 25)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)
    x += pasa_altos(ruido(len(t)), 3000) * np.exp(-t * 60) * 0.5
    return x


def lanzar():
    """Zumbido de algo que se tira con fuerza."""
    t = tiempo(0.35)
    x = formante(ruido(len(t)), [(700 + 0 * t[0], 1), (1500, 0.6)], 400)
    return x * np.sin(np.pi * t / 0.35) ** 2


def explosion():
    """¡PUM! de la mecha del tejo: golpe grave + chisporroteo."""
    t = tiempo(1.4)
    x = np.sin(2 * np.pi * (40 + 120 * np.exp(-t * 18)) * t) * np.exp(-t * 4) * 1.2
    x += paso_bajo_rapido(ruido(len(t)), 1200) * np.exp(-t * 5)
    chis = pasa_altos(ruido(len(t)), 4000) * (rng.random(len(t)) > 0.97) * np.exp(-t * 3)
    x += chis * 0.8
    return reverb(normalizar(x), 1.5, 0.25)


def golpe():
    """Golpe de caricatura (¡paf!)."""
    t = tiempo(0.18)
    x = np.sin(2 * np.pi * (300 * np.exp(-t * 30) + 90) * t) * np.exp(-t * 22)
    x += paso_bajo_rapido(ruido(len(t)), 2500) * np.exp(-t * 40) * 0.7
    return x


def noqueo():
    """¡Bonk! + silbido que baja + campanitas (las estrellitas)."""
    x = np.zeros(int(1.4 * SR))
    t = tiempo(0.2)
    mezclar_en(x, np.sin(2 * np.pi * (220 * np.exp(-t * 15) + 80) * t) * np.exp(-t * 18), 0, 1.0)
    t2 = tiempo(0.7)
    f = 1400 * np.exp(-t2 * 2.2) + 300
    mezclar_en(x, np.sin(2 * np.pi * np.cumsum(f) / SR) * envolvente(len(t2), 0.02, 0.2) * 0.35, 0.12, 1.0)
    for k, n in enumerate(("E6", "G6", "B6", "E7")):
        tt = tiempo(0.35)
        mezclar_en(x, np.sin(2 * np.pi * nota(n) * tt) * np.exp(-tt * 9), 0.6 + k * 0.12, 0.25)
    return x


def polvora():
    """Volador de diciembre a lo lejos: silbido que sube, ¡pum! y chispitas."""
    x = np.zeros(int(2.6 * SR))
    t = tiempo(0.7)
    f = 900 + 1800 * t / 0.7
    mezclar_en(x, np.sin(2 * np.pi * np.cumsum(f) / SR) * envolvente(len(t), 0.05, 0.1) * 0.12, 0, 1.0)
    t2 = tiempo(1.6)
    pum = np.sin(2 * np.pi * (45 + 90 * np.exp(-t2 * 14)) * t2) * np.exp(-t2 * 3.5)
    pum += paso_bajo_rapido(ruido(len(t2)), 900) * np.exp(-t2 * 4) * 0.8
    mezclar_en(x, pum, 0.72, 1.0)
    chis = pasa_altos(ruido(len(t2)), 3500) * (rng.random(len(t2)) > 0.985) * np.exp(-t2 * 1.6)
    mezclar_en(x, chis, 0.85, 0.5)
    return reverb(normalizar(x), 2.2, 0.4)


def mona():
    """Campanitas de "¡salió la mona!" del álbum."""
    x = np.zeros(int(1.0 * SR))
    for k, n in enumerate(("C6", "E6", "G6", "C7")):
        tt = tiempo(0.45)
        mezclar_en(x, (np.sin(2 * np.pi * nota(n) * tt) + 0.3 * np.sin(4 * np.pi * nota(n) * tt)) * np.exp(-tt * 7), k * 0.08, 0.35)
    return x


if __name__ == "__main__":
    print(f"Generando sonidos en {SALIDA} ...")
    sonidos = {
        "arepa": arepa, "nivel": nivel,
        "pito": pito, "ladrido": ladrido, "moto": moto, "bramido": bramido,
        "lamento": lamento, "cuenta": lambda: bip(660, 0.18), "ya": lambda: bip(990, 0.5), "derrota": derrota,
        "victoria": victoria, "unirse": unirse, "clic": clic,
    }
    sonidos.update({
        "vallenato": lambda: vallenato(118, ("G", "G", "D", "D", "C", "G", "D", "G"), MELODIA_PASEO),
        "vallenato_noche": lambda: vallenato(96, ("Am", "Am", "E7", "E7", "Dm", "Am", "E7", "Am"), MELODIA_SON, oscuro=True),
        "salto": salto_real, "aterrizaje": aterrizaje, "paso1": lambda: paso(0), "paso2": lambda: paso(1), "paso3": lambda: paso(2),
        "latido": latido, "respiracion": respiracion, "susto": susto, "grunido": gruñido, "estacion": estacion,
        "linterna": linterna, "ciudad": ambiente_ciudad,
        "vallenato_puya": lambda: vallenato(136, ("D_", "D_", "A7", "A7", "G_", "D_", "A7", "D_"), MELODIA_PUYA),
        "grito1": lambda: grito(1.0), "grito2": lambda: grito(1.35), "grito3": lambda: grito(0.75),
        "bocina": bocina, "frenazo": frenazo, "motor": motor_carro, "gente": gente,
        "cumbia": lambda: cumbia(100, melodia=MELODIA_FIESTA),
        "cumbia_noche": lambda: cumbia(82, ("Am", "E", "Dm", "E"), melodia=MELODIA_MISTERIO, oscura=True),
        "champeta": champeta, "salsa": salsa, "porro": porro, "joropo": joropo,
        "espuma": espuma, "plop": plop, "doctor": doctor,
        "cauchera": cauchera, "lanzar": lanzar, "explosion": explosion, "golpe": golpe, "noqueo": noqueo,
        "polvora": polvora, "mona": mona,
    })
    import sys
    solo = set(sys.argv[1:])
    for nombre, f in sonidos.items():
        if solo and nombre not in solo:
            continue
        guardar(nombre, f())
    print("Listo ✦")
