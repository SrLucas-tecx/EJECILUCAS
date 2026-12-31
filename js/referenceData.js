/* ==========================================================================
   REFERENCE DATA — referencias de volumen y decisiones numéricas (SOLO DATOS)
   Series semanales por músculo: MV (mantenimiento), MEV (mínimo efectivo),
   MAV (rango adaptativo) y MRV (máximo recuperable), por tamaño y nivel.

   Son ORIENTACIÓN para el entrenador, no prescripción médica.
   Cada valor lleva su origen:
     'guia'      → viene de las guías del entrenador (ver docs/DECISIONES.md)
     'propuesta' → lo propone el plan y está pendiente de que el entrenador lo confirme
   Un valor que todavía no tiene fuente se deja en null (no se inventa).
   Hoy nada de la app lee este archivo; lo usará el generador v2 (sprint M4).
   ========================================================================== */

const ReferenceData = (() => {

  const LEVELS = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };

  /* ---------------- Hitos generales por tamaño del músculo ---------------- */

  const LANDMARKS = {
    grande:  { mev: { v: 10, src: 'guia' }, mav: { v: [12, 20], src: 'guia' }, mrv: { v: 25, src: 'propuesta' } },
    pequeno: { mev: { v: 8,  src: 'propuesta' }, mav: { v: [8, 15], src: 'guia' }, mrv: { v: 22, src: 'propuesta' } }
  };
  // Nota: la guía da un MEV de ~10 y un MRV de ~22-25 por músculo; aquí el MRV 25 va a los grandes
  // y el 22 a los pequeños (reparto propuesto). El MEV de 8 en pequeños sale del límite inferior de su rango.

  /* ---------------- Series directas por semana según el nivel ---------------- */

  const LEVEL_TARGETS = {
    principiante: { grande: [10, 12], pequeno: [8, 10] },
    intermedio:   { grande: [12, 18], pequeno: [10, 14] },
    avanzado:     { grande: [16, 20], pequeno: [12, 16] }
  };  // origen: guía de hipertrofia (plan, sección 4.1)

  /* ---------------- Mantenimiento (MV) ----------------
     Solo se cargan los que la guía menciona. El resto queda pendiente (null). */

  const MV = { pecho: 8, cuadriceps: 6, isquiotibiales: 4 };

  /* ---------------- Rango según el rol del músculo ---------------- */

  const ROLE_RANGES = {
    'biceps':         { base: [8, 12],  prioridad: [12, 16], src: 'guia' },
    'hombro-lateral': { base: [12, 20], prioridad: [14, 18], src: 'guia' }
  };

  /* ---------------- Decisiones numéricas generales ---------------- */

  const RULES = {
    strengthThresholdPct: 80,          // fuerza máxima: desde 80 % del 1RM
    heavyRangePct: [85, 100],          // rango "pesado" dentro de la fuerza
    powerLoadPct: [30, 70],            // potencia: cargas moderadas con velocidad máxima
    restSeconds: {
      fuerza: [180, 300],              // 3-5 min
      compuestoHipertrofia: [120, 180],// 2-3 min
      aislamiento: [60, 90]            // 60-90 s
    },
    partialsAfterFailureMax: 8,        // tope de parciales en estiramiento tras el fallo técnico
    partialsMin: 3,
    maxDropsPerExercise: 2,            // tope de bajadas (drop sets) por ejercicio
    intraRestDefault: 20,              // micro-descanso entre subseries (cluster y rest-pause), en segundos
    intraRestRange: [5, 60],
    sessionSetsNotice: 8,              // por encima de esto en una sesión: al límite
    sessionSetsLimit: 10               // por encima de esto: volumen basura
  };

  /* ---------------- Perfil de cada objetivo del cliente (plan, sección 3.2) ----------------
     Son los valores PREDETERMINADOS del generador; el entrenador puede cambiarlos.
     Las claves son exactamente los objetivos de Clients.GOALS. */

  const GOAL_PROFILES = {
    'Pérdida de grasa': {
      reps: '8-12 en compuestos; 10-15 en aislamiento',
      rir: '2-3',
      volume: 'Medio (cerca del mínimo efectivo y la parte baja del rango)',
      rest: '60-120 s en aislamiento; superseries para ahorrar tiempo',
      methods: 'Tradicional, superseries antagonistas, cluster',
      avoid: 'Fallo frecuente y drops en exceso (generan fatiga)',
      note: 'Mantén cargas altas en los básicos para conservar la fuerza. La alimentación se registra en su propia sección.'
    },
    'Ganancia muscular': {
      reps: '6-12 en compuestos; 10-15 en aislamiento',
      rir: '1-3',
      volume: 'Alto (rango adaptativo del músculo)',
      rest: '2-3 min en compuestos',
      methods: 'Tradicional, ondulante diaria, parciales, superseries',
      avoid: 'Entrenamiento de alta intensidad (HIT) como método principal',
      note: 'Progresión doble constante: primero más repeticiones, luego más peso.'
    },
    'Rendimiento deportivo': {
      reps: 'Fuerza: 3-6 a ≥ 80 % del 1RM; potencia: 30-70 % con velocidad máxima',
      rir: '2-3 (sin fallo en potencia)',
      volume: 'Moderado',
      rest: 'Largo en fuerza; amplio en potencia',
      methods: 'Ondulante diaria, contraste, velocidad, cluster',
      avoid: 'Fallo en pliometría',
      note: 'Los sprints y la técnica propia del deporte no se reemplazan con gimnasio.'
    },
    'Salud general': {
      reps: '8-15',
      rir: '2-3',
      volume: 'Bajo a medio',
      rest: '90 s',
      methods: 'Tradicional, cuerpo completo',
      avoid: 'HIT y drops',
      note: 'La técnica va antes que la carga.'
    },
    'Rehabilitación': {
      reps: 'Rangos cómodos y moderados',
      rir: '3 o más',
      volume: 'Bajo',
      rest: 'Según tolerancia',
      methods: 'Tradicional controlado',
      avoid: 'Parciales en estiramiento, restricción de flujo por defecto y cargas máximas',
      note: 'Requiere supervisión profesional. La app no diagnostica ni sustituye al médico ni al fisioterapeuta.'
    }
  };

  // Reglas de series por objetivo (las usa el generador). rir = [primeras series, últimas series].
  // Las repeticiones salen del plan (sección 3.2); la distribución de la reserva es propuesta.
  const GOAL_RULES = {
    default: {   // sin objetivo definido: se usa lo mismo que ganancia muscular
      compuesto:   { reps: '6-10', rir: [2, 1] },
      aislamiento: { reps: '10-15', repsWide: '12-20', rir: [1, 0] }
    },
    'Ganancia muscular': {
      compuesto:   { reps: '6-10', rir: [2, 1] },
      aislamiento: { reps: '10-15', repsWide: '12-20', rir: [1, 0] }
    },
    'Pérdida de grasa': {
      compuesto:   { reps: '8-12', rir: [3, 2] },
      aislamiento: { reps: '10-15', repsWide: '12-20', rir: [2, 1] }
    },
    'Rendimiento deportivo': {
      compuesto:   { reps: '3-6', rir: [3, 2] },
      aislamiento: { reps: '8-12', rir: [2, 1] }
    },
    'Salud general': {
      compuesto:   { reps: '8-12', rir: [3, 2] },
      aislamiento: { reps: '10-15', repsWide: '12-20', rir: [3, 2] }
    },
    'Rehabilitación': {
      compuesto:   { reps: '10-15', rir: [3, 3] },
      aislamiento: { reps: '10-15', rir: [3, 3] }
    }
  };

  /* ---------------- Presupuesto de volumen, tiempo y orden (generador v2) ---------------- */

  // Dónde cae el volumen objetivo dentro del rango del nivel, según el objetivo (0 = límite inferior, 1 = superior). Propuesta.
  const VOLUME_GOAL_FACTOR = { 'Pérdida de grasa': 0.3, 'Ganancia muscular': 0.7, 'Rendimiento deportivo': 0.4, 'Salud general': 0, 'Rehabilitación': 0, default: 0.5 };

  // Tiempo: calentamiento + por serie (ejecución + descanso). La tolerancia es el margen sobre el límite del cliente.
  const TIME = { execSec: 45, warmupMin: 8, tolerance: 1.1 };

  // Al recortar por tiempo se quitan primero las series de aislamiento de los músculos de más arriba en esta lista
  const TRIM_ORDER = ['oblicuos', 'abdomen', 'antebrazo', 'trapecio', 'espalda-baja', 'pantorrillas', 'hombro-posterior', 'biceps', 'triceps', 'hombro-lateral', 'gluteos', 'isquiotibiales', 'cuadriceps', 'pecho', 'espalda', 'hombro-frontal'];
  const TRIM_DISPOSABLE = ['abdomen', 'oblicuos', 'antebrazo', 'trapecio', 'pantorrillas'];   // se pueden quitar por completo

  // Pares de músculos antagonistas para las superseries
  const ANTAGONISTS = [['pecho', 'espalda'], ['cuadriceps', 'isquiotibiales'], ['biceps', 'triceps']];

  // Después de un top set completado, la carga sugerida para los back-offs baja este porcentaje (propuesta)
  const BACKOFF_DROP_PCT = 10;

  const GOAL_ROWS = [
    ['reps', 'Repeticiones'], ['rir', 'Esfuerzo (reserva)'], ['volume', 'Volumen'],
    ['rest', 'Descanso'], ['methods', 'Métodos preferidos'], ['avoid', 'Limitar o evitar']
  ];

  // Nivel de experiencia sugerido a partir del historial (aproximado: lo decide el entrenador)
  const LEVEL_HINT = { beginnerMonths: 3, beginnerSessions: 24, intermediateMonths: 24, intermediateSessions: 200 };

  /* ---------------- Consulta ---------------- */

  const pick = x => (x && 'v' in x ? x.v : x);

  // Referencias de un músculo (de fábrica o propio) para un nivel opcional.
  function get(muscleId, level) {
    const size = MuscleMap.sizeOf(muscleId);
    const lm = LANDMARKS[size] || LANDMARKS.pequeno;
    const lvl = LEVEL_TARGETS[level] ? LEVEL_TARGETS[level][size] : null;
    const role = ROLE_RANGES[muscleId] || null;
    const mv = Object.prototype.hasOwnProperty.call(MV, muscleId) ? MV[muscleId] : null;
    return {
      id: muscleId, size, level: LEVELS[level] ? level : null,
      mv,                                   // null = sin dato en las guías
      mev: pick(lm.mev),
      mav: lvl || pick(lm.mav),             // si hay nivel, su rango; si no, el general del tamaño
      mrv: pick(lm.mrv),
      roles: role ? { base: role.base, prioridad: role.prioridad } : null,
      pending: [mv === null ? 'mv' : null, lm.mrv.src === 'propuesta' ? 'mrv' : null, lm.mev.src === 'propuesta' ? 'mev' : null].filter(Boolean)
    };
  }

  // Rango semanal del nivel para un músculo y el valor objetivo dentro de él, según el objetivo del cliente
  function volumeTarget(muscleId, level, goal) {
    const size = MuscleMap.sizeOf(muscleId);
    const [lo, hi] = (LEVEL_TARGETS[level] || LEVEL_TARGETS.intermedio)[size] || LEVEL_TARGETS.intermedio.pequeno;
    const f = goal in VOLUME_GOAL_FACTOR ? VOLUME_GOAL_FACTOR[goal] : VOLUME_GOAL_FACTOR.default;
    return { lo, hi, target: Math.round(lo + f * (hi - lo)) };
  }

  // Todos los músculos visibles con sus referencias (para tablas y pruebas)
  function table(level) {
    return MuscleMap.groups().flatMap(g => g.muscles).map(id => get(id, level));
  }

  // Valores que aún esperan confirmación del entrenador (para revisarlos en docs/DECISIONES.md)
  function pendingList() {
    const out = [];
    Object.entries(LANDMARKS).forEach(([size, lm]) => ['mev', 'mrv'].forEach(k => { if (lm[k].src === 'propuesta') out.push(`${k.toUpperCase()} de músculos ${size === 'grande' ? 'grandes' : 'pequeños'}: ${lm[k].v}`); }));
    out.push('MV de los músculos que la guía no menciona');
    return out;
  }

  return { LEVELS, LANDMARKS, LEVEL_TARGETS, MV, ROLE_RANGES, RULES, GOAL_PROFILES, GOAL_RULES, BACKOFF_DROP_PCT, VOLUME_GOAL_FACTOR, TIME, TRIM_ORDER, TRIM_DISPOSABLE, ANTAGONISTS, volumeTarget, GOAL_ROWS, LEVEL_HINT, get, table, pendingList };
})();
