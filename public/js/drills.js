/**
 * Practice drills per round. Each drill runs in two modes:
 *  - 'sheet'     (Hoja de trabajo): everything visible, no time limit, to learn.
 *  - 'interview' (Modo entrevista): one step at a time with a countdown, to rehearse.
 * Interviewer lines are in English, like the real Power Day.
 */

export const CODE_TRAPS = [
  { id: 'boundary', label: 'Fronteras (off-by-one, > vs >=)' },
  { id: 'boolean', label: 'Lógica booleana y precedencia' },
  { id: 'parsing', label: 'Parsing de strings, números, fechas y dinero' },
  { id: 'null', label: 'Null / orden de evaluación' },
  { id: 'state', label: 'Estado compartido, concurrencia y reintentos' },
  { id: 'wellmanaged', label: 'Well-managed: PII, errores, observabilidad' },
];

export const CALC_DRILLS = [
  {
    id: 'calc-capacity-5m',
    rounds: ['business', 'engineering'],
    title: 'Capacidad y almacenamiento de una app de pagos',
    minutes: 4,
    prompt:
      '5,000,000 usuarios activos hacen 4 transacciones al día. Cada transacción pesa 2 KB, se retiene 5 años, el pico es 8× el promedio y el SLO es 99.95 %.',
    ask: ['RPS promedio y pico', 'Almacenamiento por día y a 5 años', 'Ancho de banda en el pico (Mbps)', 'Error budget en minutos al mes'],
    interviewer: 'Walk me through your assumptions out loud before you calculate.',
    steps: [
      '5M × 4 = 20M transacciones/día.',
      '20M ÷ 86,400 s ≈ 231 RPS promedio (mental: 20M ÷ 10⁵ = 200).',
      'Pico 8× ≈ 1,850 RPS → diseñar para 2,500–3,000.',
      '20M × 2 KB = 40 GB/día → × 365 × 5 ≈ 73 TB crudos.',
      'Con índices y réplicas (3×) serían ~220 TB: guardar 90 días calientes (~10.8 TB) y archivar el resto en S3 Glacier.',
      '1,850 RPS × 2 KB ≈ 3.7 MB/s × 8 ≈ 30 Mbps.',
      '99.95 % de 43,200 min → 0.05 % ≈ 21.6 min/mes.',
    ],
    answer: '≈231 RPS promedio · ≈1,850 pico · 40 GB/día · ≈73 TB a 5 años · ≈30 Mbps · ≈21.6 min/mes',
    source: 'Ejercicio 1 de tu hoja de números',
  },
  {
    id: 'calc-fraud-rule',
    rounds: ['business'],
    title: '¿Lanzas la regla antifraude?',
    minutes: 4,
    prompt:
      'Se procesan $500M/mes en compras con 2 % de interchange y hay $2M/mes de fraude. Una regla nueva bloquea el 30 % del fraude, cuesta $50,000 construirla y $5,000/mes operarla, pero genera 0.5 % de falsos positivos sobre compras legítimas.',
    ask: ['Fraude evitado al mes', 'Ingreso perdido por falsos positivos', 'Beneficio neto mensual y payback', 'Tu recomendación'],
    interviewer: 'Would you launch it? What would make you change your mind?',
    steps: [
      'Fraude evitado: 30 % × $2M = +$600,000/mes.',
      'Compras legítimas bloqueadas: 0.5 % × $500M = $2.5M/mes.',
      'Interchange perdido: 2 % × $2.5M = −$50,000/mes.',
      'Operación: −$5,000/mes → neto +$545,000/mes.',
      'Payback: $50,000 ÷ $545,000 ≈ 0.09 meses (~3 días).',
      'Lanzar en shadow mode / canary y vigilar churn: si los falsos positivos subieran al 6 %, el interchange perdido ($600K) se comería todo el beneficio.',
    ],
    answer: '+$545K/mes neto · payback ~3 días · sí, pero con shadow mode y monitoreo de falsos positivos y churn',
    source: 'Ejercicio 2 de tu hoja de números',
  },
  {
    id: 'calc-approval-lift',
    rounds: ['business'],
    title: 'Subir la tasa de aprobación',
    minutes: 3,
    prompt:
      'Un modelo nuevo sube la aprobación de 90 % a 92 % sobre $100M/mes de compras intentadas, con 2 % de interchange. Construirlo cuesta $200,000 y operarlo $10,000/mes.',
    ask: ['Ingreso incremental al mes y al año', 'Beneficio neto mensual', 'Payback'],
    interviewer: 'Is two percentage points worth a quarter of engineering work?',
    steps: [
      'Volumen extra aprobado: 2 % × $100M = $2M/mes.',
      'Interchange incremental: 2 % × $2M = $40,000/mes ($480K/año).',
      'Neto: $40,000 − $10,000 = $30,000/mes.',
      'Payback: $200,000 ÷ $30,000 ≈ 6.7 meses.',
      'Además del dinero: menos clientes frustrados por rechazos (retención y LTV).',
    ],
    answer: '+$40K/mes ($480K/año) · neto $30K/mes · payback ≈ 6.7 meses',
    source: 'Fórmula 5 de tu hoja de números',
  },
  {
    id: 'calc-notifications',
    rounds: ['engineering', 'business'],
    title: 'Plataforma de alertas en tiempo real',
    minutes: 4,
    prompt:
      '20M clientes reciben en promedio 3 alertas al día (compras, saldo, fraude). El pico es 10× el promedio. Cada alerta guardada pesa 1 KB y se conserva 90 días en la base caliente con factor 3× por índices y réplicas.',
    ask: ['Alertas por segundo promedio y pico', 'Almacenamiento caliente', '¿Qué componente se satura primero?'],
    interviewer: 'Where does this design break first, and how would you know?',
    steps: [
      '20M × 3 = 60M alertas/día.',
      '60M ÷ 86,400 ≈ 694/s promedio → pico ≈ 6,900/s.',
      '60M × 1 KB = 60 GB/día × 90 días = 5.4 TB → × 3 ≈ 16 TB.',
      'A 6,900 escrituras/s, una sola instancia de Postgres (1k–5k TPS de escritura) se queda corta: cola (SQS) + escritura por lotes o un almacén key-value.',
      'Se sabría por saturación: profundidad de cola y latencia de escritura, no por CPU.',
    ],
    answer: '≈694/s promedio · ≈6,900/s pico · ≈16 TB calientes · se satura la escritura en la base',
    source: 'Nuevo (caso 3 de tu framework)',
  },
  {
    id: 'calc-error-budget',
    rounds: ['engineering'],
    title: 'Error budget después de un incidente',
    minutes: 3,
    prompt:
      'Tu API tiene un SLO de 99.9 % mensual y atiende 300M peticiones al mes. Hoy, día 10, tuviste una caída total de 25 minutos.',
    ask: ['Peticiones fallidas permitidas al mes', 'Minutos de caída permitidos', '% del budget consumido', 'Qué haces el resto del mes'],
    interviewer: 'Product wants to ship a big feature next week. What do you tell them?',
    steps: [
      '0.1 % de 300M = 300,000 peticiones fallidas permitidas.',
      '0.1 % de 43,200 min ≈ 43.2 min de caída.',
      '25 ÷ 43.2 ≈ 58 % del budget en el día 10.',
      'Burn rate alto: congelar releases riesgosos, postmortem y fixes de confiabilidad según la error budget policy; la feature sale detrás de un feature flag con canary.',
    ],
    answer: '300K fallos · ≈43 min · ≈58 % consumido · freeze de cambios riesgosos y canary con flag',
    source: 'Nuevo',
  },
  {
    id: 'calc-nat-gateway',
    rounds: ['engineering', 'business'],
    title: 'FinOps: NAT Gateway contra VPC Endpoint',
    minutes: 3,
    prompt: 'Un servicio en una subred privada sube 50 TB/mes de reportes a S3 pasando por un NAT Gateway ($0.045/GB procesado).',
    ask: ['Costo mensual y anual del tráfico NAT', 'Cómo lo arreglas'],
    interviewer: 'How would you have caught this before the bill arrived?',
    steps: [
      '50 TB = 50,000 GB.',
      '50,000 × $0.045 = $2,250/mes ($27,000/año).',
      'VPC Gateway Endpoint para S3 en la route table: costo $0 y el tráfico no sale de la red de AWS.',
      'Detección: alarma de costos por servicio y métrica de bytes procesados del NAT.',
    ],
    answer: '$2,250/mes ($27K/año) · VPC Gateway Endpoint para S3',
    source: 'Ejercicio 3 de tu hoja de números',
  },
  {
    id: 'calc-tandem-payouts',
    rounds: ['engineering'],
    title: 'Dispersión de nómina contra el límite del banco',
    minutes: 3,
    prompt: '2.2M pagos deben salir en una ventana de 6 horas. El banco acepta 150 pagos/s y su latencia p99 en día de pago es 8 s. El negocio quiere crecer 3×.',
    ask: ['Pagos/s promedio', 'Capacidad del banco en la ventana', 'Llamadas concurrentes (Ley de Little)', '¿Cabe con 3×?'],
    interviewer: 'Is this a software problem or a business problem?',
    steps: [
      '6 h ≈ 21,600 s → 2.2M ÷ 21,600 ≈ 102 pagos/s.',
      'Capacidad: 150 × 21,600 ≈ 3.24M pagos.',
      'Concurrencia: 150 × 8 s = 1,200 llamadas en vuelo.',
      'Con 3× son 6.6M: no cabe ni en promedio → segundo banco, ventana más larga, negociar TPS.',
    ],
    answer: '≈102/s · 3.24M de capacidad · 1,200 en vuelo · con 3× no cabe: es un problema de negocio',
    source: 'Caso Tandem',
  },
];

