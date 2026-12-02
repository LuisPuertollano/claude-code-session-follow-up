<p align="center">
  <img src="docs/assets/es/banner.svg" alt="follow-up: sigue en una sesión nueva de Claude Code sin compactar la sesión en la que estás" width="100%">
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Español</b> ·
  <a href="https://luispuertollano.github.io/claude-code-session-follow-up/es/">Web</a> ·
  <a href="docs/es/guia.md">Guía</a> ·
  <a href="docs/verification.md">Estado de verificación (en inglés)</a> ·
  <a href="CHANGELOG.md">Cambios (en inglés)</a>
</p>

# Session follow-up para Claude Code

Sigue con tu trabajo en una **sesión nueva de Claude Code sin compactar la
actual**. Con un comando o un botón, el mod comprueba que todo está subido a
GitHub, escribe un traspaso, abre una sesión nueva con el mismo entorno,
repositorio y rama, y enlaza las dos.

```
/follow-up
```

```
New session created: “Arreglar el login · parte 2”
https://claude.ai/code/session_…
This session stays as it is, not compacted; the new one knows how to read it.
```

Los mensajes del mod están en inglés. El traspaso, en cambio, se escribe en el
idioma que uses en la sesión.

## Por qué

Cuando una conversación llena su ventana de contexto, Claude Code la
**compacta**: sustituye la parte antigua por un resumen, y lo que el resumen
deja fuera se pierde. `follow-up` hace lo contrario:

- **La sesión actual no se toca.** No se compacta, ni se borra, ni se archiva.
  Todo lo que pasó en ella sigue ahí.
- **La sesión nueva empieza con el contexto vacío** y un traspaso ordenado de lo
  que importa.
- **Si al traspaso le falta un detalle, la sesión nueva lo busca** en la
  anterior en vez de suponerlo. Sabe el ID de la sesión anterior y cómo leer su
  conversación.

## Cómo funciona

<img src="docs/assets/es/flow.svg" alt="Qué hace /follow-up: comprueba que todo está subido, escribe el traspaso, crea la sesión nueva con el mismo entorno, repositorio y rama, renombra la anterior, y la nueva lee el traspaso" width="100%">

Cada parte nueva la crea la primera sesión de la cadena, así que toda la cadena
queda a un solo nivel en la lista de sesiones:

<img src="docs/assets/es/chain.svg" alt="Todas las partes cuelgan de la primera sesión: las partes 2, 3 y 4 cuelgan de la parte 1, que conserva toda su conversación" width="100%">

El detalle, paso a paso, está en la [guía](docs/es/guia.md#qué-pasa-al-ejecutarlo).

## Comparación

| | `/compact` | Skill de traspaso para copiar y pegar¹ | Propuesta `/handover`² | **follow-up** |
|---|---|---|---|---|
| La sesión en la que estabas | se sustituye por un resumen | se queda | se archiva | **se queda, sin compactar** |
| Quién abre la sesión nueva | (la misma sesión) | tú, pegando | Claude Code | **follow-up**, con el mismo entorno, repositorio, rama y etiquetas |
| Traspaso estructurado | resumen libre | secciones fijas, con correcciones | secciones fijas, con enfoques descartados | secciones fijas, con correcciones vinculantes y lo probado o descartado |
| Revisar el traspaso antes | no | sí, al pegarlo | aceptar / editar / cancelar | opcional: crear, cancelar o añadir notas; se guarda para pegarlo si falla la creación |
| La sesión nueva puede leer la anterior | no | no | solo enlaces | **sí**, su conversación |
| Dónde | Claude Code | Claude Code, app de escritorio, Cowork | Claude Code (no existe) | Claude Code: sesiones en la nube; en tu ordenador, experimental |

¹ Un `SKILL.md` que copias en tu carpeta de skills ([02ui.com](https://02ui.com/skills/claude-code-new-session-without-losing-context/)).
² Petición [anthropics/claude-code#54254](https://github.com/anthropics/claude-code/issues/54254), cerrada por un bot por inactividad («not planned») sin respuesta de Anthropic.

## Instalar

Este repositorio es un marketplace de plugins (`session-follow-up`) con un solo
plugin, `follow-up`. Elige **una** forma por ordenador, para que no se cargue
dos veces.

**Recomendado: en tu cuenta de claude.ai (todas las sesiones).** En
[Customize → Plugins](https://claude.ai/customize/plugins): **Add → Add
marketplace** → `LuisPuertollano/claude-code-session-follow-up`, activa
**Sync automatically** y añade el plugin `follow-up`.

**Solo en un ordenador**, en el prompt de una sesión de terminal:

```
/plugin install follow-up --marketplace LuisPuertollano/claude-code-session-follow-up
```

**Las sesiones en la nube que crea follow-up** todavía no reciben los plugins
de tu cuenta. Pon una vez en cada entorno en la nube este setup script y esta
variable:

```bash
rm -rf /opt/follow-up
git clone --depth 1 https://github.com/LuisPuertollano/claude-code-session-follow-up /opt/follow-up || true
```

`CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up`

Por qué, y qué hay que saber: [guía → Instalar](docs/es/guia.md#instalar).

## Uso

| Comando | Qué hace |
|---|---|
| `/follow-up` | Empieza el follow-up ahora. |
| `/follow-up here` | Crea la parte nueva bajo esta sesión en vez de pedírselo a la primera. |
| `/follow-up options` | Abre el panel (o un menú de texto donde ninguna app lo dibuja). |
| `/follow-up status` | Contexto, estado, opciones, versión y apps conectadas. |

Donde la app dibuja mods, una banda sobre el prompt muestra el contexto usado y
un botón **New session**. Tres modos deciden cuándo interviene: `manual`, `warn`
(el predeterminado: avisa al 80 % del contexto, contado hasta la compactación
automática cuando llega antes, como los 400k en un modelo de 1M) e `intercept` (además veta la
compactación automática). Todos los comandos y opciones:
[guía → Uso](docs/es/guia.md#uso).

## Estado

Qué se ha comprobado en una sesión real y qué solo con el motor de pruebas está
en [Verification status](docs/verification.md) (en inglés). Qué cambió en cada
versión: [CHANGELOG](CHANGELOG.md) (en inglés).

## Desarrollo

```
claude plugin validate .
claude plugin test .
```

Ninguno de los dos necesita credenciales; la CI los ejecuta en cada push y pull
request. Ficheros y convenciones: [guía → Desarrollo](docs/es/guia.md#desarrollo).
Las imágenes las dibuja `docs/assets/src/make_assets.py`.

## Licencia

[MIT](LICENSE)
