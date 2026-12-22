/**
 * Study modules: each topic is learned in four stages, in order:
 *   1. Lectura   — the topic's notes and the assigned chapter
 *   2. Preguntas — application questions answered from memory, then compared
 *   3. Práctica  — a drill, simulation phase or STAR story that uses it
 *   4. Repaso    — only then do the topic's cards enter the daily review
 * A note's cards stay out of the daily new-card queue until its module is done
 * (settings.lockedNotes), so review never starts on something not yet studied.
 */

export const MODULE_STAGES = [
  { id: 'read', label: 'Lectura' },
  { id: 'questions', label: 'Preguntas' },
  { id: 'practice', label: 'Práctica' },
  { id: 'review', label: 'Repaso' },
];

/** Notes kept out of the review because no round evaluates them. */
export const PARKED_NOTES = ['frontend-react-vue-architecture', 'nueva-nota-cornell'];

export const MODULES = [
  {
    id: 'm-ag-playbook',
    round: 'agentic',
    title: 'Dirigir a Claude Code como tech lead',
    why: 'Es lo que califica la ronda Agentic: planear antes de promptear, acotar, verificar con tests y entender cada línea del diff.',
    notes: ['agentic-claude-code-playbook'],
    reading: [
      { bib: 'claude-code-best-practices', what: 'Secciones «Explore, plan, code, commit» y «Write tests, commit; code, iterate, commit».' },
      { bib: 'claude-code-docs', what: 'Páginas Interactive mode y Checkpointing.' },
    ],
    questions: [
      {
        q: 'Te dan 20 minutos para agregar un límite diario por comercio. Narra tus primeros 6 minutos: qué haces y qué dices en voz alta.',
        model:
          'Min 0–3: leo el enunciado y CLAUDE.md, corro los tests base con el comando real (p. ej. `!./gradlew test`) y aclaro 1–2 dudas: ¿el límite incluye la compra que llega justo al tope? ¿se reinicia a medianoche de qué zona horaria? Min 3–6: Shift+Tab hasta Plan Mode, `@` a los archivos de autorización y pido un plan acotado con edge cases y tests, sin código. Lo critico en voz alta antes de aprobarlo: "Before any edit, I want us to agree on scope, edge cases and tests."',
      },
      {
        q: 'Claude propone una interfaz LimitPolicy, una fábrica y tres clases nuevas para ese cambio. ¿Qué haces y qué dices?',
        model:
          'Lo freno con Esc: es scope creep, una abstracción que el problema no pide y que agranda el diff y el riesgo. Le pido el cambio mínimo en la regla existente más sus tests, y menciono que si mañana hay más tipos de límite se extrae la abstracción. En voz alta: "I\'m stopping it here: this abstraction isn\'t needed yet. Let\'s keep the change to the minimal rule plus tests."',
      },
      {
        q: 'En la tarea de diagnóstico, ¿por qué pides primero un test que falle, y qué significa que falle "por la razón correcta"?',
        model:
          'Porque el test es la evidencia de que entendiste el bug: lo reproduce antes de tocar código de producción y después prueba que el fix lo arregló y que no vuelve (test de regresión). Falla por la razón correcta cuando el error es justo el comportamiento reportado (p. ej. "esperaba DECLINE y obtuvo APPROVE al llegar exacto al límite"), no un error de compilación, de datos de prueba o de otra cosa.',
      },
      {
        q: 'Escribiste `!test`, no apareció nada y Claude dice que todo pasa. ¿Qué ocurrió y qué haces?',
        model:
          '`!` ejecuta un comando de shell y `test` es un comando de la shell que evalúa una expresión y no imprime nada: no corrió ninguna prueba. No acepto el "todo pasa" sin evidencia: busco el comando real en CLAUDE.md, package.json o build.gradle y corro `!./gradlew test`, `!npm test` o `!pytest`.',
      },
      {
        q: 'Último minuto de la discusión: "What would you do with more time?". Da una respuesta de 30 segundos.',
        model:
          '"Three things. First, observability: a metric and a log on the new path so we can see declines by merchant. Second, a load test at two to three times peak to confirm the extra lookup doesn\'t hurt p99. Third, a contract test so consumers of this API can\'t break when the rule evolves." Tres puntos concretos y conectados a producción.',
      },
    ],
    practice: [
      { kind: 'agentic', id: 'agentic-sim', mode: 'sheet', label: 'Recorre las 5 fases en la Guía 20 + 5 (Hoja de trabajo)' },
      { kind: 'text', label: 'En card-auth-platform: presiona ? y corrige tu cheat sheet con los atajos reales de tu versión.' },
      { kind: 'agentic', id: 'agentic-sim', mode: 'interview', label: 'Una tarea de construir cronometrada 20 + 5, narrando en inglés' },
    ],
  },

  {
    id: 'm-ge-migration',
    round: 'engineering',
    title: 'Migrar sin downtime y sin perder datos',
    why: 'Es la fase 3 de General Engineering: la que separa a un Senior de un Staff.',
    notes: ['ge-alternatives-and-migration', 'architecture-service-layer-migration'],
    reading: [{ bib: 'monolith-to-microservices', what: 'Cap. 3 Splitting the Monolith: strangler fig, parallel run, branch by abstraction.' }],
    questions: [
      {
        q: 'Vas a mandar shadow traffic al servicio nuevo. ¿Por qué debe ser asíncrono y en dry-run? ¿Qué rompe si no lo es?',
        model:
          'Asíncrono para que la latencia o una caída del servicio nuevo no afecte la respuesta al cliente: el viejo responde y el nuevo procesa una copia aparte. Dry-run para que no tenga efectos externos: si el servicio nuevo cobrara, mandara correos o escribiera en la base de verdad, cada petición se duplicaría. Sólo se comparan respuestas y latencias.',
      },
      {
        q: 'Tienes que mover la dirección del cliente de una columna en `customer` a una tabla nueva, sin downtime. Da los pasos.',
        model:
          '1) Expand: crear la tabla nueva (nullable, sin romper v1). 2) Escribir en ambos lados: dual write en el código o CDC desde la columna vieja. 3) Backfill de lo histórico en lotes pequeños e idempotentes (`ON CONFLICT`). 4) Reconciliar: comparar conteos y valores hasta 0 % de diferencia varios días. 5) Mover lecturas a la tabla nueva, luego escrituras. 6) Contract: borrar la columna vieja sólo tras una ventana de estabilización.',
      },
      {
        q: 'El backfill de 500 millones de filas satura los IOPS de producción. ¿Cómo lo corres seguro?',
        model:
          'Lotes pequeños con pausa (throttling) y tamaño ajustable en caliente; upserts idempotentes para poder reanudar desde el último id; fuera de horas pico; vigilando latencia de la base y lag de las réplicas para frenar automáticamente si suben; y si se puede, leer de una réplica para no cargar el primary.',
      },
      {
        q: '¿Por qué se mueven primero las lecturas y luego las escrituras? ¿Cuál es el rollback en cada paso?',
        model:
          'Mover lecturas es reversible y de bajo riesgo: si los datos nuevos están mal, regresas las lecturas a la fuente vieja, que sigue siendo la verdad. Las escrituras se cortan al final porque ahí la fuente nueva se vuelve la verdad. Rollback: en lecturas, un feature flag de vuelta; en escrituras, mantener la sincronización hacia la vieja (CDC inverso) durante la estabilización para poder volver sin pérdida.',
      },
      {
        q: 'El entrevistador: "Why not just do a big-bang migration over a weekend?". Responde.',
        model:
          '"Because it bets everything on one irreversible step. If something is wrong on Monday, there is no safe way back, and we only find data issues under real traffic. An incremental path with shadow traffic, a canary and reconciliation gives us evidence at every step and a rollback that takes minutes." Además: no detiene la entrega del negocio.',
      },
    ],
    practice: [
      { kind: 'text', label: 'Dibuja de memoria Strangler → ACL → Shadow → Canary → Rollback y explícalo en 5 min, en inglés.' },
      { kind: 'text', label: 'Recita la tabla de alternativas descartadas sin verla; grábate 10 min y escucha dónde dudas.' },
      { kind: 'calc', id: 'calc-tandem-payouts', mode: 'interview', label: 'Cálculo: dispersión de nómina contra el límite del banco' },
    ],
  },

  {
    id: 'm-bc-framework',
    round: 'business',
    title: 'Business Case: enmarcar, leer código y recomendar',
    why: 'Los 3 pasos de la ronda en orden: cliente y negocio primero, dry-run del código en voz alta y una recomendación con observabilidad.',
    notes: ['business-case-framework', 'coding-staff-craft-and-patterns'],
    reading: [
      { bib: 'refactoring-fowler', what: 'Cap. 10 Simplifying Conditional Logic.' },
      { bib: 'google-code-review', what: 'What to look for in a code review.' },
    ],
    questions: [
      {
        q: 'Te presentan "tarjetas virtuales con límites por comercio". ¿Qué dices en los primeros 2 minutos, antes de cualquier arquitectura?',
        model:
          'Enmarco cliente y negocio: el cliente gana seguridad (si se filtra un número virtual, el daño tiene tope) a costa de un paso extra; el negocio reduce pérdidas por fraude y gana confianza. Riesgos: rechazos legítimos, latencia en la autorización, PII. Luego pregunto escala, latencia objetivo de la autorización y qué métrica define el éxito. "Before drawing boxes, what business metric defines success here?"',
      },
      {
        q: 'Ves `if (amount > limit)` en la regla de autorización. ¿Qué preguntas y por qué?',
        model:
          'Si una compra exactamente igual al límite debe aprobarse: `>` la aprueba y `>=` la rechaza. Es una regla de negocio, no una preferencia técnica, así que no asumo: lo pregunto y pido un test parametrizado con el caso exacto en el límite.',
      },
      {
        q: 'Encontraste 4 bugs en el fragmento. ¿Cómo cierras el paso de código para que suene a Staff?',
        model:
          'Propongo cómo mantenerlo correcto cuando cambien las reglas: cada regla en un predicado con nombre de dominio (o una cadena de reglas), tests parametrizados de cada borde encontrado, dinero en decimal, errores explícitos y nada de PII en logs. Si las reglas cambian seguido, una frontera de configuración con auditoría y feature flags.',
      },
      {
        q: 'Te piden la recomendación final. ¿Qué 5 cosas no pueden faltar?',
        model:
          'La decisión clara; cómo escala a 10× y dónde se rompe primero; el impacto en la métrica de negocio y en el cliente; cómo se mantiene sano (SLIs/SLOs, golden signals, métricas de negocio, alertas y runbooks); y el rollout reversible (shadow o canary con feature flag y disparador de rollback). Cierro con los 3 riesgos principales y su mitigación.',
      },
    ],
    practice: [
      { kind: 'code', id: 'code-authorize-java', mode: 'sheet', label: 'Code review: autorización de tarjeta (Java)' },
      { kind: 'code', id: 'code-cashback-python', mode: 'sheet', label: 'Code review: cashback mensual (Python)' },
      { kind: 'code', id: 'code-idempotency-js', mode: 'sheet', label: 'Code review: endpoint idempotente (JavaScript)' },
    ],
  },

  {
    id: 'm-bh-brandon',
    round: 'behavioral',
    title: 'Historias STAR que responden al feedback de Brandon',
    why: 'Los entrevistadores leen sus notas antes de entrar: números en los resultados, proyectos terminados y diagnóstico de equipos con IA.',
    notes: ['behavioral-brandon-remediation', 'staff-leadership-star-influence'],
    reading: [
      { bib: 'staff-engineers-path', what: 'Cap. 6 Why Have We Stopped? (Brandon #2).' },
      { bib: 'accelerate', what: 'Cap. 2 Measuring Performance (métricas DORA para Brandon #1 y #3).' },
    ],
    questions: [
      {
        q: 'Tu historia termina en "and it improved maintainability". Reescribe el cierre para que responda a Brandon #1.',
        model:
          'Usa la fórmula con al menos 2 números reales: "As a result, we went from 15 services to 1 (−93 % of pipelines to maintain), and the new product shipped on that architecture with zero regressions." Si un número no lo tienes confirmado, no lo inventes: usa el que sí tengas (15 → 1, 0.001 RPS) y busca el otro antes de la entrevista.',
      },
      {
        q: 'Te preguntan: "So the project stayed a POC and you moved on?". Responde sin sonar a que lo abandonaste.',
        model:
          'Encuadra la decisión: "The data — around 250 users at 0.001 RPS — showed rewriting the legacy system had no positive ROI. So I made a call: stop the rewrite and apply the validated architecture from day one in the next strategic product, Control Tower, where it went to production." Di qué se completó (el diagnóstico y el POC validado) y dónde vive hoy.',
      },
      {
        q: '¿Cómo distingues un equipo que usa bien la IA de uno que produce "fast garbage"? Da 3 señales.',
        model:
          '1) DORA junto con calidad: baja el lead time sin que suban el change failure rate, el rework ni los defectos. 2) Madurez del flujo: contexto del repo y guardrails (CLAUDE.md), plan primero y tests primero. 3) Fricción cualitativa en 1:1 cortos con los leads. Nunca líneas de código ni licencias usadas.',
      },
      {
        q: 'En tu respuesta dijiste "we" 9 veces y "I" 2. ¿Qué cambia y por qué importa?',
        model:
          'El entrevistador evalúa lo que tú hiciste a nivel Staff; con "we" tu aporte se vuelve invisible y te van a interrumpir con "what did you personally do?". En la Action (60 % del tiempo) narra tus decisiones: "I measured…, I proposed…, I aligned…". Usa "we" sólo para el resultado del equipo.',
      },
    ],
    practice: [
      { kind: 'text', label: 'En la ronda Behavioral, completa la matriz de 8 historias con 2 números en cada Result.' },
      { kind: 'text', label: 'Ensaya con cronómetro la historia del monolito modular (Brandon #1 y #2).' },
    ],
  },

  {
    id: 'm-ge-fundamentals',
    round: 'engineering',
    title: 'Escala, latencia y capacidad',
    why: 'La fase 1 de General Engineering: convertir RPS, latencia y recursos en decisiones con números.',
    notes: ['sd-fundamentos-escala', 'business-numbers-unit-economics'],
    reading: [{ bib: 'ddia', what: 'Cap. 1 Reliable, Scalable, and Maintainable Applications (percentiles y carga).' }],
    questions: [
      {
        q: 'Tu API tiene 200 ms de latencia promedio y el p99 en 2.1 s. ¿Qué le dices al equipo que celebra el promedio?',
        model:
          'Que el promedio esconde la cola: 1 de cada 100 peticiones tarda más de 2 s, y en una pantalla que llama a 10 servicios eso le pasa a cerca del 10 % de los usuarios. Se mide y se alerta por p99 (y p50), no por promedio.',
      },
      {
        q: 'Un servicio recibe 300 req/s y su dependencia sube de 100 ms a 3 s. ¿Cuántas peticiones quedan en vuelo y qué se agota primero?',
        model:
          'Ley de Little: 300 × 3 = 900 en vuelo (antes 30). Se agota el pool más chico de la cadena, normalmente los hilos del servidor (200 en Tomcat) o el pool de conexiones a la base, mucho antes que la memoria. Defensa: timeouts cortos, bulkhead y circuit breaker.',
      },
      {
        q: '10 millones de transacciones al día de 2 KB cada una. ¿RPS promedio, pico y almacenamiento al año?',
        model:
          '10M ÷ 10⁵ s ≈ 100 RPS (exacto ≈ 116); pico 5–10× ≈ 600–1,200 RPS. 10M × 2 KB = 20 GB/día × 365 ≈ 7.3 TB/año crudos, × 2–3 por índices y réplicas ≈ 15–22 TB. Di los supuestos en voz alta.',
      },
      {
        q: 'El autoscaling subió de 8 a 30 instancias y la base colapsó. ¿Por qué escalar empeoró todo?',
        model:
          'Cada instancia abre su pool (30 × 40 = 1,200 conexiones) contra una base que acepta 500: más instancias = más presión sobre el recurso compartido que ya era el cuello de botella. Solución: PgBouncer, tope de instancias y escalar por latencia o profundidad de cola, no por CPU.',
      },
    ],
    practice: [
      { kind: 'calc', id: 'calc-capacity-5m', mode: 'interview', label: 'Cálculo: capacidad y almacenamiento de una app de pagos' },
      { kind: 'calc', id: 'calc-notifications', mode: 'interview', label: 'Cálculo: plataforma de alertas en tiempo real' },
    ],
  },

  {
    id: 'm-ge-resilience',
    round: 'engineering',
    title: 'Resiliencia: reintentos, breakers y degradación',
    why: 'La fase 3 del simulacro: cuando te inyectan una falla, esto es lo que tienes que saber aplicar.',
    notes: ['sd-resiliencia-kubernetes-kafka'],
    reading: [
      { bib: 'sre-book', what: 'Cap. 22 Addressing Cascading Failures.' },
      { bib: 'aws-builders-library', what: 'Timeouts, retries, and backoff with jitter.' },
    ],
    questions: [
      {
        q: 'Un proveedor externo falla el 50 % y tu código reintenta 3 veces en 3 capas. ¿Qué le pasa al proveedor y qué cambias?',
        model:
          'Cada llamada original se vuelve hasta 27 (3 × 3 × 3): lo rematas justo cuando está débil (retry storm). Reintentos en una sola capa, con backoff exponencial y jitter, un presupuesto de reintentos, sólo en operaciones idempotentes, y un circuit breaker que deje de llamar y use un fallback.',
      },
      {
        q: 'El circuit breaker está abierto contra el banco. ¿Qué le pasa a un pago nuevo?',
        model:
          'No falla ni se pierde: se queda en cola (QUEUED) y se envía cuando el breaker pasa a half-open y las llamadas de prueba funcionan. Al cliente se le muestra "en proceso", y el negocio monitorea la antigüedad de la cola.',
      },
      {
        q: 'Tu health check de liveness hace `SELECT 1` a la base. La base se pone lenta. Cuenta qué pasa.',
        model:
          'Todas las instancias fallan el probe a la vez, Kubernetes las reinicia, mientras arrancan no atienden, las que quedan reciben todo el tráfico y caen también, y al volver todas abren conexiones al mismo tiempo contra la base lenta. Convertiste "lento" en "caído". Liveness revisa sólo el proceso; la base va en readiness con cuidado o en breakers.',
      },
      {
        q: 'Hay sobrecarga en día de pago. ¿En qué orden degradas una app bancaria?',
        model:
          'De menos a más crítico: apagar recomendaciones y analítica → historial resumido o desde cache → saldo con "actualizado hace X s" → operaciones nuevas en cola con "en proceso". Nunca se degradan la corrección del dinero ni los pagos ya aceptados.',
      },
    ],
    practice: [
      { kind: 'text', label: 'Explica en voz alta, en 2 min, los 3 estados de un circuit breaker con un ejemplo de tu experiencia.' },
      { kind: 'code', id: 'code-retry-python', mode: 'interview', label: 'Code review: reintentos con cache de respaldo' },
    ],
  },

  {
    id: 'm-bc-numbers',
    round: 'business',
    title: 'Economía unitaria para decidir con números',
    why: 'El paso 1 del Business Case: cálculos de negocio con supuestos dichos en voz alta.',
    notes: ['case-staff-platform-tradeoffs'],
    reading: [{ bib: 'refactoring-fowler', what: 'Cap. 3 Bad Smells in Code (vocabulario para el code review).' }],
    questions: [
      {
        q: 'Una regla antifraude evita $300K/mes, cuesta $8K/mes y genera falsos positivos sobre el 1 % de $400M con 2 % de interchange. ¿La lanzas?',
        model:
          'Interchange perdido: 1 % × $400M = $4M bloqueados × 2 % = $80K/mes. Neto: $300K − $80K − $8K = +$212K/mes: sí, pero en shadow mode o canary vigilando falsos positivos y churn, porque un rechazo legítimo también arriesga perder al cliente (LTV).',
      },
      {
        q: 'Una migración cuesta $600K y ahorra $50K/mes en nube más 4 horas por semana a 20 devs a $60/h. ¿Payback?',
        model:
          'Horas: 4 × 20 × $60 × 50 semanas ≈ $240K/año = $20K/mes. Ahorro total ≈ $70K/mes → payback ≈ $600K ÷ $70K ≈ 8.6 meses. Menciona el costo de oportunidad: qué features se retrasan mientras ese equipo migra.',
      },
      {
        q: '¿Cuándo eliges innersource en lugar de construir o comprar?',
        model:
          'Cuando otra área ya tiene la capacidad al 70–80 %: extenderla evita duplicar, sube los estándares well-managed para todos y acelera a la organización. Comprar si no es diferenciador y el vendor cumple compliance; construir si es ventaja competitiva o ningún vendor cumple latencia o integración.',
      },
    ],
    practice: [
      { kind: 'calc', id: 'calc-fraud-rule', mode: 'interview', label: 'Cálculo: ¿lanzas la regla antifraude?' },
      { kind: 'calc', id: 'calc-approval-lift', mode: 'interview', label: 'Cálculo: subir la tasa de aprobación' },
      { kind: 'calc', id: 'calc-nat-gateway', mode: 'interview', label: 'Cálculo: NAT Gateway contra VPC Endpoint' },
    ],
  },

  {
    id: 'm-ge-data',
    round: 'engineering',
    title: 'Datos, consistencia e idempotencia',
    why: 'Lo que más se pregunta en sistemas de dinero: replicación, consistencia, outbox y entrega at-least-once.',
    notes: ['sd-datos-consistencia-recuperacion', 'sd-dinero-idempotencia-mensajeria'],
    reading: [
      { bib: 'monolith-to-microservices', what: 'Cap. 4 Decomposing the Database.' },
      { bib: 'outbox-pattern', what: 'Transactional outbox (10 min).' },
    ],
    questions: [
      {
        q: 'Un usuario con $1,000 manda dos adelantos de $800 al mismo tiempo, y ambos se aprueban. ¿Qué falló y cómo lo evitas?',
        model:
          'Las dos peticiones leyeron $1,000 antes de que alguna escribiera (lectura y débito no atómicos), o se validó contra una réplica atrasada. Validar y debitar en una sola operación atómica contra el primary: `UPDATE wallet SET available = available - 800 WHERE id = ? AND available >= 800` y, si afecta 0 filas, rechazar.',
      },
      {
        q: 'Tu código guarda el pago en Postgres y luego publica a Kafka. ¿Qué dos fallas pueden pasar y cómo las resuelves?',
        model:
          '1) Se guarda y el evento se pierde si el proceso muere entre los dos pasos. 2) Dentro de la transacción, se publica y luego la base hace rollback: evento de un pago que no existe. Solución: transactional outbox (pago y evento en la misma transacción, un relay publica después) y consumidores idempotentes porque el relay es at-least-once.',
      },
      {
        q: 'El negocio dice "RPO 0 y RTO 15 minutos". ¿Qué implica cada uno para el diseño?',
        model:
          'RPO 0: replicación síncrona (idealmente dos réplicas y esperar a una, para que una caída de réplica no bloquee escrituras). RTO 15 min: una réplica lista para promoverse y un failover automatizado o muy ensayado; restaurar desde backup no cabe en 15 minutos.',
      },
      {
        q: 'La app reintenta un pago porque la respuesta se perdió. ¿Cómo garantizas que se cobre una sola vez?',
        model:
          'Idempotency-Key generada por el cliente; el servidor la inserta primero como IN_PROGRESS con restricción UNIQUE (sólo una petición gana), guarda la respuesta en la misma transacción que el cobro y devuelve esa respuesta en los reintentos. Misma llave con otro contenido → error. TTL para limpiar.',
      },
    ],
    practice: [
      { kind: 'text', label: 'Dibuja el flujo del outbox de punta a punta y explica qué pasa si el relay muere a la mitad.' },
      { kind: 'calc', id: 'calc-error-budget', mode: 'interview', label: 'Cálculo: error budget después de un incidente' },
    ],
  },

  {
    id: 'm-bc-java-concurrency',
    round: 'business',
    title: 'Concurrencia en Java: hilos, races y virtual threads',
    why: 'Los bugs de estado compartido son de las trampas más comunes en el código del Business Case, y el repo de Agentic puede ser Java.',
    notes: ['java-concurrency'],
    reading: [
      { bib: 'ddia', what: 'Cap. 7 Transactions: lost updates y write skew (la misma race condition, ahora en la base de datos).' },
    ],
    questions: [
      {
        q: '`if (spent + amount <= limit) { spent += amount; }` corre en 200 hilos. ¿Qué falla y cómo lo arreglas en una sola JVM?',
        model:
          'Es check-then-act: dos hilos leen el mismo `spent`, ambos pasan el if y ambos suman, así que se excede el límite. En una JVM: hacer la lectura y el cambio atómicos, p. ej. `map.compute(card, (k, v) -> …)` que verifica y suma dentro de la misma operación, o un lock que cubra las dos líneas.',
      },
      {
        q: 'Ahora el servicio corre en 3 instancias. ¿Sirve todavía tu solución? ¿Qué cambias?',
        model:
          'No: compute, AtomicLong o synchronized sólo protegen una JVM; cada instancia tiene su contador y aprobaría hasta el límite (3× en total). El límite necesita una fuente compartida: `UPDATE card_limits SET spent = spent + :amount WHERE card_id = :id AND spent + :amount <= :limit` (0 filas = rechazo), o una operación atómica en Redis.',
      },
      {
        q: 'El código hace `CompletableFuture.supplyAsync(() -> bankClient.pay(...))`. ¿Qué riesgo ves?',
        model:
          'Sin executor corre en el ForkJoinPool común, pensado para trabajo de CPU (núcleos − 1 hilos). Una llamada bloqueante lo agota y afecta a todo lo que lo use en la JVM. Pasar un executor propio (o `newVirtualThreadPerTaskExecutor`), agregar `orTimeout` y manejar el error con `exceptionally`.',
      },
      {
        q: '¿Cuándo usarías virtual threads, cuándo no, y qué tendrías que limitar aunque los uses?',
        model:
          'Sí para trabajo I/O-bound con estilo bloqueante (cada petición llama al banco o a la base): escalan a cientos de miles porque se desmontan al bloquear. No aceleran trabajo de CPU. No se ponen en un pool. Hay que limitar lo de abajo: un Semaphore hacia el banco (150 TPS) y el pool de conexiones a la base, porque ahora el techo de 200 hilos ya no te protege.',
      },
      {
        q: '`volatile long counter; counter++` en varios hilos. ¿Es correcto?',
        model:
          'No: volatile garantiza visibilidad (todos ven la última escritura), no atomicidad; `counter++` sigue siendo leer-sumar-escribir y se pierden incrementos. Usar `AtomicLong.incrementAndGet()` o `LongAdder` si hay mucha contención.',
      },
    ],
    practice: [
      { kind: 'code', id: 'code-concurrency-java', mode: 'sheet', label: 'Code review: límite diario concurrente (Java)' },
      { kind: 'code', id: 'code-concurrency-java', mode: 'interview', label: 'El mismo fragmento en Modo entrevista, narrando en inglés' },
      { kind: 'text', label: 'Explica en voz alta, en 2 min, por qué un lock en memoria no protege un límite con 3 instancias y qué harías en su lugar.' },
    ],
  },

  {
    id: 'm-bc-ops',
    round: 'business',
    title: 'Recomendación final: escala, impacto y salud',
    why: 'El paso 3 del Business Case: demostrar que sabes mantener sana la propuesta en producción.',
    notes: [],
    reading: [
      { bib: 'sre-book', what: 'Cap. 4 Service Level Objectives.' },
      { bib: 'sre-workbook', what: 'Cap. 5 Alerting on SLOs.' },
    ],
    questions: [
      {
        q: 'Propusiste alertas de fraude por SMS. ¿Qué SLI y SLO definirías, y qué métrica de negocio vigilarías?',
        model:
          'SLI: % de alertas entregadas en menos de 30 s; SLO: 99.5 % al mes. Golden signals del servicio (latencia, tráfico, errores, saturación de la cola). Negocio: % de clientes que responden, falsos positivos y fraude evitado vs. interchange perdido.',
      },
      {
        q: 'El entrevistador dice: "This will cost too much at 10× the volume". ¿Cómo respondes?',
        model:
          'Con números y opciones: estimo el costo por transacción hoy y a 10×, identifico qué crece lineal (mensajes SMS) y qué no, y propongo palancas: canal push antes que SMS, agrupar alertas, umbrales por riesgo. Si el beneficio neto por cliente sigue positivo a 10×, la inversión se sostiene.',
      },
      {
        q: '¿Cómo lanzas el cambio para poder revertirlo en minutos?',
        model:
          'Shadow mode primero (calcula la decisión sin afectar al cliente y compara), luego canary 1 % → 5 % → 25 % → 100 % detrás de un feature flag, con disparadores automáticos de rollback por 5xx, p99 o una métrica de negocio (tasa de aprobación) fuera de rango.',
      },
    ],
    practice: [
      { kind: 'code', id: 'code-expiry-java', mode: 'interview', label: 'Code review: fecha de vencimiento (Java)' },
      { kind: 'text', label: 'Recomendación de 3 minutos en voz alta para el caso de tarjetas virtuales: decisión, escala, impacto, salud y rollout.' },
    ],
  },

  {
    id: 'm-ge-ops-security',
    round: 'engineering',
    title: 'Operación y seguridad: SLOs, tracing y zero trust',
    why: 'Dos de las 4 competencias oficiales de General Engineering: operational readiness y security & governance.',
    notes: ['sd-operacion-slo-observabilidad', 'sd-seguridad-gobierno'],
    reading: [{ bib: 'observability-engineering', what: 'Cap. 12 Using Service-Level Objectives for Reliability.' }],
    questions: [
      {
        q: 'Tu SLO es 99.9 % y ya gastaste el 70 % del error budget el día 8. ¿Qué haces?',
        model:
          'Burn rate alto (a ese ritmo se acaba el día ~11). Según la error budget policy acordada con producto: congelar cambios riesgosos, postmortem de lo que lo consumió y trabajo de confiabilidad; las features salen detrás de flags con canary.',
      },
      {
        q: 'Un pago tardó 9 segundos y pasa por 4 servicios y una cola. ¿Cómo encuentras dónde se fue el tiempo?',
        model:
          'Tracing distribuido con OpenTelemetry: el traceparent viaja por los headers HTTP y por los headers del mensaje en la cola (y en la fila del outbox), así la traza no se corta en lo asíncrono. Con un correlation id de negocio (payment_id) en los logs, ves qué span se llevó los 9 s.',
      },
      {
        q: 'El regulador pregunta quién puede mover dinero en producción. ¿Qué controles describes?',
        model:
          'Sólo identidades de servicio (orquestador y adaptador del banco) verificadas con mTLS; ningún humano con acceso permanente: acceso just-in-time aprobado por otra persona y grabado, y break-glass auditado; credenciales en HSM/KMS con rotación automática; y un audit log inmutable como evidencia.',
      },
    ],
    practice: [
      { kind: 'text', label: 'Diseña en voz alta el dashboard de un servicio de pagos: 4 golden signals + 3 métricas de negocio + 2 alertas por burn rate.' },
    ],
  },

  {
    id: 'm-ge-tandem',
    round: 'engineering',
    title: 'Ejemplo resuelto: el caso Tandem de punta a punta',
    why: 'Un caso completo con las 4 fases resuelto, para usarlo como modelo antes de tus simulacros con otros escenarios.',
    notes: ['sd-caso-tandem-staff'],
    reading: [{ bib: 'hard-parts', what: 'Cap. 15 Build Your Own Trade-Off Analysis.' }],
    questions: [
      {
        q: 'Tandem tiene seis síntomas. ¿En qué tres problemas los reagrupas y por qué importa separarlos?',
        model:
          'Corrección del dinero (duplicados, perdidos, drift), capacidad y aislamiento (lentitud, cascada) y operación y gobierno (enterarse por LinkedIn, regulador). Importa porque cada uno se resuelve distinto: escalar infraestructura no arregla el modelo del dinero, sólo duplica pagos más rápido.',
      },
      {
        q: '¿Cuál es la causa raíz de los pagos duplicados y cuál es la regla que la elimina?',
        model:
          'Un timeout con el banco se trata como "falló" y se reintenta, pero el banco ya había pagado. Regla: un pago en estado UNKNOWN nunca se reenvía a ciegas; se resuelve consultando el estado o con el archivo de liquidación. Más un ID determinista con UNIQUE.',
      },
      {
        q: '"¿Por qué no microservicios para todo?" Defiende tu decisión en 30 segundos.',
        model:
          '"With 14 engineers, 20 services means 20 pipelines, 20 on-call rotations and distributed transactions where today we have one. I extract three things by criticality — the ledger, the payment orchestrator and the bank adapters — and keep the rest as a modular monolith with clear boundaries, ready to extract when a module needs it."',
      },
    ],
    practice: [
      { kind: 'text', label: 'Sin ver la nota, explica la fase 0 de Tandem (qué haces en 10 días) en 3 minutos, en inglés.' },
    ],
  },
];

