# follow-up · Guía

[English](../guide.md) · [Inicio](../../README.es.md) · [Verification status (en inglés)](../verification.md) · [Changelog (en inglés)](../../CHANGELOG.md)

Todo sobre cómo funciona follow-up, sus opciones y sus límites. La versión
corta está en el [README](../../README.es.md). Si esta guía y la inglesa
difieren, manda la [inglesa](../guide.md), que es la que se actualiza primero.

## Qué pasa al ejecutarlo

<img src="../assets/es/flow.svg" alt="Qué hace /follow-up" width="100%">

```mermaid
flowchart TD
    A["/follow-up o “New session”"] --> B{¿Hay un turno en marcha?}
    B -- sí --> B1[Espera a que termine el turno]
    B -- no --> C[get_session: entorno, repositorio, rama, título]
    C --> D{¿Todo subido a GitHub?}
    D -- no --> D1[BLOQUEADO: lista de lo que no está subido]
    D -- sí --> E[El modelo escribe el traspaso<br/>como pregunta aparte que no toca la conversación]
    E --> F[create_session: mismo entorno, repositorio y rama,<br/>traspaso como primer mensaje, enlace a la sesión anterior]
    F --> G[set_session_title: la anterior pasa a<br/>“… · part 1 → part 2”]
    G --> H[Enlace a la sesión nueva]
```

1. **Lee la sesión actual** con `get_session` del servidor
   `claude-code-remote`: ID, título, entorno, repositorios, rama y etiquetas.
2. **Comprueba que no queda nada sin subir.** La sesión nueva empieza desde un
   clon limpio, así que no vería nada que solo exista en este contenedor. Si
   encuentra algo de esto, **avisa y se para**:
   - ficheros con cambios sin commit,
   - ficheros nuevos que no están en git,
   - commits sin subir,
   - una rama con commits propios que ninguna rama remota tiene, o un HEAD
     suelto en un commit que ninguna rama remota tiene. Una rama nueva, o un
     HEAD suelto, sin nada propio no bloquea: la sesión nueva parte de la rama
     remota que lo contiene (la rama por defecto, si lo contiene) y sigue en la
     rama de la sesión, la rama de destino que registra el servidor. Cuando el
     clon no guarda ramas remotas, como en una sesión en la nube, pregunta a
     GitHub en qué commit está su rama por defecto,
   - entradas de `git stash` (se puede desactivar),
   - el indicador `unpushed_work` del propio servidor,
   - que la rama que clonaría la sesión nueva no esté en GitHub (lo comprueba
     con `git ls-remote`).
3. **Escribe el traspaso él solo**, con `$.model.fork`: una pregunta aparte
   sobre la conversación actual que no le añade nada y no la compacta. El
   traspaso tiene secciones fijas (objetivo, estado actual, decisiones,
   preferencias del usuario, correcciones del usuario, que obligan a la sesión
   nueva, lo que se probó o descartó y por qué, próximos pasos, preguntas
   abiertas, datos de referencia) y se escribe **en el idioma que uses en la
   sesión**. Justo después de que una sesión se reanude en un contenedor nuevo,
   o tras `/clear`, no hay nada que bifurcar hasta que termine un turno: en ese
   caso follow-up lee la conversación (`$.session.messages`, los ~600.000
   caracteres más recientes, con la salida de las herramientas recortada) y
   escribe el traspaso a partir de ella con `$.model.complete`, con el modelo
   de la sesión. Esa llamada no aprovecha la caché del prompt.
4. **Crea la sesión nueva** con `create_session`:

   | Se hereda | Cómo |
   |---|---|
   | Entorno: variables, red, setup script | el `environment_id` de la sesión actual |
   | Repositorio de GitHub | `source_url` |
   | Rama | `source_revision` y `outcome_branch`: la sesión nueva clona esa rama y sube a ella |
   | Modelo y modo de permisos | `create_session` los hereda por defecto |
   | Etiquetas | las actuales, más `follow-up-of:<id-anterior>` |
   | Enlace a la sesión anterior | en el prompt de sistema: ID, URL y cómo leerla con `list_events` |
   | Traspaso | como primer mensaje |

5. **Renombra la sesión anterior** (opcional):
   `Mi tarea` → `Mi tarea · part 1 → part 2`. La nueva se llama
   `Mi tarea · part 2`, y así con cada follow-up.