export const CODE_DRILLS = [
  {
    id: 'code-authorize-java',
    rounds: ['business'],
    title: 'Autorización de tarjeta',
    lang: 'java',
    context: 'Regla de autorización que se ejecuta en cada compra con tarjeta.',
    code: `public Decision authorize(Transaction tx, Account acct) {
    if (tx.amount() > acct.dailyLimit() - acct.spentToday()) {
        return Decision.DECLINE;
    }
    if (tx.merchant().isBlocked() || tx.merchant() == null) {
        return Decision.DECLINE;
    }
    double fee = tx.amount() * 0.015;
    if (tx.country() != "US" && !acct.travelNotice()) {
        return Decision.REVIEW;
    }
    acct.setSpentToday(acct.spentToday() + tx.amount());
    log.info("Approved card {} amount {}", tx.cardNumber(), tx.amount());
    return Decision.APPROVE;
}`,
    interviewer: 'Walk me through what happens when the merchant is missing, and when the amount equals the remaining limit.',
    bugs: [
      { trap: 'null', line: 5, desc: 'Llama a tx.merchant().isBlocked() antes de revisar null: NullPointerException. El null check va primero.' },
      { trap: 'parsing', line: 9, desc: 'Compara strings con != (referencia, no valor) en Java: usa !"US".equals(tx.country()).' },
      { trap: 'parsing', line: 8, desc: 'Dinero en double: errores de redondeo. Usa BigDecimal (o centavos en long). Además fee se calcula y nunca se usa.' },
      { trap: 'state', line: 12, desc: 'Lee y escribe spentToday sin atomicidad: dos compras simultáneas pueden pasar el límite. Debe ser un UPDATE condicional en la base.' },
      { trap: 'wellmanaged', line: 13, desc: 'Loguea el número de tarjeta completo (PAN): violación de PCI. Enmascarar (últimos 4).' },
      { trap: 'boundary', line: 2, desc: 'Con > se aprueba una compra que llega exactamente al límite: puede ser correcto, pero hay que confirmarlo con negocio en vez de asumir.' },
    ],
    refactor: 'Extraer cada regla en un predicado con nombre de dominio (cadena de reglas), montos en BigDecimal, débito con UPDATE … WHERE spent + amount <= limit y tests parametrizados de bordes.',
  },
  {
    id: 'code-cashback-python',
    rounds: ['business'],
    title: 'Cashback mensual',
    lang: 'python',
    context: 'Calcula el cashback de un cliente al cierre del mes. Máximo $100.',
    code: `def monthly_cashback(transactions, tier):
    rates = {"gold": 0.02, "silver": 0.015}
    total = 0
    for t in transactions:
        if t["status"] == "settled" or t["status"] == "pending" and t["amount"] > 0:
            total += t["amount"]
    cashback = total * rates[tier]
    if cashback > 100:
        cashback == 100
    return round(cashback, 2)`,
    interviewer: 'What does this return for a platinum customer with one refund and one pending purchase?',
    bugs: [
      { trap: 'boolean', line: 5, desc: 'Precedencia: and liga más fuerte que or, así que cuenta compras pending y reembolsos settled (montos negativos) de forma inesperada. Poner paréntesis y aclarar si pending cuenta.' },
      { trap: 'boolean', line: 9, desc: 'cashback == 100 compara en vez de asignar: el tope nunca se aplica.' },
      { trap: 'null', line: 7, desc: 'rates[tier] lanza KeyError con un tier no previsto (platinum, None). Validar o usar un default explícito.' },
      { trap: 'parsing', line: 7, desc: 'Dinero en float y round() con redondeo bancario: usa Decimal con ROUND_HALF_UP.' },
      { trap: 'boundary', line: 4, desc: 'Se llama monthly pero no filtra por mes: suma todo el historial recibido.' },
    ],
    refactor: 'Filtrar por periodo y estado con una función con nombre, tasas en configuración con tier validado, Decimal para montos y tests de bordes (tope, reembolsos, tier desconocido).',
  },
  {
    id: 'code-idempotency-js',
    rounds: ['business'],
    title: 'Endpoint de pago idempotente',
    lang: 'javascript',
    context: 'Endpoint de Express que debería evitar cobros duplicados cuando el cliente reintenta.',
    code: `const processed = {};

app.post('/payments', async (req, res) => {
  const key = req.headers['idempotency-key'];
  if (processed[key]) return res.json(processed[key]);
  const result = await bank.charge(req.body.amount, req.body.card);
  processed[key] = result;
  res.json(result);
});`,
    interviewer: 'Two identical requests arrive 50 ms apart. Walk me through what happens.',
    bugs: [
      { trap: 'state', line: 5, desc: 'Carrera: dos peticiones con la misma llave pasan el if antes del await y cobran dos veces. Hay que reservar la llave (IN_PROGRESS) antes de cobrar.' },
      { trap: 'null', line: 4, desc: 'Sin header, la llave es undefined y todas esas peticiones comparten la entrada "undefined": la segunda recibe el cobro de otro cliente. Exigir la llave (400).' },
      { trap: 'state', line: 1, desc: 'Mapa en memoria: se pierde al reiniciar, no se comparte entre instancias y crece sin límite (sin TTL). Debe vivir en una base con restricción UNIQUE.' },
      { trap: 'wellmanaged', line: 6, desc: 'Sin manejo de errores ni timeout: si el banco falla hay un rechazo sin capturar, y un timeout deja el pago en estado desconocido.' },
      { trap: 'parsing', line: 6, desc: 'amount y card llegan sin validar (string, negativo, vacío) y no se compara la huella del body: la misma llave con otro monto devuelve el resultado anterior.' },
    ],
    refactor: 'Tabla de idempotency keys con UNIQUE + estado IN_PROGRESS/COMPLETED + huella del request + TTL, validación del body, timeout y estado UNKNOWN para reconciliar.',
  },
  {
    id: 'code-expiry-java',
    rounds: ['business'],
    title: 'Fecha de vencimiento de la tarjeta',
    lang: 'java',
    context: 'Recibe la fecha de vencimiento en formato "MM/YY". La tarjeta es válida hasta el último día de ese mes.',
    code: `boolean isExpired(String expiry) {
    int month = Integer.parseInt(expiry.substring(0, 1));
    int year = 2000 + Integer.parseInt(expiry.substring(3));
    LocalDate now = LocalDate.now();
    return year < now.getYear() || month < now.getMonthValue();
}`,
    interviewer: 'Is a card expiring "12/30" expired today? And "1/27"?',
    bugs: [
      { trap: 'boundary', line: 2, desc: 'substring(0, 1) toma un solo dígito: "12/30" se lee como mes 1. Debe ser substring(0, 2).' },
      { trap: 'boolean', line: 5, desc: 'Marca vencida cualquier tarjeta cuyo mes sea menor al actual aunque el año sea futuro. Debe ser year < Y || (year == Y && month < M).' },
      { trap: 'null', line: 2, desc: 'Sin validar formato ni null: "1/27", "" o null lanzan excepción en producción.' },
      { trap: 'parsing', line: 4, desc: 'LocalDate.now() usa la zona horaria del servidor: cerca de medianoche cambia el resultado. Pasar un Clock o la zona del emisor.' },
    ],
    refactor: 'Parsear con YearMonth y un DateTimeFormatter "MM/yy", comparar con YearMonth.now(clock) e inyectar el Clock para poder probar los bordes.',
  },
  {
    id: 'code-retry-python',
    rounds: ['business'],
    title: 'Reintentos con cache de respaldo',
    lang: 'python',
    context: 'Helper que usan varios servicios para llamar a APIs externas.',
    code: `def call_with_retry(fn, retries=3, cache={}):
    for attempt in range(retries):
        try:
            result = fn()
            cache[fn.__name__] = result
            return result
        except Exception:
            time.sleep(1)
    return cache.get(fn.__name__)`,
    interviewer: 'Would you let this wrap the call that creates a payment?',
    bugs: [
      { trap: 'state', line: 1, desc: 'Argumento mutable por defecto: cache se comparte entre todas las llamadas y entre funciones con el mismo nombre.' },
      { trap: 'state', line: 4, desc: 'Reintenta cualquier operación, incluso las que no son idempotentes (crear un pago): puede duplicar efectos.' },
      { trap: 'boolean', line: 7, desc: 'except Exception reintenta también errores no recuperables (validación, 4xx) y los oculta.' },
      { trap: 'wellmanaged', line: 8, desc: 'Espera fija de 1 s sin backoff exponencial ni jitter, y duerme también después del último intento.' },
      { trap: 'wellmanaged', line: 9, desc: 'Devuelve en silencio un valor viejo (o None) cuando todo falla: degradación sin log ni métrica, imposible de detectar.' },
    ],
    refactor: 'Reintentar sólo errores transitorios y operaciones idempotentes, backoff exponencial con jitter y presupuesto, cache explícita fuera de la firma y log + métrica cuando se usa el valor de respaldo.',
  },
  {
    id: 'code-concurrency-java',
    rounds: ['business'],
    title: 'Límite diario concurrente',
    lang: 'java',
    context: 'Servicio que autoriza compras contra un límite diario. Corre en 3 instancias detrás de un balanceador y recibe cientos de peticiones simultáneas.',
    code: `public class DailyLimitService {
    private final Map<String, Long> spentToday = new HashMap<>();
    private final ExecutorService pool = Executors.newFixedThreadPool(200);
    private static final SimpleDateFormat FMT = new SimpleDateFormat("yyyy-MM-dd");

    public boolean tryAuthorize(String cardId, long amountCents, long limitCents) {
        long spent = spentToday.getOrDefault(cardId, 0L);
        if (spent + amountCents > limitCents) {
            return false;
        }
        spentToday.put(cardId, spent + amountCents);
        return true;
    }

    public CompletableFuture<Boolean> authorizeAsync(String cardId, long amountCents, long limitCents) {
        return CompletableFuture.supplyAsync(() -> {
            fraudClient.score(cardId);
            return tryAuthorize(cardId, amountCents, limitCents);
        });
    }

    public String todayKey() {
        return FMT.format(new Date());
    }
}`,
    interviewer: 'Two purchases for the same card arrive at the same millisecond on the same instance. Walk me through what happens.',
    bugs: [
      { trap: 'state', line: 2, desc: 'HashMap no es thread-safe: escrituras concurrentes pueden perder entradas o corromper la estructura. Mínimo ConcurrentHashMap.' },
      { trap: 'state', line: 7, desc: 'Check-then-act (líneas 7–11): dos hilos leen el mismo gasto, ambos pasan el if y ambos escriben: se excede el límite. La lectura y la escritura deben ser un solo paso atómico (compute/merge o un UPDATE condicional).' },
      { trap: 'state', line: 2, desc: 'El contador vive en memoria de cada instancia: con 3 instancias cada una aprueba hasta el límite (3× el límite real). El límite necesita una fuente de verdad compartida (base de datos o Redis).' },
      { trap: 'wellmanaged', line: 16, desc: 'supplyAsync sin executor usa el ForkJoinPool común (núcleos − 1) y aquí hace una llamada bloqueante: lo agota para toda la JVM. Pasar un executor propio o de virtual threads; además el pool de la línea 3 nunca se usa ni se cierra.' },
      { trap: 'wellmanaged', line: 17, desc: 'Llamada HTTP bloqueante sin timeout ni manejo de error: un servicio de fraude lento cuelga la autorización. orTimeout / timeout del cliente + exceptionally con una decisión de respaldo.' },
      { trap: 'parsing', line: 4, desc: 'SimpleDateFormat estático no es thread-safe (fechas corruptas bajo concurrencia) y usa la zona horaria del servidor. DateTimeFormatter (inmutable) con un Clock y la zona del negocio.' },
    ],
    refactor: 'Límite en la base con UPDATE … WHERE spent + :amount <= :limit (atómico y compartido entre instancias), llamadas bloqueantes en un executor de virtual threads con Semaphore hacia el servicio de fraude, timeouts explícitos y fechas con DateTimeFormatter + Clock inyectado.',
  },
];