/** Optional "ver" step per module: what to watch and what to look for. */
export const MODULE_WATCH = {
  'm-ag-playbook': [
    'En el canal de YouTube de Anthropic busca una demo de Claude Code (15 min). Fíjate en cuándo usan Plan Mode, cómo acotan el prompt y cómo revisan el diff antes de aceptar.',
  ],
  'm-ge-migration': [
    'En tu curso de NeetCode o Educative, ve la lección sobre migraciones o microservicios (15 min). Anota en qué coincide y en qué difiere de tu secuencia strangler → shadow → canary.',
  ],
  'm-ge-fundamentals': [
    'En Grokking the Modern System Design Interview (Educative), recorre el módulo Back-of-the-envelope Calculations y resuelve su ejemplo antes de ver la solución.',
  ],
  'm-ge-resilience': [
    'En Educative, el building block Rate Limiter (15 min): fíjate en el token bucket y en cómo hacerlo distribuido.',
  ],
  'm-bh-brandon': [
    'Ve tu propia grabación de la STAR más reciente. Mide con un cronómetro cuánto dura la Action y cuenta cuántas veces dices «I» y cuántas «we».',
  ],
};

export function moduleById(id) {
  return MODULES.find((m) => m.id === id) || null;
}

/** Notes whose cards wait until their module is completed. */
export function initialLockedNotes(moduleProgress = {}) {
  const locked = new Set(PARKED_NOTES);
  for (const m of MODULES) {
    if (moduleProgress[m.id]?.done) continue;
    m.notes.forEach((n) => locked.add(n));
  }
  return [...locked];
}
