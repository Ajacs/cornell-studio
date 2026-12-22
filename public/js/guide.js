/**
 * "Cómo usar" — the user guide, shown in the app and exported to GUIA.md.
 * Each section body is Markdown.
 */

export const GUIDE = [
  {
    id: 'idea',
    icon: '💡',
    title: 'La idea en un minuto',
    body: `Cornell Studio es tu entrenador para el Power Day de Capital One. Todo gira alrededor de un ciclo que se repite con cada tema:

1. **📖 Leer** lo justo para entender.
2. **✍️ Escribir** respuestas de memoria a preguntas de aplicación.
3. **🧮 Practicar**: cálculos, code review, simulacros o historias STAR, siempre en voz alta.
4. **🔁 Repasar** con tarjetas, para no olvidarlo.

Del 28 de diciembre al 10 de enero se suma **un simulacro realista al día**, con un escenario distinto cada vez.

Las 4 rondas (Agentic, Business Case, General Engineering y Behavioral) organizan todo: cada una tiene su página, sus módulos, sus ejercicios y su simulacro.`,
  },
  {
    id: 'hoy',
    icon: '☀',
    title: 'Tu día: la pantalla «Hoy»',
    body: `Es lo primero que abres. Te muestra **el tutorial del día** según el plan:

- Cada paso dice **qué hacer, cuánto tiempo y con qué botón**. Síguelos en orden.
- El círculo de cada paso se marca solo cuando la app puede saberlo (terminaste la lectura, las preguntas o tus tarjetas). Los demás los marcas tú con un clic; otro clic lo desmarca.
- Debajo ves tu avance por ronda y las próximas sesiones.
- Si agendaste fechas de rondas, arriba aparece la cuenta regresiva y, cuando falta poco, **qué toca** (simulacro 2 días antes, hoja de 1 página el día anterior, calentamiento el mismo día).

**Duración:** las tardes hasta el 27 son de 3 horas (7 a 10 pm); del 28 al 10, unas 4.5 horas.

**¿Día pesado?** Modo Ligero: el módulo (o una sola fase del simulacro) y las tarjetas. Mejor constante que intenso.`,
  },
  {
    id: 'modulos',
    icon: '📚',
    title: 'Módulos de estudio',
    body: `Cada tema importante es un módulo con **4 etapas**. Se abren desde «Hoy» o desde la página de su ronda (botón *Empezar* / *Continuar*):

1. **Lectura**: los capítulos indicados y tu nota del tema. Toca cada pregunta de la nota para desplegar su respuesta. Al terminar, *Ya lo leí*.
2. **Preguntas**: escribe tu respuesta **antes** de ver la modelo; luego *Ver respuesta modelo* y califícate:
   - **Lo sabía**: dijiste lo esencial.
   - **A medias** o **No lo sabía**: la pregunta se va a tu **error log** como tarjeta, para reforzarla.
3. **Práctica**: los ejercicios del tema. *Abrir* te lleva al ejercicio; marca la casilla cuando lo completes.
4. **Repaso**: *Terminar módulo y activar sus tarjetas*. **Hasta este momento, las tarjetas del tema no entran a tu repaso.**

Puedes moverte entre etapas con la barra de arriba y adelantar módulos de días futuros.`,
  },
  {
    id: 'tarjetas',
    icon: '🔁',
    title: 'Repasar tarjetas',
    body: `En *Repasar tarjetas* ves una pregunta; **contéstala en voz alta, en inglés**, y luego *Mostrar respuesta* (o Espacio). Califícate con honestidad:

- **No lo sabía** (tecla 1): vuelve hoy mismo.
- **Con dudas** (tecla 2): vuelve pronto.
- **Lo sabía** (tecla 3): vuelve en más días.

La app decide cuándo vuelve cada tarjeta (repetición espaciada). No hace falta recitar la respuesta palabra por palabra: si dijiste los 2 o 3 puntos clave, es «Lo sabía».

**Cuántas ves al día:** tus repasos pendientes + hasta **25 tarjetas nuevas** de módulos que ya terminaste. Lo ajustas en Ajustes.

**¿Por qué tengo 0 pendientes?** Porque todavía no terminas ningún módulo. Termina el del día y aparecen.

**Practicar todas** muestra todas las tarjetas, sin esperar su turno, por si quieres adelantar.`,
  },
  {
    id: 'rondas',
    icon: '🎯',
    title: 'Las páginas de cada ronda',
    body: `En el menú, *Rondas del Power Day*. Cada página tiene, de arriba a abajo:

- **Formato, qué evalúan y tu fecha** (*Cambiar* te lleva a Ajustes).
- **Tu preparación**: el porcentaje de dominio de sus tarjetas.
- **Módulos de estudio** de esa ronda.
- **Ejercicios** (o la guía 20 + 5 en Agentic y tus historias STAR en Behavioral).
- **Simulacro realista** con su banco de escenarios.
- **Notas, sesiones del plan y lecturas prioritarias.**`,
  },
  {
    id: 'ejercicios',
    icon: '🧮',
    title: 'Ejercicios: dos modos',
    body: `Cada ejercicio tiene dos botones:

- **Hoja de trabajo**: todo a la vista y sin reloj. Para aprender el patrón.
- **Modo entrevista**: un paso a la vez, cronómetro y la pregunta del entrevistador en inglés. Para acostumbrarte a la presión.

**Tipos de ejercicio:**
- **🧮 Cálculos** (Business Case y General Engineering): escribe tu razonamiento con supuestos, ve la solución paso a paso y califícate. Ten calculadora a la mano.
- **🐞 Code review**: código con bugs sembrados. Escribe tus hallazgos con número de línea, luego marca cuáles encontraste. En modo entrevista son 3 pasos: dry-run en voz alta, hallazgos y refactor.
- **🤖 Guía 20 + 5** (Agentic): las 5 fases de la tarea con su checklist y la frase en inglés para narrar. En modo entrevista, con reloj por fase. Practícala en un repo real con Claude Code.

Tus resultados se guardan y se ven en cada ejercicio (por ejemplo, «4/6 · 2 intentos»).`,
  },
  {
    id: 'star',
    icon: '🗣️',
    title: 'Historias STAR (Behavioral)',
    body: `En la página de Behavioral:

- **La matriz de 8 historias** (4 ejes × Set A y Set B) te muestra cuáles te faltan. *+ Escribir* abre una historia nueva en esa casilla.
- **El editor** revisa en vivo: Action ≥ 60 %, 2 números en el Result, «I» en primera persona y un largo de 2–3 minutos. Marca a qué punto de Brandon responde y si dejas claro el estado final del proyecto. **Escríbelas en inglés**, como las vas a contar.
- **Ensayar**: la pregunta del entrevistador y 3 minutos de cronómetro. Puedes grabarte (el audio no se guarda en ningún lado), y al terminar comparas con lo escrito.

Regla: no repitas historias entre las dos rondas de Behavioral.`,
  },
  {
    id: 'simulacros',
    icon: '🎭',
    title: 'Simulacros realistas',
    body: `Usan el prompt que te dio Mariana, adaptado a cada ronda. En la página de la ronda, sección *Simulacro realista*:

1. Revisa **«Bases listas»**: rinde más cuando tienes las bases (dominio de tarjetas ≥ 40 % y algunos ejercicios en modo entrevista).
2. *Copiar prompt* (o el de un escenario del banco: **uno distinto cada vez**).
3. Pégalo en un **chat nuevo con Claude** y responde **en voz alta, luego por escrito**, sin buscar nada.
4. Escribe **end interview** para recibir la evaluación en español.
5. Registra cómo te fue (**Strong / Mixed / Weak**) y lleva las brechas al **error log**.

**Agentic** se simula con Claude Code en un repo real: una sesión prepara el repo con las tareas, tú las resuelves en otra con el cronómetro, y vuelves a la primera para la discusión de 5 minutos.`,
  },
  {
    id: 'errorlog',
    icon: '🗂️',
    title: 'El error log',
    body: `Cada ronda tiene una nota **«Error log»**. Ahí llegan:

- Las preguntas de módulo que marcaste «A medias» o «No lo sabía» (automático).
- Las brechas de tus simulacros (las agregas tú: botón *+ Agregar fila* en la nota).

Formato de cada fila: **Cue** = la pregunta como te la hicieron; **Notes** = la respuesta que debiste dar, en 3–6 líneas. Esas filas son tarjetas: tu repaso diario ataca justo tus puntos débiles.`,
  },
  {
    id: 'notas',
    icon: '📄',
    title: 'Notas',
    body: `En *Notas* están todos tus temas en formato Cornell (pregunta ↔ respuesta + resumen).

- **✎ Editar** una fila, o *Editar todo* para la nota completa.
- **⊘ Excluir del repaso** saca una fila de tus tarjetas (aparece *Deshacer* por unos segundos; después, *↺ Incluir en el repaso*).
- **Ocultar notas (practicar)** tapa las respuestas para que te autoevalúes leyendo la nota.
- **+ Nueva nota Cornell** con plantillas por ronda.

Las notas están en inglés para que te familiarices con los términos.`,
  },
  {
    id: 'glosario',
    icon: '🔤',
    title: 'Glosario y bibliografía',
    body: `- **Glosario**: 117 términos en inglés. Cada uno con qué es, un ejemplo con números y la frase para decirlo en la entrevista. Busca por palabra (outbox, p99, virtual threads) o filtra por categoría.
- **Bibliografía**: libros, cursos y artículos con los **capítulos exactos**, filtrables por ronda. Marca cada uno como *Por leer → Leyendo → Leído*. Los capítulos corresponden a la edición indicada; si tienes otra, busca el tema en el índice.`,
  },
  {
    id: 'ajustes',
    icon: '⚙',
    title: 'Ajustes',
    body: `- **Fechas de tus rondas**: agrega cada una cuando te la confirmen. «Hoy» te avisará su protocolo.
- **Meta diaria** de tarjetas repasadas y **tarjetas nuevas por día** (25 por defecto).
- **Tema de los bloques de código** y números de línea.
- **Categorías**: las 4 rondas son categorías; no las renombres o sus páginas dejarán de encontrar sus notas.`,
  },
  {
    id: 'movil',
    icon: '📱',
    title: 'Teléfono y tableta',
    body: `- Abre **cornell-studio.onrender.com** e inicia sesión (usuario **yo** y tu contraseña).
- En Safari o Chrome: **«Agregar a pantalla de inicio»** para tenerla como app.
- En el teléfono el menú es una barra horizontal arriba: desliza para ver todas las secciones.
- **Usa sólo la versión en línea**, también en tu laptop: la versión local guarda su progreso por separado y no se sincronizan.

Ideal en ratos libres: tarjetas, glosario, preguntas de un módulo o ensayar una STAR.`,
  },
  {
    id: 'reglas',
    icon: '🏆',
    title: 'Las 5 reglas que hacen la diferencia',
    body: `1. **Escribe antes de ver la respuesta.** Es incómodo, y por eso funciona.
2. **Habla en voz alta, en inglés, todos los días.** La entrevista es oral.
3. **Califícate con honestidad.** Una calificación generosa sólo te esconde lo que te falta.
4. **Un simulacro diario del 28 al 10**, y al menos uno con una persona real.
5. **Duerme.** La memoria se consolida durmiendo; una noche corta borra parte del día.`,
  },
];

/** The guide as one Markdown document (for GUIA.md). */
export function guideMarkdown() {
  return ['# Guía de uso — Cornell Studio', '', ...GUIDE.flatMap((s) => [`## ${s.icon} ${s.title}`, '', s.body, ''])].join('\n');
}