export const AGENTIC_PHASES = [
  {
    id: 'inspect',
    label: 'Inspección',
    minutes: 3,
    checklist: [
      'Leer el enunciado y CLAUDE.md',
      'Correr los tests base con el comando real (no !test)',
      'Hacer 1–2 preguntas de aclaración al entrevistador',
    ],
    say: 'Before touching anything, let me confirm the baseline is green and clarify one assumption.',
  },
  {
    id: 'plan',
    label: 'Plan',
    minutes: 3,
    checklist: [
      'Shift+Tab hasta Plan Mode',
      'Referenciar los archivos exactos con @',
      'Pedir plan acotado + edge cases + tests, sin código',
      'Criticar el plan en voz alta antes de aprobar',
    ],
    say: "I'm switching to Plan Mode so we can agree on scope, edge cases and tests before any edit.",
  },
  {
    id: 'execute',
    label: 'Ejecución acotada',
    minutes: 9,
    checklist: [
      'Cambios pequeños, uno a la vez',
      'En un bug: primero un test que falle por la razón correcta',
      'Esc si Claude se desvía; Esc Esc para revertir un mal enfoque',
      'Revisar cada diff antes de aceptarlo',
    ],
    say: "I'm stopping it here: this abstraction isn't needed. Let's keep the change to the minimal fix.",
  },
  {
    id: 'verify',
    label: 'Verificación y diff',
    minutes: 5,
    checklist: [
      'Correr la suite completa',
      'Revisar el diff línea por línea (!git diff)',
      'Buscar nulls, bordes, concurrencia, contratos y PII en logs',
    ],
    say: "Now I'm reviewing the diff as a human reviewer: null safety, boundaries, concurrency and no PII in logs.",
  },
  {
    id: 'discuss',
    label: 'Discusión',
    minutes: 5,
    checklist: [
      'Explicar por qué se hizo cada cambio',
      'Edge cases cubiertos y los que faltan',
      'Mejoras con más tiempo: observabilidad, performance, seguridad, tests de carga',
    ],
    say: 'With more time I would add metrics on this path, a load test and a contract test for consumers.',
  },
];