Por defecto, la sesión nueva solo resume en unas líneas lo que ha entendido y
te espera.

### Dónde aparecen las sesiones nuevas

<img src="../assets/es/chain.svg" alt="Todas las partes cuelgan de la primera sesión" width="100%">

El servidor registra cada sesión creada desde otra como hija suya, y las apps
la muestran anidada bajo ella. `create_session` no puede elegir la sesión
madre, y los plugins no pueden usar el menú **Nest in** de la app. Elige la
disposición con `nest_under` (los ejemplos usan `part_word: parte` y
`short_titles: on`):

**A — la primera sesión hace de grupo** (`first`, la opción por defecto; no
hay que hacer nada a mano)

```
Mi tarea · parte 1 → parte 4     ← tu primera sesión, con su conversación
 ├─ parte 2
 ├─ parte 3
 └─ parte 4
```

**B — una sesión de grupo que creas tú** (`group`; un gesto por cadena)

1. Crea una sesión vacía con el nombre de la tarea («Mi tarea») y, con clic
   derecho → **Nest in**, anida en ella tu sesión de trabajo. Como está vacía,
   el grupo no tiene contexto que perder; tu sesión conserva toda su
   conversación.
2. A partir de ahí, cada follow-up se lo pide al grupo, y el grupo crea la
   parte siguiente dentro de sí mismo:

```
Mi tarea                         ← el grupo que creaste: sin trabajo dentro
 ├─ parte 1 → parte 4            ← tu primera sesión, anidada por ti
 ├─ parte 2
 ├─ parte 3
 └─ parte 4
```

Sin ese gesto, `group` crea la sesión nueva bajo la actual y explica cómo
agruparlas.

En los dos casos, la sesión que hace el follow-up escribe el traspaso y se lo
envía al grupo (A: la primera sesión de la cadena; B: la sesión en la que está
anidada, según el servidor). El mod del grupo recoge el mensaje antes de que lo
vea su modelo, comprueba con el servidor que el remitente pertenece a él, crea
la parte siguiente y contesta; entonces la sesión que lo pidió muestra el
enlace y se renombra. Si el grupo no contesta en cuatro minutos, «Create it
under this session» o `/follow-up here` crean la sesión nueva bajo la actual:
una sesión siempre cuelga de la que la crea, así que esa parte queda un nivel
más abajo que las demás. Follow-up lo dice y explica cómo moverla (clic derecho
→ Nest in → la primera sesión). Si el grupo está archivado, follow-up no se lo
pide: la sesión actual crea la parte y, con `first`, pasa a ser desde entonces
la primera sesión de la cadena. `previous` anida cada sesión nueva bajo la que
la precede, un nivel más abajo cada vez.

**Archivar partes.** Puedes archivar cualquier parte salvo la primera sesión de
la cadena: con `first`, las demás cuelgan de ella y no se mueve nada. Distinto es
una parte de la que cuelga otra parte, cosa que pasa con «Create it under this
session», `/follow-up here`, `previous` o con partes creadas mientras la primera
sesión estaba archivada. Al archivarla, las partes que cuelgan de ella salen del
anidamiento y del grupo en el que estaban. Follow-up no puede mover una sesión
bajo otra; solo la app (clic derecho → Nest in), así que anida esas partes bajo
la primera sesión antes de archivar, o archívalas también.

**Volver a usar una primera sesión archivada.** Desarchívala y pon su id en la
etiqueta `follow-up-root:` de la sesión desde la que haces el follow-up
(follow-up lee la primera sesión de esa etiqueta, no recorriendo la cadena hacia
atrás). Las partes nuevas vuelven a colgar de ella. Las creadas mientras tanto
se quedan donde están, y la numeración sigue a la parte que la pide (1.3.1).

## Uso

### El comando

