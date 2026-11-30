#!/usr/bin/env python3
"""Draws the README and landing-page images, in English and Spanish.

Run from the repository root:  python3 docs/assets/src/make_assets.py
Writes docs/assets/*.svg (English) and docs/assets/es/*.svg (Spanish).
The social preview PNG is rendered from social.svg with a browser; see the
docs/README in this folder's parent.
"""
from html import escape
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent

FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif"
MONO = "'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, monospace"
BG = "#0d1424"
CARD = "#16203a"
CARD_EDGE = "#2c3b60"
INK = "#eef2fa"
MUTED = "#9eabc6"
AMBER = "#f6b73c"
TEAL = "#5fe0c8"
RED = "#ff7a7a"

TEXT = {
    "en": {
        "tagline": "Continue in a fresh Claude Code session,",
        "tagline2": "without compacting the one you are in.",
        "cmd": "/follow-up",
        "part": "part",
        "task": "Fix the login flow",
        "handoff": "handoff",
        "steps": [
            ("Check", "Everything pushed?", "Commits, branch, stash"),
            ("Hand off", "The model writes", "a structured handoff"),
            ("Create", "Same environment,", "repository and branch"),
            ("Link", "Rename the previous", "one: “→ part 2”"),
            ("Continue", "The new session reads", "the handoff and waits"),
        ],
        "blocked": "Not pushed? It stops and lists what is missing.",
        "flow_title": "What /follow-up does",
        "chain_title": "Every part hangs from the first session",
        "chain_root": "My task · part 1 → part 4",
        "chain_note1": "One level deep, however long",
        "chain_note2": "the chain gets.",
        "chain_note3": "The first session keeps its whole",
        "chain_note4": "conversation: nothing is compacted.",
        "chain_note5": "First session archived? The current",
        "chain_note6": "one becomes the first (0.4.12).",
        "social_sub": "A Claude Code plugin · MIT",
    },
    "es": {
        "tagline": "Sigue en una sesión nueva de Claude Code,",
        "tagline2": "sin compactar la sesión en la que estás.",
        "cmd": "/follow-up",
        "part": "parte",
        "task": "Arreglar el login",
        "handoff": "traspaso",
        "steps": [
            ("Comprobar", "¿Todo subido?", "Commits, rama, stash"),
            ("Traspasar", "El modelo escribe", "un traspaso ordenado"),
            ("Crear", "Mismo entorno,", "repositorio y rama"),
            ("Enlazar", "Renombra la anterior:", "«→ parte 2»"),
            ("Seguir", "La sesión nueva lee", "el traspaso y espera"),
        ],
        "blocked": "¿Algo sin subir? Se para y dice qué falta.",
        "flow_title": "Qué hace /follow-up",
        "chain_title": "Todas las partes cuelgan de la primera",
        "chain_root": "Mi tarea · parte 1 → parte 4",
        "chain_note1": "Un solo nivel, por larga que",
        "chain_note2": "sea la cadena.",
        "chain_note3": "La primera sesión conserva toda",
        "chain_note4": "su conversación: no se compacta.",
        "chain_note5": "¿Primera sesión archivada? La actual",
        "chain_note6": "pasa a ser la primera (0.4.12).",
        "social_sub": "Un plugin para Claude Code · MIT",
    },
}


def t(x, y, s, size=20, fill=INK, weight=400, anchor="start", family=FONT, extra=""):
    return (
        f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" '
        f'font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{escape(s)}</text>'
    )


def svg(w, h, body, title):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
        f'role="img" aria-label="{escape(title)}">\n<title>{escape(title)}</title>\n'
        f'<rect width="{w}" height="{h}" rx="18" fill="{BG}"/>\n{body}\n</svg>\n'
    )


ARROW = (
    f'<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" '
    f'orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{AMBER}"/></marker>'
    f'<marker id="arrt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" '
    f'orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{TEAL}"/></marker></defs>'
)


def session_card(x, y, w, h, label, accent):
    lines = ""
    if h >= 100:
        lines = (
            f'<rect x="{x + 22}" y="{y + 42}" width="{w - 44}" height="7" rx="3.5" fill="#22304f"/>'
            f'<rect x="{x + 22}" y="{y + 56}" width="{(w - 44) * 0.7:.0f}" height="7" rx="3.5" fill="#22304f"/>'
        )
    return (
        f'<g><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{CARD}" stroke="{CARD_EDGE}" stroke-width="1.5"/>'
        f'<rect x="{x}" y="{y}" width="6" height="{h}" rx="3" fill="{accent}"/>'
        f'<circle cx="{x + 26}" cy="{y + 22}" r="4" fill="{accent}"/>'
        f'<rect x="{x + 40}" y="{y + 18}" width="{w * 0.38:.0f}" height="8" rx="4" fill="{CARD_EDGE}"/>'
        + lines
        + t(x + 22, y + h - 18, label, 17, INK, 600)
        + "</g>"
    )