export const AGENTIC_CRITERIA = [
  'Criterio técnico: no acepté nada a ciegas',
  'Planeé antes de promptear y mis prompts fueron acotados',
  'Verifiqué con tests y entendí cada línea del diff',
  'Usé los atajos con soltura',
  'En la discusión propuse mejoras y edge cases concretos',
];

export const AGENTIC_TASKS = {
  build: [
    'Add a per-merchant daily spending limit to the authorization flow, with tests for the boundary.',
    'Add idempotency keys to the payment creation endpoint so client retries never charge twice.',
    'Expose an endpoint that returns a card’s last transactions with cursor pagination.',
  ],
  diagnose: [
    'Two concurrent authorizations sometimes exceed the daily limit. Find the cause and fix it.',
    'Transactions made near midnight are counted on the wrong day for some customers.',
    'The monthly statement endpoint is slow for accounts with many transactions.',
  ],
};

export const STAR_AXES = [
  { id: 'result', label: 'Result Focus', question: 'Tell me about a time you had to balance attention to detail with the big picture.' },
  { id: 'judgement', label: 'Judgement', question: 'Tell me about a decision you made with incomplete information.' },
  { id: 'influence', label: 'Influence', question: 'Tell me about a time you drove a change that was unpopular at first.' },
  { id: 'people', label: 'Desarrollar a otros', question: 'Tell me about someone you helped grow. How do you know it worked?' },
];