| Comando | Qué hace |
|---|---|
| `/follow-up` | Empieza el follow-up ahora. |
| `/follow-up here` | Lo hace bajo esta sesión en vez de pedírselo a la primera. |
| `/follow-up options` | Abre el panel; donde ninguna app lo dibuja, responde con las mismas opciones como menú de texto, con el comando de cada valor. |
| `/follow-up status` | Contexto, estado, opciones y apps conectadas (diagnóstico). |
| `/follow-up mode manual\|warn\|intercept` | Fija el modo. |
| `/follow-up threshold 50\|60\|70\|75\|80\|85\|90` | Fija el umbral del aviso. |
| `/follow-up rename on\|off` | Renombrar o no la sesión anterior. |
| `/follow-up effort session\|low\|medium\|high` | Esfuerzo usado para escribir el traspaso. |
| `/follow-up start wait\|continue` | Qué hace primero la sesión nueva. |
| `/follow-up stash on\|off` | Bloquear o no si hay un `git stash` pendiente. |
| `/follow-up preview on\|off` | Mostrar el traspaso y preguntar antes de crear la sesión nueva, o no. |
| `/follow-up nest first\|group\|previous` | Dónde van las sesiones nuevas (ver arriba). |
| `/follow-up word part\|parte\|partie\|Teil\|deel` | La palabra de los títulos. |
| `/follow-up short on\|off` | Títulos «parte 2» en vez de «Mi tarea · parte 2». |
| `/follow-up reset` | Vuelve a la configuración del plugin. |

### El botón y el panel

Donde la app dibuja mods, aparece una banda sobre el prompt:

```
follow-up · context 42 %   [ New session ]  [ Options ]
```

**Options** abre un panel con el estado, un botón **Create new session now**,
un desplegable para el modo y uno para cada opción. En el móvil, los
desplegables se dibujan como filas de botones.

Comprobado en la app de escritorio de Claude con una sesión en la nube: se
dibujan la banda y el panel con sus desplegables (29-11-2026).

> **Si no los ves:** en una sesión en la nube más antigua, abierta desde la app
> del móvil y con el plugin instalado cuando ya estaba en marcha, nunca hubo
> una app conectada (`/follow-up status` → «Connected apps: none»), así que no
> se dibujó nada. Reiniciar Claude Code, o abrir una sesión nueva, carga el
> plugin desde el principio. Todo funciona también con el comando, y
> `/follow-up options` responde con las opciones como menú de texto donde
> ninguna app dibuja el panel.

### Revisar el traspaso antes

Con `/follow-up preview on` (o **Preview the handoff before creating** en el
panel), follow-up enseña el traspaso antes de crear nada: en el registro y en
el panel. Después pregunta en el diálogo de preguntas de Claude Code:
**Create it**, **Cancel**, o escribe en **Other** lo que quieras añadir. Lo que
escribas entra en el traspaso como última sección, «Notes from the user
(binding)». Cancelar, o cerrar el diálogo, no crea nada y guarda el traspaso
(ver abajo). El traspaso en sí no se puede editar línea a línea: la API de mods
no tiene un campo de texto de varias líneas.

### Si no se puede crear la sesión nueva

Una vez escrito el traspaso, un fallo no lo tira: si falla `create_session` o
`claude --bg`, o si la primera sesión de la cadena no responde, el traspaso se
guarda. `/follow-up` lo muestra después del error, el registro lo recoge en una
línea y el panel lo enseña con un botón **Copy the handoff**. Pégalo como primer
mensaje de una sesión nueva para seguir. (Copiar funciona en la terminal; donde
una app todavía no puede copiar, selecciona el texto del panel.)

## Sesiones en tu propio ordenador (experimental)

En una sesión local (terminal, app de escritorio, Remote Control) no hay
servidor de sesiones, así que el follow-up:

1. escribe el traspaso igual;
2. arranca la sesión nueva **en segundo plano, en la misma carpeta**, con
   `claude --bg --name "<título> · part N"`, el traspaso como primer mensaje y
   la ruta de la conversación de esta sesión en su prompt de sistema, para que
   pueda buscar en ella si al traspaso le falta un detalle;
3. renombra esta sesión con `/rename` justo después.

Como las dos sesiones comparten la carpeta, no hace falta subir nada antes: las
comprobaciones de git solo se aplican a las sesiones en la nube. Abre la sesión
nueva con `claude attach <id>` (el follow-up lo muestra) o desde
`claude agents`.

Sin verificar todavía: si esa sesión en segundo plano aparece en la lista de
sesiones de la app de escritorio o de claude.ai. Si tu PATH encuentra una
instalación de Claude Code distinta de la que usas, ajusta la opción
`claude_command`.

## Los tres modos

| Modo | Comando y botón | Aviso en el umbral | Veta la compactación automática |
|---|---|---|---|
| `manual` | sí | no | no |
| `warn` (por defecto) | sí | sí, una vez cada vez que se cruza el umbral | no |
| `intercept` | sí | sí | **sí**, en la conversación principal |

