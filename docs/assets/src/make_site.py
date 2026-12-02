#!/usr/bin/env python3
"""Writes the website: docs/index.html (English) and docs/es/index.html (Spanish).

Run from the repository root:  python3 docs/assets/src/make_site.py
GitHub Pages serves the docs/ folder of main.
"""
from html import escape
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent.parent
SITE = "https://luispuertollano.github.io/claude-code-session-follow-up/"
REPO = "https://github.com/LuisPuertollano/claude-code-session-follow-up"
MARKET = "LuisPuertollano/claude-code-session-follow-up"
SETUP = (
    "rm -rf /opt/follow-up\n"
    "git clone --depth 1 https://github.com/LuisPuertollano/claude-code-session-follow-up /opt/follow-up || true"
)

T = {
    "en": {
        "lang": "en",
        "title": "follow-up for Claude Code",
        "desc": "Continue in a fresh Claude Code session without compacting the one you are in: one command checks your work is pushed, writes a handoff and opens the next part.",
        "other": ("Español", "es/"),
        "assets": "assets/",
        "readme": REPO + "#readme",
        "guide": REPO + "/blob/main/docs/guide.md",
        "verify": REPO + "/blob/main/docs/verification.md",
        "eyebrow": "A Claude Code plugin",
        "h1a": "Start fresh.",
        "h1b": "Keep everything.",
        "lead": "When a conversation fills its context, Claude Code compacts it and forgets what the summary leaves out. <b>follow-up</b> opens the next part in a new session instead: same environment, repository and branch, with a handoff, while the session you were in stays exactly as it was.",
        "cta1": "Install",
        "cta2": "View on GitHub",
        "why_h": "Why not just compact?",
        "why": [
            ("Nothing is lost", "The current session is not compacted, deleted or archived. Every message and tool result is still there."),
            ("A clean start", "The new session begins with an empty context and a structured handoff: goal, state, decisions, your corrections, what was ruled out and why, next steps."),
            ("It looks things up", "If the handoff misses a detail, the new session reads the previous one instead of guessing."),
        ],
        "how_h": "What one command does",
        "how_p": "It refuses to start while anything is unpushed, because the new session begins from a clean clone.",
        "chain_h": "A chain you can find again",
        "chain_p": "Every part is created by the first session of the chain, so the parts sit together, one level deep, under the session where the work began. Titles say where the work continues: “My task · part 1 → part 4”.",
        "inst_h": "Install",
        "inst": [
            ("Your claude.ai account", "Recommended: every session gets it.", "In <a href=\"https://claude.ai/customize/plugins\">Customize → Plugins</a>: <b>Add → Add marketplace</b>, enter the name below, turn on <b>Sync automatically</b>, and add <b>follow-up</b>.", MARKET),
            ("One computer", "At the prompt of a terminal session.", "Turn on auto-update once in <code>/plugin</code> → Marketplaces.", f"/plugin install follow-up --marketplace {MARKET}"),
            ("Cloud environments", "For the sessions follow-up creates.", "They do not get your account's plugins yet. Add this setup script to each environment, and the variable <code>CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up</code>.", SETUP),
        ],
        "copy": "Copy",
        "copied": "Copied",
        "use_h": "Use",
        "use": [
            ("/follow-up", "Start the follow-up now."),
            ("/follow-up here", "Create the next part under this session."),
            ("/follow-up options", "Open the panel, or a text menu where no app draws it."),
            ("/follow-up status", "Context, state, options, version and connected apps."),
        ],
        "use_p": "Where the app draws mods, a band above the prompt shows the context used and a <b>New session</b> button. By default it warns you at 80 % of the context, counted up to automatic compaction when that comes first (400k on a 1M model).",
        "more": "Read the full guide",
        "nav_guide": "Guide",
        "status": "Verification status",
        "foot": "MIT licensed. Not affiliated with Anthropic. Claude and Claude Code are products of Anthropic.",
    },
    "es": {
        "lang": "es",
        "title": "follow-up para Claude Code",
        "desc": "Sigue en una sesión nueva de Claude Code sin compactar la actual: un comando comprueba que todo está subido, escribe un traspaso y abre la parte siguiente.",
        "other": ("English", "../"),
        "assets": "../assets/es/",
        "readme": REPO + "/blob/main/README.es.md",
        "guide": REPO + "/blob/main/docs/es/guia.md",
        "verify": REPO + "/blob/main/docs/verification.md",
        "eyebrow": "Un plugin para Claude Code",
        "h1a": "Empieza de cero.",
        "h1b": "Sin perder nada.",
        "lead": "Cuando una conversación llena su contexto, Claude Code la compacta y olvida lo que el resumen deja fuera. <b>follow-up</b> abre la parte siguiente en una sesión nueva: mismo entorno, repositorio y rama, con un traspaso, mientras la sesión en la que estabas queda tal cual.",
        "cta1": "Instalar",
        "cta2": "Ver en GitHub",
        "why_h": "¿Por qué no compactar sin más?",
        "why": [
            ("No se pierde nada", "La sesión actual no se compacta, ni se borra, ni se archiva. Todos los mensajes y resultados siguen ahí."),
            ("Un comienzo limpio", "La sesión nueva empieza con el contexto vacío y un traspaso ordenado: objetivo, estado, decisiones, tus correcciones, lo descartado y por qué, próximos pasos."),
            ("Consulta en vez de suponer", "Si al traspaso le falta un detalle, la sesión nueva lee la anterior en vez de inventárselo."),
        ],
        "how_h": "Lo que hace un solo comando",
        "how_p": "No arranca mientras quede algo sin subir, porque la sesión nueva empieza desde un clon limpio.",
        "chain_h": "Una cadena que se encuentra",
        "chain_p": "Cada parte la crea la primera sesión de la cadena, así que todas quedan juntas, a un solo nivel, bajo la sesión donde empezó el trabajo. Los títulos dicen dónde sigue: «Mi tarea · parte 1 → parte 4».",
        "inst_h": "Instalar",
        "inst": [
            ("Tu cuenta de claude.ai", "Recomendado: lo reciben todas tus sesiones.", "En <a href=\"https://claude.ai/customize/plugins\">Customize → Plugins</a>: <b>Add → Add marketplace</b>, escribe el nombre de abajo, activa <b>Sync automatically</b> y añade <b>follow-up</b>.", MARKET),
            ("Un solo ordenador", "En el prompt de una sesión de terminal.", "Activa una vez la actualización automática en <code>/plugin</code> → Marketplaces.", f"/plugin install follow-up --marketplace {MARKET}"),
            ("Entornos en la nube", "Para las sesiones que crea follow-up.", "Todavía no reciben los plugins de tu cuenta. Pon este setup script en cada entorno, y la variable <code>CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up</code>.", SETUP),
        ],
        "copy": "Copiar",
        "copied": "Copiado",
        "use_h": "Uso",
        "use": [
            ("/follow-up", "Empieza el follow-up ahora."),
            ("/follow-up here", "Crea la parte siguiente bajo esta sesión."),
            ("/follow-up options", "Abre el panel, o un menú de texto donde ninguna app lo dibuja."),
            ("/follow-up status", "Contexto, estado, opciones, versión y apps conectadas."),
        ],
        "use_p": "Donde la app dibuja mods, una banda sobre el prompt muestra el contexto usado y un botón <b>New session</b>. Por defecto avisa al 80 % del contexto, contado hasta la compactación automática cuando llega antes (400k en un modelo de 1M). Los mensajes del mod están en inglés; el traspaso, en el idioma de tu sesión.",
        "more": "Leer la guía completa",
        "nav_guide": "Guía",
        "status": "Estado de verificación (en inglés)",
        "foot": "Licencia MIT. Sin relación con Anthropic. Claude y Claude Code son productos de Anthropic.",
    },
}

