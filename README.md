# Cornell Studio — Capital One Power Day Prep

App local-first para tomar **notas Markdown en formato Cornell**, generar **flashcards automáticas y manuales**, y repasar con **repetición espaciada (SM-2)** y dashboard de progreso.

## Características

- **100% Local y Markdown real:** cada nota se guarda como un archivo `.md` legible en `./notes/` (puedes abrirlo en VS Code, Obsidian o respaldarlo con Git).
- **Editor Cornell en 3 zonas:** filas sincronizadas `Cue ↔ Notas Markdown` + sección `Resumen`, con barra de formato rápido, vista lectura con modo **Active Recall** (oculta la columna de notas) y vista **Markdown crudo `.md`**.
- **Tarjetas desde tus notas:** cada fila Cornell (pregunta + respuesta) es una tarjeta de repaso. Puedes excluir una fila con «Excluir del repaso» (con Deshacer) y agregar tarjetas manuales extra `Q / A` dentro de la misma nota.
- **Repetición espaciada SM-2 (tipo Anki):** califica con teclas `1-3` (*No lo sabía / Con dudas / Lo sabía*), con intervalos calculados dinámicamente y refuerzo dentro de la sesión.
- **Módulos de estudio** (`public/js/modules.js` + `public/js/learn.js`): cada tema se aprende en 4 etapas — **Lectura → Preguntas → Práctica → Repaso**. Las preguntas que fallas van al error log de la ronda como tarjetas, y las tarjetas de un tema sólo entran al repaso diario cuando terminas su módulo (`lockedNotes`).
- **Glosario** (`public/js/glossary.js`): 117 términos en inglés con explicación, ejemplo con números y la frase para decirlo en la entrevista.
- **Hoy:** la sesión del día según el plan del coach (`public/js/study-plan.js`): repaso, lectura dirigida, práctica y STAR, con casillas que guardan tu avance. Abajo, tu preparación por ronda y las próximas sesiones.
- **Rondas del Power Day:** Agentic, Business Case, General Engineering y Behavioral son las categorías de las notas (`public/js/rounds.js`). Cada ronda tiene su página con qué evalúan, sus notas, sus sesiones y sus lecturas.
- **Ejercicios por ronda** (`public/js/drills.js` + `public/js/practice.js`), cada uno en dos modos: **Hoja de trabajo** (todo a la vista, sin reloj, para aprender) y **Modo entrevista** (un paso a la vez, cronómetro y preguntas del entrevistador en inglés):
  - **Business Case / General Engineering:** 7 cálculos con solución paso a paso y 5 fragmentos de código (Java, Python, JavaScript) con bugs sembrados según las 6 trampas.
  - **Agentic:** simulacro 20 + 5 en 5 fases con checklist, frases en inglés y tareas de construir y de diagnóstico.
  - **Behavioral:** historias STAR (`data/stories.json`) con revisión en vivo (Action ≥ 60 %, 2 números en el Result, primera persona, largo), matriz de 8 historias y ensayo cronometrado de 3 min con grabación opcional.
  - Los resultados se guardan en `data/settings.json` (`drillProgress`).
- **Cero dependencias externas:** corre directo con Node.js (`>= 20`), sin compilación ni `node_modules`.

## Cómo iniciar

```bash
npm start
```

Luego abre `http://127.0.0.1:3456` en tu navegador.

### Opciones por variables de entorno

```bash
PORT=4000 NOTES_DIR=~/Documents/powerday-notes npm start
```

## Atajos de teclado

- `⌘/Ctrl + K`: Buscar notas en la barra lateral
- `⌘/Ctrl + S`: Guardar nota actual inmediatamente
- En modo estudio: `Espacio` / `Enter` para revelar respuesta, `1`–`3` para calificar, `E` para abrir la nota fuente.

## Bibliografía

La sección **📚 Bibliografía** lista libros, cursos y artículos (O'Reilly, Educative, NeetCode, Structy y recursos gratuitos) con los capítulos exactos de cada tema y enlaces a las notas relacionadas. El catálogo vive en `public/js/bibliography.js` y el progreso de lectura se guarda en `data/settings.json` (`readingProgress`).

## Publicarla en internet (Render)

La app guarda archivos en disco, así que necesita un **disco persistente**: sin él, cada deploy borraría tus notas y tu progreso.

1. Sube este proyecto a un repositorio **privado** de GitHub.
2. En Render: **New → Blueprint** y elige el repositorio. `render.yaml` crea el servicio Docker (plan Starter) con un disco de 1 GB en `/var/data`.
3. Cuando lo pida, define `APP_PASSWORD`. El usuario es `yo` (cámbialo con `APP_USER`).

Cómo funciona:

- **Contraseña:** con `APP_PASSWORD` definida, todas las rutas excepto `/api/health` piden usuario y contraseña (HTTP Basic sobre HTTPS). Nunca la publiques sin contraseña: cualquiera podría editar tus notas.
- **Notas iniciales:** al arrancar, las notas de `notes/` incluidas en la imagen se copian al disco **una sola vez por archivo** (`lib/seed.js`). Una nota que editaste no se sobrescribe y una que borraste no vuelve. Para agregar notas nuevas desde tu máquina, súbelas al repo y vuelve a desplegar.
- **Lo que escribes en la versión en línea vive en el disco del servidor**, no en tu máquina. Para respaldarlo, descarga cada nota con el botón `.md`.

Para probar la imagen localmente:

```bash
docker build -t cornell-studio .
docker run --rm -p 3456:3456 -e APP_PASSWORD=algo-largo cornell-studio
```

## Pruebas

```bash
npm test
```