El aviso es un toast donde hay una app conectada. Donde no la hay, el mod deja
una nota a Claude y Claude te lo dice en su siguiente respuesta.

En el modo `intercept`, el mod **veta la compactación automática** (y su
cálculo previo) de la conversación principal. Las compactaciones de los
subagentes no se tocan, y un `/compact` que escribas sigue funcionando.

> **Cuidado con `intercept`:** si dejas que el contexto se llene del todo sin
> hacer el follow-up, la siguiente petición puede fallar por demasiado larga,
> porque ya no queda compactación que la salve. Haz el follow-up cuando veas el
> aviso, o escribe `/compact` si de verdad quieres compactar.

## Opciones

Dos capas. Debajo, la **configuración del plugin** (`userConfig`), que se
edita en el menú de configuración del plugin o en `pluginConfigs` de los
ajustes. Encima, lo que fijas desde el **panel o con `/follow-up`**, que la
sustituye campo a campo y se guarda en el almacén del mod (`$.store`).

| Opción | Valores | Por defecto | Para qué |
|---|---|---|---|
| `mode` | `manual`, `warn`, `intercept` | `warn` | Cuándo interviene (ver arriba). |
| `threshold` | `50` … `90` | `80` | % de contexto al que avisa: del umbral de compactación automática cuando Claude Code compacta antes del final de la ventana (400k en un modelo de 1M por defecto), si no de la ventana. La banda y `/follow-up status` dicen cuál, y la ventana de compactación que elegiste con `/autocompact` cuando es distinta («40 % of auto-compact at 902k (1M chosen)»). Follow-up solo lee esa elección; nunca la cambia. |
| `rename_previous` | on / off | on | Añade «→ part N» al título de la sesión anterior. |
| `handoff_effort` | `session`, `low`, `medium`, `high` | `session` | Cuánto piensa el modelo al escribir el traspaso. `session` aprovecha mejor la caché del prompt; otro nivel puede reescribir la caché de toda la conversación una vez, lo que cuesta más. |
| `new_session_start` | `wait`, `continue` | `wait` | `wait`: la sesión nueva resume y espera. `continue`: sigue con los próximos pasos. |
| `block_on_stash` | on / off | on | Trata un `git stash` como trabajo sin subir (sesiones en la nube). |
| `nest_under` | `first`, `group`, `previous` | `first` | Dónde van las sesiones nuevas (ver arriba). |
| `part_word` | `part`, `parte`, `partie`, `Teil`, `deel` | `part` | La palabra de los títulos. |
| `short_titles` | on / off | off | «parte 2» en vez de «Mi tarea · parte 2». |
| `preview_handoff` | on / off | off | Muestra el traspaso y pregunta antes de crear la sesión nueva (ver abajo). Desactivado: una pulsación y ninguna pregunta. |
| `claude_command` | un comando | `claude` | Comando que arranca Claude Code, para la sesión nueva en un ordenador local. Solo en la configuración del plugin. |

## Instalar

Este repositorio es un marketplace de plugins (`session-follow-up`) con un solo
plugin, `follow-up`. Elige **una** de las dos formas para cada ordenador, para
que el plugin no se cargue dos veces.

### Recomendado: añadirlo a tu cuenta de claude.ai (todas las sesiones)