CSS = """
:root{--bg:#f6f7fb;--surface:#ffffff;--ink:#121a2e;--muted:#56627c;--line:#dfe4ee;--accent:#b7790f;--accent-ink:#ffffff;--accent-bg:#f6b73c;--teal:#0f8f7b;--code:#0d1424;--code-ink:#eef2fa;--shadow:0 1px 2px rgba(16,24,40,.06),0 8px 24px rgba(16,24,40,.06)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0a0f1c;--surface:#121a2e;--ink:#eef2fa;--muted:#9eabc6;--line:#24304d;--accent:#f6b73c;--accent-ink:#1a1204;--accent-bg:#f6b73c;--teal:#5fe0c8;--code:#0d1424;--code-ink:#eef2fa;--shadow:none}}
:root[data-theme="dark"]{--bg:#0a0f1c;--surface:#121a2e;--ink:#eef2fa;--muted:#9eabc6;--line:#24304d;--accent:#f6b73c;--accent-ink:#1a1204;--accent-bg:#f6b73c;--teal:#5fe0c8;--code:#0d1424;--code-ink:#eef2fa;--shadow:none}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,"Segoe UI",system-ui,-apple-system,Helvetica,Arial,sans-serif}
a{color:var(--accent)}a:hover{text-decoration-thickness:2px}
.wrap{max-width:1080px;margin:0 auto;padding:0 16px}
header.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 0}
.brand{font-weight:800;font-size:18px;letter-spacing:-.3px;color:var(--ink);text-decoration:none}
.brand span{color:var(--accent)}
nav.top a{color:var(--muted);text-decoration:none;font-size:15px;margin-left:18px}nav.top a:hover{color:var(--ink)}
.hero{padding:40px 0 24px}
.eyebrow{display:inline-block;font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--teal)}
h1{font-size:clamp(36px,7vw,64px);line-height:1.05;letter-spacing:-1.5px;margin:10px 0 18px}
h1 em{font-style:normal;color:var(--accent)}
.lead{font-size:clamp(17px,2.2vw,20px);color:var(--muted);max-width:720px;margin:0 0 26px}
.lead b{color:var(--ink)}
.ctas{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.btn{display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:10px;font-weight:600;text-decoration:none;border:1px solid var(--line);color:var(--ink);background:var(--surface)}
.btn.primary{background:var(--accent-bg);color:#1a1204;border-color:transparent}
.cmd{font-family:"JetBrains Mono",SFMono-Regular,Menlo,Consolas,monospace;font-size:15px;padding:10px 14px;border-radius:10px;background:var(--code);color:#f6b73c;border:1px solid #2c3b60}
.banner{margin:34px 0 0;border-radius:18px;overflow:hidden;box-shadow:var(--shadow)}
.banner img,.figure img{display:block;width:100%;height:auto}
section{padding:46px 0 10px}
h2{font-size:clamp(24px,3.6vw,32px);letter-spacing:-.5px;margin:0 0 10px}
.sub{color:var(--muted);margin:0 0 22px;max-width:720px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.card{min-width:0;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:20px;box-shadow:var(--shadow)}
.card h3{margin:0 0 6px;font-size:18px}.card p{margin:0;color:var(--muted)}
.card .tag{font-size:13px;color:var(--teal);font-weight:600;margin:0 0 10px}
.figure{border-radius:18px;overflow:hidden;box-shadow:var(--shadow)}
pre{position:relative;margin:14px 0 0;background:var(--code);color:var(--code-ink);border-radius:10px;padding:14px 14px;overflow-x:auto;font:13.5px/1.55 "JetBrains Mono",SFMono-Regular,Menlo,Consolas,monospace;white-space:pre}
pre button{position:absolute;top:8px;right:8px;font:600 12px/1 Inter,system-ui,sans-serif;padding:6px 9px;border-radius:7px;border:1px solid #2c3b60;background:#16203a;color:#eef2fa;cursor:pointer}
code{font-family:"JetBrains Mono",SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em}
.card pre{padding-right:70px}
table{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden}
td{padding:12px 16px;border-top:1px solid var(--line);vertical-align:top}tr:first-child td{border-top:0}
td:first-child{white-space:nowrap;font-family:"JetBrains Mono",SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;color:var(--accent)}
.note{color:var(--muted);margin:16px 0 0}
.links{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0 0}
footer{margin:56px 0 0;padding:26px 0 40px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
@media (max-width:820px){.cards{grid-template-columns:1fr}nav.top a.hide-s{display:none}}
@media (max-width:560px){td:first-child{white-space:normal;word-break:break-all}td{display:block;padding:10px 14px}td:first-child{border-top:1px solid var(--line);padding-bottom:0}tr:first-child td:first-child{border-top:0}td:last-child{border-top:0}}
"""