export const BRANDON_POINTS = [
  { id: '1', label: 'Números en los resultados' },
  { id: '2', label: 'Proyectos terminados' },
  { id: '3', label: 'Diagnóstico de equipos con IA' },
];

/** Drills that belong to a round, as { kind, drill } pairs. */
export function drillsForRound(roundId) {
  return [
    ...CALC_DRILLS.filter((d) => d.rounds.includes(roundId)).map((drill) => ({ kind: 'calc', drill })),
    ...CODE_DRILLS.filter((d) => d.rounds.includes(roundId)).map((drill) => ({ kind: 'code', drill })),
  ];
}

const WORD_RE = /[\p{L}\p{N}%$'’-]+/gu;

export function wordCount(text) {
  return (String(text || '').match(WORD_RE) || []).length;
}

/** Automatic STAR checks used by both the editor and the rehearsal. */
export function starChecks(story) {
  const words = {
    situation: wordCount(story.situation),
    task: wordCount(story.task),
    action: wordCount(story.action),
    result: wordCount(story.result),
  };
  const total = words.situation + words.task + words.action + words.result;
  const actionPct = total > 0 ? Math.round((words.action / total) * 100) : 0;
  const resultNumbers = (String(story.result || '').match(/\d[\d.,]*\s*(%|x|×|k|m|ms|s|h|min)?/gi) || []).length;
  const iCount = (String(story.action || '').match(/\bI\b/g) || []).length;
  return {
    words,
    total,
    actionPct,
    resultNumbers,
    iCount,
    checks: [
      { id: 'action', ok: actionPct >= 60, label: `Action ≥ 60 % (llevas ${actionPct} %)` },
      { id: 'numbers', ok: resultNumbers >= 2, label: `2 números en el Result (llevas ${resultNumbers})` },
      { id: 'i', ok: iCount >= 3, label: `Hablas en primera persona: «I» ${iCount} veces en Action (mínimo 3)` },
      { id: 'length', ok: total >= 150 && total <= 450, label: `Largo de 2–3 min hablando (150–450 palabras; llevas ${total})` },
    ],
  };
}