Los plugins guardados en tu cuenta de claude.ai llegan a tus sesiones sin
instalarlos otra vez ([documentación](https://claude.com/docs/plugins/overview)):

1. Abre **[Customize → Plugins](https://claude.ai/customize/plugins)** en
   claude.ai o en la app de escritorio de Claude.
2. **Add → Add marketplace** y escribe
   `LuisPuertollano/claude-code-session-follow-up`.
3. Activa **Sync automatically**, para que cada versión nueva que llegue a
   `main` llegue también a tu cuenta.
4. Añade el plugin `follow-up` desde ese marketplace.

Dónde se carga, según la
[documentación](https://code.claude.com/docs/en/plugins/loading):

| Dónde | ¿Se cargan los plugins sincronizados? |
|---|---|
| Sesiones en la nube (claude.ai/code, apps) | ✅ al arrancar la sesión, pero no en las sesiones que crea follow-up (ver abajo) |
| Sesiones de terminal con tu cuenta de claude.ai | ✅ se sincronizan en segundo plano en cada arranque (`/reload-plugins` o reiniciar para cargarlo en una sesión en marcha) |
| Sesiones locales de la app de escritorio y Remote Control | no documentado; usan el CLI local, así que lo más probable es que sí |

Los plugins sincronizados no se cargan cuando la credencial viene de
`ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN` o `apiKeyHelper`, cuando está
definida `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`, con `--bare` o
`--safe-mode`, ni cuando `syncClaudeAiPlugins` es `false`.

### Alternativa: instalarlo en un solo ordenador

En el prompt de una sesión de terminal:

```
/plugin install follow-up --marketplace LuisPuertollano/claude-code-session-follow-up
```

Desde una shell:

```
claude plugin install follow-up --marketplace LuisPuertollano/claude-code-session-follow-up
```

La actualización automática está **desactivada por defecto** en los
marketplaces que no son los oficiales. Actívala una vez: `/plugin` →
**Marketplaces** → `session-follow-up` → activar la actualización automática.
Claude Code comprueba entonces si hay versión nueva en los diez minutos
siguientes a tu primer mensaje y la carga en el siguiente arranque
([documentación](https://code.claude.com/docs/en/plugins/install)). Un plugin
instalado así se queda en ese ordenador: no llega a las sesiones en la nube.

### Sesiones en la nube que crea follow-up

Las sesiones que crea follow-up no reciben ningún plugin sincronizado desde tu
cuenta de claude.ai: comprobado el 30-11-2026, cuando la parte 2 tenía vacía la
carpeta de plugins sincronizados mientras la parte 1, abierta desde la app de
escritorio, tenía `follow-up@synced`. Se pidió a Anthropic por `/feedback` el
30-11-2026 que las sesiones creadas con `create_session` reciban también los
plugins sincronizados de la cuenta, o que `create_session` acepte una lista de
plugins. Hasta entonces, cada entorno en la nube necesita una vez los dos
ajustes de abajo. Para cargar follow-up en ellos, haz que el entorno lo
descargue antes de que arranque Claude y nómbralo en `CLAUDE_CODE_PLUGIN_DIRS`:

- **Setup script** del entorno (en los ajustes del entorno):

  ```bash
  rm -rf /opt/follow-up
  git clone --depth 1 https://github.com/LuisPuertollano/claude-code-session-follow-up /opt/follow-up || true
  ```

- **Variable de entorno:** `CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up`

**Si usas también model-router.** Del mismo modo se carga el plugin
[model-router](https://github.com/LuisPuertollano/claude-model-router) en las
sesiones que crea follow-up. Añade al setup script, debajo de las líneas de
follow-up, y consérvalas cuando lo cambies:

```bash
# model-router setup
rm -rf /opt/model-router
git clone --depth 1 https://github.com/LuisPuertollano/claude-model-router /opt/model-router || true
```

y pon las dos carpetas en la variable, separadas por `:`:
`CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up:/opt/model-router`. Si falta una
carpeta, la otra se carga igual. Los dos plugins se instalan por separado; no
comparten marketplace.

Entonces se carga como `follow-up@inline`. Dos cosas a saber:

- **Gana la copia de la carpeta.** En una sesión que también recibe follow-up
  sincronizado desde tu cuenta, Claude Code carga la copia de la carpeta y deja
  fuera la sincronizada («follow-up@inline on this machine has the same name
  and takes precedence»), así que sincronizar el marketplace no la actualiza.
- **La carpeta puede ser más antigua que `main`.** Una sesión nueva puede
  arrancar con un `/opt/follow-up` que el setup script llenó antes: el
  30-11-2026, una sesión creada a las 16:52 UTC tenía un clon de las 16:08,
  anterior a la última fusión. Una sesión reanudada conserva su disco y no
  vuelve a ejecutar el script. Cambiar el texto del script (por ejemplo, con
  una línea de comentario con la fecha) hizo que la siguiente sesión nueva
  clonara la versión actual.

Por eso, desde la 0.4.9 la copia de la carpeta se actualiza sola: al arrancar
una sesión, si su carpeta es un clon limpio de este repositorio y `main` ha
avanzado, hace fast-forward (`git fetch` + `git merge --ff-only`), muestra un
toast, y la versión nueva se carga con la siguiente sesión o recarga. Una
carpeta con cambios locales, o un clon de otro repositorio, no se toca.
`/follow-up status` dice qué hizo («This copy: …»), qué versión se está
ejecutando y desde dónde («Running: …»), y si tu cuenta tiene también
follow-up sincronizado («Account copy: …»). Cuando la copia de la cuenta es más
nueva que la que se ejecuta, un toast lo dice al arrancar la sesión.

## Requisitos y límites

- **Dos formas de crear la sesión nueva.** En una sesión en la nube, el
  follow-up usa las herramientas del servidor `claude-code-remote`
  (`get_session`, `create_session`, `set_session_title`, `list_events`). Donde
  ese servidor no está disponible —una sesión en tu propio ordenador—, arranca
  la sesión nueva con `claude --bg` en la misma carpeta (ver
  [Sesiones en tu propio ordenador](#sesiones-en-tu-propio-ordenador-experimental)).
  `/follow-up status` dice qué forma usa esta sesión.
- **Varios repositorios.** `create_session` acepta un solo `source_url`, así
  que la sesión nueva empieza con el primer repositorio y se le pide que añada
  los demás ella misma con `add_repo`.
- **El nivel de esfuerzo se copia** a la sesión nueva (0.4.3). `create_session`
  lo rechaza en algunos contextos; entonces follow-up vuelve a crear la sesión
  sin él, para que el follow-up no se pare. El modelo y el modo de permisos se
  heredan.
- **La sesión nueva no recibe los plugins de tu cuenta.** Una sesión que
  follow-up crea con `create_session` arranca sin ningún plugin sincronizado
  desde tu cuenta de claude.ai, follow-up incluido, así que no tiene
  `/follow-up` para seguir la cadena. `create_session` no tiene ningún campo
  para plugins. Para cargar follow-up también en esas sesiones, ver
  [Sesiones en la nube que crea follow-up](#sesiones-en-la-nube-que-crea-follow-up).
- **Profundidad de anidado.** El servidor indica un límite de 8 niveles. Con
  `nest_under: first` cada parte está un nivel bajo la primera, así que una
  cadena no llega al límite; con `previous` puede pararse tras unos 8 eslabones
  (sin verificar).
- **Lo que fijas en el panel puede no durar** en la nube: el almacén del mod
  vive en el contenedor, que se recicla. Usa la configuración del plugin para
  lo que quieras que sea permanente.
- **El traspaso lo escribe el modelo** y se le puede escapar algo. Por eso se le
  pide a la sesión nueva que lea la anterior antes de suponer nada.
- **El follow-up espera a que termine el turno actual**, para que el traspaso
  vea toda la conversación.
- **Una sesión reanudada en un contenedor nuevo puede arrancar sin follow-up.**
  El 30-11-2026 una parte reanudada en un contenedor nuevo tenía
  `CLAUDE_CODE_PLUGIN_DIRS` pero no `/opt/follow-up` («Path not found»): el
  setup script no se había ejecutado ahí, así que `/follow-up` no existía. El
  mod no puede avisar, porque no está cargado. Para seguir desde una sesión así,
  pide allí a Claude un traspaso con las secciones de la
  [guía](#qué-pasa-al-ejecutarlo), abre tú una sesión nueva en el mismo entorno
  y pégalo; la nueva vuelve a cargar follow-up y puede seguir leyendo la
  anterior.

## Desarrollo

```
claude plugin validate .
claude plugin test .
```

Ninguno de los dos necesita credenciales; la CI los ejecuta en cada push y
pull request.

| Fichero | Contenido |
|---|---|
| `.claude-plugin/plugin.json` | Manifiesto y opciones (`userConfig`). |
| `.claude-plugin/marketplace.json` | Convierte este repositorio en un marketplace. |
| `types/index.d.ts` | Contrato del estado (`$.state`) y tipos de las opciones. |
| `hooks/hooks.json` | Nombra el módulo de hooks. |
| `hooks/register.tsx` | Hooks: arranque, conexiones, turnos, compactación, `/follow-up`, banda y panel; el flujo del follow-up. |
| `hooks/logic.ts` | Lógica pura: opciones, lectura de comandos, lectura de `get_session`, comprobaciones de git, títulos, traspaso y argumentos de `create_session`. |
| `hooks/follow-up.test.tsx` | Tests. |
| `docs/` | Esta guía, el estado de verificación, la web (`index.html`) y las imágenes (`assets/`, generadas con `assets/src/make_assets.py`). |

Cada cambio que llega a `main` sube `version` en `plugin.json` y añade una línea
a [CHANGELOG.md](../../CHANGELOG.md).