JS = """
document.querySelectorAll('pre[data-copy]').forEach(function(pre){
  var b=document.createElement('button');b.type='button';b.textContent=pre.dataset.copy;
  b.addEventListener('click',function(){
    var text=pre.querySelector('code').textContent;
    var done=function(){b.textContent=pre.dataset.copied;setTimeout(function(){b.textContent=pre.dataset.copy},1500)};
    if(navigator.clipboard){navigator.clipboard.writeText(text).then(done,function(){})}
  });
  pre.appendChild(b);
});
"""


def page(L):
    a = L["assets"]
    e = escape
    why = "".join(f'<div class="card"><h3>{e(h)}</h3><p>{e(p)}</p></div>' for h, p in L["why"])
    inst = "".join(
        f'<div class="card"><p class="tag">{e(sub)}</p><h3>{e(h)}</h3><p>{body}</p>'
        f'<pre data-copy="{e(L["copy"])}" data-copied="{e(L["copied"])}"><code>{e(code)}</code></pre></div>'
        for h, sub, body, code in L["inst"]
    )
    use = "".join(f"<tr><td>{e(c)}</td><td>{e(d)}</td></tr>" for c, d in L["use"])
    other_name, other_href = L["other"]
    social = SITE + ("assets/social-preview.png" if L["lang"] == "en" else "assets/es/social-preview.png")
    url = SITE + ("" if L["lang"] == "en" else "es/")
    return f"""<!doctype html>
<html lang="{L['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(L['title'])}</title>
<meta name="description" content="{e(L['desc'])}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{SITE}">
<link rel="alternate" hreflang="es" href="{SITE}es/">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(L['title'])}">
<meta property="og:description" content="{e(L['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{social}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d1424">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230d1424'/%3E%3Cpath d='M18 20h18M18 32h12M30 44h16' stroke='%23f6b73c' stroke-width='6' stroke-linecap='round'/%3E%3C/svg%3E">
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="brand" href="{url}">follow<span>-</span>up</a>
  <nav class="top"><a class="hide-s" href="#install">{e(L['inst_h'])}</a><a class="hide-s" href="{L['guide']}">{e(L['nav_guide'])}</a><a href="{other_href}" hreflang="{'es' if L['lang']=='en' else 'en'}">{e(other_name)}</a><a href="{REPO}">GitHub</a></nav>
</header>

<main>
<div class="hero">
  <span class="eyebrow">{e(L['eyebrow'])}</span>
  <h1>{e(L['h1a'])}<br><em>{e(L['h1b'])}</em></h1>
  <p class="lead">{L['lead']}</p>
  <div class="ctas">
    <a class="btn primary" href="#install">{e(L['cta1'])}</a>
    <a class="btn" href="{REPO}">{e(L['cta2'])}</a>
    <span class="cmd">$ /follow-up</span>
  </div>
</div>

<section>
  <h2>{e(L['why_h'])}</h2>
  <div class="cards">{why}</div>
</section>

<section>
  <h2>{e(L['how_h'])}</h2>
  <p class="sub">{e(L['how_p'])}</p>
  <div class="figure"><img src="{a}flow.svg" alt="{e(L['how_h'])}" width="1280" height="380" loading="lazy"></div>
</section>

<section>
  <h2>{e(L['chain_h'])}</h2>
  <p class="sub">{e(L['chain_p'])}</p>
  <div class="figure"><img src="{a}chain.svg" alt="{e(L['chain_h'])}" width="1280" height="470" loading="lazy"></div>
</section>

<section id="install">
  <h2>{e(L['inst_h'])}</h2>
  <div class="cards">{inst}</div>
</section>

<section>
  <h2>{e(L['use_h'])}</h2>
  <table><tbody>{use}</tbody></table>
  <p class="note">{L['use_p']}</p>
  <div class="links"><a class="btn primary" href="{L['guide']}">{e(L['more'])}</a><a class="btn" href="{L['verify']}">{e(L['status'])}</a></div>
</section>
</main>

<footer>{e(L['foot'])} · <a href="{REPO}">GitHub</a> · <a href="{other_href}">{e(other_name)}</a></footer>
</div>
<script>{JS}</script>
</body>
</html>
"""


def main():
    (DOCS / "index.html").write_text(page(T["en"]), encoding="utf-8")
    (DOCS / "es").mkdir(exist_ok=True)
    (DOCS / "es" / "index.html").write_text(page(T["es"]), encoding="utf-8")
    (DOCS / ".nojekyll").write_text("", encoding="utf-8")
    print("written to", DOCS)


if __name__ == "__main__":
    main()