def hero(L, w, h, big):
    """The banner (big=False) and the social preview (big=True)."""
    s = 1.0 if not big else 1.25
    left = 64
    ty = h / 2 - (40 if not big else 70)
    body = [ARROW]
    body.append(t(left, ty, "follow-up", 64 * s, INK, 800, extra='letter-spacing="-1"'))
    body.append(t(left, ty + 50 * s, L["tagline"], 24 * s, MUTED, 500))
    body.append(t(left, ty + 82 * s, L["tagline2"], 24 * s, MUTED, 500))
    cx = left
    cy = ty + 130 * s
    body.append(
        f'<rect x="{cx}" y="{cy - 30 * s}" width="{190 * s}" height="{44 * s}" rx="10" fill="#1b2747" stroke="{AMBER}" stroke-width="1.5"/>'
    )
    body.append(t(cx + 18 * s, cy, "$ " + L["cmd"], 20 * s, AMBER, 600, family=MONO))
    if big:
        body.append(t(left, h - 56, L["social_sub"], 22, MUTED, 500))
    # three sessions on the right, linked by handoffs
    margin = 24 if not big else 90
    cw, ch, dx = (210, 80, 96) if not big else (280, 120, 120)
    step = (h - 2 * margin - ch) / 2
    ys = [margin + i * step for i in range(3)]
    x2 = w - 56 - cw
    xs = [x2 - 2 * dx, x2 - dx, x2]
    labels = [f"{L['part']} 1 → {L['part']} 3", f"{L['part']} 2", f"{L['part']} 3"]
    accents = [AMBER, TEAL, TEAL]
    for i in range(3):
        body.append(session_card(xs[i], ys[i], cw, ch, labels[i], accents[i]))
    for i in range(2):
        lx = xs[i] + 44
        y1 = ys[i] + ch
        y2 = ys[i + 1] + ch / 2
        body.append(
            f'<path d="M{lx:.0f} {y1:.0f} L{lx:.0f} {y2:.0f} L{xs[i + 1] - 6:.0f} {y2:.0f}" '
            f'fill="none" stroke="{AMBER}" stroke-width="2.2" stroke-dasharray="6 5" marker-end="url(#arr)"/>'
        )
        body.append(t(lx - 10, (y1 + y2) / 2 + 6, L["handoff"], 15 * s, AMBER, 600, "end"))
    return svg(w, h, "\n".join(body), "follow-up: " + L["tagline"] + " " + L["tagline2"])


def flow(L):
    w, h = 1280, 380
    body = [ARROW, t(48, 62, L["flow_title"], 28, INK, 700)]
    bw, gap, x0, y0, bh = 216, 30, 40, 100, 150
    for i, (head, l1, l2) in enumerate(L["steps"]):
        x = x0 + i * (bw + gap)
        accent = AMBER if i < 4 else TEAL
        body.append(f'<rect x="{x}" y="{y0}" width="{bw}" height="{bh}" rx="14" fill="{CARD}" stroke="{CARD_EDGE}" stroke-width="1.5"/>')
        body.append(f'<circle cx="{x + 34}" cy="{y0 + 38}" r="17" fill="none" stroke="{accent}" stroke-width="2"/>')
        body.append(t(x + 34, y0 + 45, str(i + 1), 18, accent, 700, "middle"))
        body.append(t(x + 62, y0 + 45, head, 21, INK, 700))
        body.append(t(x + 22, y0 + 90, l1, 16, MUTED, 500))
        body.append(t(x + 22, y0 + 114, l2, 16, MUTED, 500))
        if i < 4:
            ax = x + bw + 4
            body.append(f'<line x1="{ax}" y1="{y0 + bh / 2}" x2="{ax + gap - 8}" y2="{y0 + bh / 2}" stroke="{AMBER}" stroke-width="2.2" marker-end="url(#arr)"/>')
    # blocked branch under step 1
    bx = x0 + 34
    body.append(f'<path d="M{bx} {y0 + bh} L{bx} {y0 + bh + 52} L{bx + 22} {y0 + bh + 52}" fill="none" stroke="{RED}" stroke-width="2" stroke-dasharray="5 5"/>')
    body.append(t(bx + 32, y0 + bh + 58, L["blocked"], 17, RED, 600))
    return svg(w, h, "\n".join(body), L["flow_title"])


def chain(L):
    w, h = 1280, 470
    body = [ARROW, t(48, 62, L["chain_title"], 28, INK, 700)]
    rx, ry, rw, rh = 60, 100, 470, 84
    body.append(session_card(rx, ry, rw, rh, L["chain_root"], AMBER))
    kids = [f"{L['part']} 2", f"{L['part']} 3", f"{L['part']} 4"]
    kx, kw, kh = 200, 330, 70
    trunk = rx + 40
    for i, k in enumerate(kids):
        ky = ry + rh + 26 + i * (kh + 18)
        mid = ky + kh / 2
        body.append(f'<path d="M{trunk} {ry + rh} L{trunk} {mid} L{kx - 8} {mid}" fill="none" stroke="{TEAL}" stroke-width="2" marker-end="url(#arrt)"/>')
        body.append(session_card(kx, ky, kw, kh, k, TEAL))
    nx = 640
    notes = [
        (L["chain_note1"], L["chain_note2"], TEAL),
        (L["chain_note3"], L["chain_note4"], AMBER),
        (L["chain_note5"], L["chain_note6"], MUTED),
    ]
    for i, (a, b, c) in enumerate(notes):
        y = 140 + i * 100
        body.append(f'<rect x="{nx}" y="{y - 30}" width="6" height="62" rx="3" fill="{c}"/>')
        body.append(t(nx + 24, y, a, 21, INK, 600))
        body.append(t(nx + 24, y + 28, b, 21, INK, 600))
    return svg(w, h, "\n".join(body), L["chain_title"])


def main():
    for lang, L in TEXT.items():
        d = OUT if lang == "en" else OUT / lang
        d.mkdir(parents=True, exist_ok=True)
        (d / "banner.svg").write_text(hero(L, 1280, 320, False), encoding="utf-8")
        (d / "social.svg").write_text(hero(L, 1280, 640, True), encoding="utf-8")
        (d / "flow.svg").write_text(flow(L), encoding="utf-8")
        (d / "chain.svg").write_text(chain(L), encoding="utf-8")
    print("written to", OUT)


if __name__ == "__main__":
    main()
