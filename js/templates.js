/* ==========================================================================
   TEMPLATES — plantillas de rutina según los días disponibles
   Una plantilla es una "receta": por cada día lista huecos (músculo + tipo de
   ejercicio + series). build() completa cada hueco con ejercicios de tu
   biblioteca según el equipo disponible y la prioridad elegida, y el resultado
   se abre en el constructor de rutinas para editarlo antes de guardar.
   ========================================================================== */

const Templates = (() => {

  /* ---------------- Reglas de hipertrofia ---------------- */

  const DEFAULT_TEMPO = '3-1-1';   // bajada 3 s, pausa 1 s, subida 1 s
  // Las repeticiones y la reserva ya no son fijas: salen del método y del objetivo del cliente (methods.js)

  /* ---------------- Plantillas ---------------- */

  const C = (muscle, sets) => ({ muscle, mech: 'compuesto', sets });
  const A = (muscle, sets) => ({ muscle, mech: 'aislamiento', sets });

  const TEMPLATES = [
    {
      id: 'fb2', name: 'Full Body A/B', short: 'Cuerpo completo',
      description: 'Dos sesiones de cuerpo completo. Es la opción de tiempo mínimo: cada músculo se trabaja 2 veces por semana, con volumen cercano al mínimo efectivo.',
      days: [
        { name: 'Cuerpo completo A', slots: [C('cuadriceps', 4), C('pecho', 3), C('espalda', 3), A('isquiotibiales', 3), A('hombro-lateral', 3), A('biceps', 2), A('triceps', 2), A('abdomen', 3)] },
        { name: 'Cuerpo completo B', slots: [C('isquiotibiales', 4), C('gluteos', 3), C('pecho', 3), C('espalda', 3), A('cuadriceps', 3), A('hombro-lateral', 3), A('biceps', 2), A('triceps', 2), A('pantorrillas', 3)] }
      ]
    },
    {
      id: 'fb3', name: 'Full Body A/B/C', short: 'Cuerpo completo',
      description: 'Tres sesiones de cuerpo completo con días no consecutivos. Cada músculo se trabaja 3 veces por semana: muy buena frecuencia con pocas sesiones.',
      days: [
        { name: 'Cuerpo completo A', slots: [C('cuadriceps', 4), C('pecho', 4), C('espalda', 4), A('hombro-lateral', 3), A('biceps', 3), A('triceps', 3)] },
        { name: 'Cuerpo completo B', slots: [C('isquiotibiales', 4), C('gluteos', 3), C('hombro-frontal', 3), C('espalda', 4), A('pecho', 3), A('abdomen', 3), A('pantorrillas', 3)] },
        { name: 'Cuerpo completo C', slots: [C('cuadriceps', 4), C('pecho', 4), C('espalda', 4), A('isquiotibiales', 3), A('hombro-lateral', 3), A('biceps', 3), A('triceps', 3), A('pantorrillas', 3)] }
      ]
    },
    {
      id: 'fuerza5x5', name: 'Fuerza base 5 × 5 (Full Body)', short: 'Fuerza', method: '5x5',
      description: 'Tres sesiones de cuerpo completo con compuestos en 5 series de 5 repeticiones: una base de fuerza sencilla. Trae el método 5 × 5 ya elegido.',
      days: [
        { name: 'Fuerza A', slots: [C('cuadriceps', 5), C('pecho', 5), C('espalda', 5), A('abdomen', 3)] },
        { name: 'Fuerza B', slots: [C('cuadriceps', 5), C('hombro-frontal', 5), C('isquiotibiales', 5), A('abdomen', 3)] },
        { name: 'Fuerza C', slots: [C('cuadriceps', 5), C('pecho', 5), C('espalda', 5), A('pantorrillas', 3)] }
      ]
    },
    {
      id: 'ppl3', name: 'Empuje / Jalón / Pierna (1 vuelta)', short: 'Push/Pull/Legs',
      description: 'Push/Pull/Legs una sola vez por semana. Cada músculo se trabaja 1 vez, así que cada sesión concentra más series. Si puedes entrenar 6 días, usa la versión de 2 vueltas.',
      days: [
        { name: 'Empuje', slots: [C('pecho', 4), C('hombro-frontal', 3), A('pecho', 3), A('hombro-lateral', 4), A('triceps', 3), A('triceps', 3)] },
        { name: 'Jalón', slots: [C('espalda', 4), C('espalda', 4), A('hombro-posterior', 3), A('biceps', 3), A('biceps', 3)] },
        { name: 'Pierna', slots: [C('cuadriceps', 4), C('isquiotibiales', 4), C('gluteos', 3), A('cuadriceps', 3), A('isquiotibiales', 3), A('pantorrillas', 4), A('abdomen', 3)] }
      ]
    },
    {
      id: 'ul4', name: 'Torso / Pierna', short: 'Torso/Pierna',
      description: 'Dos días de torso y dos de pierna, alternados. Cada músculo se trabaja 2 veces por semana con descanso entre sesiones: el equilibrio clásico entre frecuencia y recuperación.',
      days: [
        { name: 'Torso A', slots: [C('pecho', 4), C('espalda', 4), C('hombro-frontal', 4), A('hombro-lateral', 4), A('hombro-posterior', 3), A('biceps', 4), A('triceps', 4)] },
        { name: 'Pierna A', slots: [C('cuadriceps', 4), C('isquiotibiales', 4), C('gluteos', 3), A('pantorrillas', 4), A('abdomen', 4)] },
        { name: 'Torso B', slots: [C('espalda', 4), C('pecho', 4), A('pecho', 4), A('espalda', 4), A('hombro-lateral', 4), A('hombro-posterior', 3), A('biceps', 4), A('triceps', 4)] },
        { name: 'Pierna B', slots: [C('cuadriceps', 4), C('gluteos', 3), A('isquiotibiales', 5), A('cuadriceps', 4), A('pantorrillas', 4), A('abdomen', 4)] }
      ]
    },
    {
      id: 'ulppl5', name: 'Torso / Pierna + Empuje / Jalón / Pierna', short: 'Híbrido',
      description: 'Combina Torso/Pierna con Push/Pull/Legs: pecho y espalda 2 veces por semana, con una sesión extra de pierna. Buena opción con 5 días.',
      days: [
        { name: 'Torso', slots: [C('pecho', 4), C('espalda', 4), C('hombro-frontal', 4), A('hombro-lateral', 4), A('biceps', 4), A('triceps', 4)] },
        { name: 'Pierna', slots: [C('cuadriceps', 4), C('isquiotibiales', 5), C('gluteos', 3), A('pantorrillas', 4), A('abdomen', 4)] },
        { name: 'Empuje', slots: [C('pecho', 4), A('pecho', 4), A('hombro-lateral', 4), A('hombro-posterior', 3), A('triceps', 4)] },
        { name: 'Jalón', slots: [C('espalda', 4), A('espalda', 4), A('hombro-posterior', 3), A('biceps', 4)] },
        { name: 'Pierna ligera', slots: [C('cuadriceps', 4), A('isquiotibiales', 6), A('gluteos', 3), A('cuadriceps', 4), A('pantorrillas', 4), A('abdomen', 4)] }
      ]
    },
    {
      id: 'ppl6', name: 'Empuje / Jalón / Pierna (2 vueltas)', short: 'Push/Pull/Legs',
      description: 'Push/Pull/Legs dos veces por semana. Cada músculo se trabaja 2 veces: el mayor volumen y frecuencia, para quien puede entrenar 6 días y recuperarse bien.',
      days: [
        { name: 'Empuje A', slots: [C('pecho', 4), C('hombro-frontal', 3), A('pecho', 3), A('hombro-lateral', 4), A('triceps', 4)] },
        { name: 'Jalón A', slots: [C('espalda', 4), C('espalda', 3), A('hombro-posterior', 3), A('biceps', 3), A('abdomen', 3)] },
        { name: 'Pierna A', slots: [C('cuadriceps', 4), C('isquiotibiales', 3), C('gluteos', 3), A('cuadriceps', 4), A('pantorrillas', 4), A('abdomen', 3)] },
        { name: 'Empuje B', slots: [C('pecho', 4), C('hombro-frontal', 3), A('pecho', 3), A('hombro-lateral', 4), A('triceps', 4)] },
        { name: 'Jalón B', slots: [C('espalda', 4), A('espalda', 3), A('hombro-posterior', 3), A('biceps', 3), A('biceps', 3), A('abdomen', 3)] },
        { name: 'Pierna B', slots: [C('isquiotibiales', 4), C('cuadriceps', 4), C('gluteos', 3), A('isquiotibiales', 3), A('pantorrillas', 4)] }
      ]
    }
  ];

  const DAY_OPTIONS = [2, 3, 4, 5, 6];
  const forDays = n => TEMPLATES.filter(t => t.days.length === n);

  /* ---------------- Énfasis (especialización) ----------------
     Sube el volumen de una zona sobre la plantilla base: primero suma series a los ejercicios que ya
     tiene, y si hace falta agrega un ejercicio de aislamiento. Reparte entre los días en que ya se
     trabaja (mínimo 2 días si hay opción) y nunca pasa de SESSION_CAP series del mismo músculo por sesión. */

  const SESSION_CAP = 8;
  const TARGET_LARGE = 18;   // series efectivas por semana buscadas en un músculo grande con énfasis
  const TARGET_SMALL = 13;
  const TARGET_OVERRIDE = { gluteos: 12, oblicuos: 8 };   // el glúteo recibe mucho trabajo indirecto de las sentadillas y los pesos muertos   // series directas por semana buscadas en un músculo pequeño con énfasis

  const EMPHASIS = {
    pecho:   { label: 'Pecho',    muscles: ['pecho'],                                   hint: 'Más series de pecho, repartidas entre sus días.' },
    espalda: { label: 'Espalda',  muscles: ['espalda'],                                 hint: 'Más series de espalda (dorsales y remos).' },
    hombros: { label: 'Hombros',  muscles: ['hombro-lateral', 'hombro-posterior'],      hint: 'Más deltoides lateral y posterior; el frontal ya trabaja con los presses.' },
    brazos:  { label: 'Brazos',   muscles: ['biceps', 'triceps'],                       hint: 'Más bíceps y tríceps.' },
    gluteos: { label: 'Glúteos',  muscles: ['gluteos'],                                 hint: 'Más series de glúteo.' },
    pierna:  { label: 'Pierna',   muscles: ['cuadriceps', 'isquiotibiales', 'pantorrillas'], hint: 'Más cuádriceps, isquiotibiales y pantorrillas.' },
    core:    { label: 'Core',     muscles: ['abdomen', 'oblicuos'],                     hint: 'Más abdomen y oblicuos.' }
  };

  function applyEmphasis(tpl, key) {
    const em = EMPHASIS[key];
    if (!em) return tpl;
    const days = tpl.days.map(d => ({ ...d, slots: d.slots.map(s => ({ ...s })) }));
    const dayTotal = d => d.slots.reduce((n, s) => n + s.sets, 0);

    em.muscles.forEach(m => {
      const inDay = d => d.slots.filter(s => s.muscle === m).reduce((n, s) => n + s.sets, 0);
      const week = () => days.reduce((n, d) => n + inDay(d), 0);
      let need = (TARGET_OVERRIDE[m] || (MuscleMap.isLarge(m) ? TARGET_LARGE : TARGET_SMALL)) - week();
      if (need <= 0) return;

      const pool = days.filter(d => inDay(d) > 0);
      while (pool.length < 2 && pool.length < days.length) {   // mínimo 2 días de frecuencia, si la plantilla los tiene
        const other = days.filter(d => !pool.includes(d)).sort((a, b) => dayTotal(a) - dayTotal(b))[0];
        pool.push(other);
      }
      for (let guard = 0; need > 0 && guard < 100; guard++) {
        let placed = false;
        pool.sort((a, b) => inDay(a) - inDay(b));
        for (const d of pool) {
          if (need <= 0) break;
          if (inDay(d) >= SESSION_CAP) continue;
          const slot = d.slots.filter(s => s.muscle === m && s.sets < 5).sort((a, b) => a.sets - b.sets)[0];
          if (slot) { slot.sets++; need--; placed = true; continue; }
          const sets = Math.min(3, need, SESSION_CAP - inDay(d));
          d.slots.push({ muscle: m, mech: 'aislamiento', sets });
          need -= sets; placed = true;
        }
        if (!placed) break;
      }
    });

    return { ...tpl, id: `${tpl.id}+${key}`, name: `${tpl.name} · énfasis en ${em.label.toLowerCase()}`,
             description: `${tpl.description} Énfasis en ${em.label.toLowerCase()}: series extra repartidas entre sus días, sin pasar de ${SESSION_CAP} por sesión.`, days };
  }

  /* ---------------- Equipo y prioridad de ejercicios ---------------- */

  const EQUIPMENT_PROFILES = {
    gym:        { label: 'Gimnasio', hint: 'Gimnasio completo: barras, máquinas, poleas y mancuernas.', allowed: null },
    mancuernas: { label: 'Mancuernas', hint: 'Mancuernas y banco, además de peso corporal y bandas.', allowed: ['Peso corporal', 'Mancuernas', 'Disco o mancuerna', 'Kettlebell', 'Bandas'] },
    casa:       { label: 'En casa', hint: 'Solo peso corporal y bandas elásticas.', allowed: ['Peso corporal', 'Bandas'] }
  };

  const PRIORITIES = {
    principiante: {
      label: 'Principiante primero',
      hint: 'Empieza por los ejercicios más fáciles de aprender y de ejecutar bien (máquinas, mancuernas, peso corporal).'
    },
    tension: {
      label: 'Poleas y máquinas primero',
      hint: 'Prioriza la tensión constante en todo el recorrido; después van mancuernas y barra.'
    },
    compuestos: {
      label: 'Compuestos libres primero (fuerza)',
      hint: 'Prioriza barra y mancuernas para mover cargas altas; después máquinas y poleas.'
    },
    seguridad: {
      label: 'Seguridad articular',
      hint: 'Prioriza máquinas y poleas, con recorridos guiados y estables; deja la barra y lo avanzado para el final.'
    },
    variedad: {
      label: 'Variedad máxima',
      hint: 'Elige entre las opciones equivalentes sin un orden fijo, para que cada rutina se vea distinta. El botón 🎲 de la vista previa cambia el resultado.'
    },
    dominados: {
      label: 'Los que el cliente ya domina',
      hint: 'Prioriza los ejercicios que ya ha registrado más veces. Sin historial, funciona como "Principiante primero".'
    }
  };

  const DIFF = { principiante: 0, intermedio: 1, avanzado: 2 };
  const EQ_ORDER = ['Máquina', 'Mancuernas', 'Polea', 'Barra', 'Kettlebell', 'Disco o mancuerna', 'Peso corporal', 'Bandas'];
  const FREE_ORDER = { 'Barra': 0, 'Mancuernas': 1, 'Kettlebell': 1, 'Disco o mancuerna': 2, 'Peso corporal': 3, 'Máquina': 4, 'Polea': 4, 'Bandas': 5 };
  const SAFE_ORDER = { 'Máquina': 0, 'Polea': 1, 'Mancuernas': 2, 'Peso corporal': 3, 'Bandas': 3, 'Kettlebell': 4, 'Disco o mancuerna': 4, 'Barra': 5 };

  // Número estable entre 0 y 1 a partir de un texto: así la misma entrada con la misma semilla da siempre lo mismo
  function hash01(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  // Menor puntaje = se elige antes
  function rankOf(ex, ctx) {
    const diff = DIFF[ex.difficulty] ?? 1;
    const eq = EQ_ORDER.indexOf(ex.equipment);
    const eqIdx = eq < 0 ? EQ_ORDER.length : eq;
    const p = ctx.priority === 'dominados' && !ctx.history.size ? 'principiante' : ctx.priority;
    if (p === 'tension') return [['Polea', 'Máquina'].includes(ex.equipment) ? 0 : 1, diff, eqIdx];
    if (p === 'compuestos') return [FREE_ORDER[ex.equipment] ?? 6, diff, eqIdx];
    if (p === 'seguridad') return [diff >= 2 ? 1 : 0, SAFE_ORDER[ex.equipment] ?? 6, diff];
    if (p === 'variedad') return [0];
    if (p === 'dominados') return [-(ctx.history.get(ex.id) || 0), diff, eqIdx];
    return [diff, eqIdx, 0];
  }

  function compare(a, b, ctx, slotKey) {
    let ra = rankOf(a, ctx), rb = rankOf(b, ctx);
    if (ctx.seed > 0) { ra = ra.slice(0, 1); rb = rb.slice(0, 1); }   // con una variante, solo cuenta el criterio principal y el resto se baraja
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
    if (ctx.seed > 0 || ctx.priority === 'variedad') {
      return hash01(`${ctx.seed}|${slotKey}|${a.id}`) - hash01(`${ctx.seed}|${slotKey}|${b.id}`);
    }
    return a.name.localeCompare(b.name, 'es');
  }

  /* ---------------- Contexto y generador ---------------- */

  const cloneTpl = tpl => ({ ...tpl, days: tpl.days.map(d => ({ ...d, slots: d.slots.map(s => ({ ...s })) })) });

  function makeCtx(opts) {
    const o = opts || {};
    const excluded = new Set(o.excluded || []);   // ejercicios que el entrenador marcó para evitar con este cliente
    const history = new Map();
    if (o.priority === 'dominados' && o.clientId) {
      Storage.all('workoutLogs').filter(l => l.clientId === o.clientId)
        .forEach(l => l.entries.forEach(e => history.set(e.exerciseId, (history.get(e.exerciseId) || 0) + 1)));
    }
    const equipment = EQUIPMENT_PROFILES[o.equipment] ? o.equipment : 'gym';
    return {
      equipment, allowed: EQUIPMENT_PROFILES[equipment].allowed,
      priority: PRIORITIES[o.priority] ? o.priority : 'principiante',
      method: o.method || 'tradicional', goal: o.goal || '', level: DIFF[o.level] !== undefined ? o.level : '',
      minutes: Number(o.minutes) || 0, supersets: !!o.supersets, seed: Number(o.seed) || 0,
      fixed: o.fixed || [], clientId: o.clientId || null,
      excluded, history, pool: Exercises.all().filter(ex => !excluded.has(ex.id))
    };
  }

  function whyText(slot, ex, ctx, relaxed, rotated) {
    const comp = Exercises.mechanicOf(ex) === 'compuesto';
    const bits = [`${comp ? 'Compuesto' : 'Aislamiento'} para ${MuscleMap.muscleLabel(slot.muscle).toLowerCase()}.`];
    const p = ctx.priority === 'dominados' && !ctx.history.size ? 'principiante' : ctx.priority;
    if (p === 'principiante') bits.push(`Dificultad ${(Exercises.DIFFICULTY[ex.difficulty] || ex.difficulty || '').toLowerCase()}: prioridad "principiante primero".`);
    if (p === 'tension') bits.push(['Polea', 'Máquina'].includes(ex.equipment) ? `${ex.equipment}: tensión constante en todo el recorrido.` : 'No hay polea ni máquina para este hueco: se usó la mejor opción disponible.');
    if (p === 'compuestos') bits.push(`${ex.equipment}: ${['Barra', 'Mancuernas', 'Kettlebell', 'Disco o mancuerna'].includes(ex.equipment) ? 'peso libre para mover cargas altas' : 'no hay peso libre para este hueco, se usó la mejor opción'}.`);
    if (p === 'seguridad') bits.push(`${ex.equipment}: ${['Máquina', 'Polea'].includes(ex.equipment) ? 'recorrido guiado y estable para cuidar las articulaciones' : 'la opción más estable que hay para este hueco'}.`);
    if (p === 'variedad') bits.push('Elegido entre opciones equivalentes para dar variedad.');
    if (p === 'dominados') bits.push(ctx.history.get(ex.id) ? `Lo ha registrado ${ctx.history.get(ex.id)} ${ctx.history.get(ex.id) === 1 ? 'vez' : 'veces'} con este cliente.` : 'Aún no lo ha registrado con este cliente.');
    if (rotated) bits.push('Se rotó para no repetir el ejercicio de otro día.');
    if (relaxed) bits.push(`No hay ejercicios de ${slot.mech} de este músculo con el equipo elegido: se usó uno de ${Exercises.mechanicOf(ex)}.`);
    return bits.join(' ');
  }

  function pick(slot, ctx, uses, slotKey) {
    // Se omiten los ejercicios por tiempo y las planchas (son isométricos: no se miden en repeticiones)
    const isometric = ex => /^plancha/i.test(ex.name.trim());
    const fits = ex => ex.muscles.includes(slot.muscle) && !ex.measureByTime && !isometric(ex) && (!ctx.allowed || ctx.allowed.includes(ex.equipment));
    let cands = ctx.pool.filter(ex => fits(ex) && Exercises.mechanicOf(ex) === slot.mech);
    let relaxed = false;
    if (!cands.length) { cands = ctx.pool.filter(fits); relaxed = true; }   // sin ese tipo con este equipo: se acepta el otro
    if (!cands.length) return null;
    if (ctx.level === 'principiante') {                                     // a un principiante no se le asignan ejercicios avanzados si hay alternativa
      const easy = cands.filter(ex => ex.difficulty !== 'avanzado');
      if (easy.length) cands = easy;
    }
    cands.sort((a, b) => compare(a, b, ctx, slotKey));
    // Variedad: se prefiere el ejercicio menos usado en lo que va de la rutina (así Empuje A y B no repiten)
    let best = cands[0], bestUses = uses.get(best.id) || 0, rotated = false;
    cands.forEach(ex => { const u = uses.get(ex.id) || 0; if (u < bestUses) { best = ex; bestUses = u; rotated = true; } });
    return { ex: best, why: whyText(slot, best, ctx, relaxed, rotated) };
  }

  // Orden de la sesión: compuestos pesados → énfasis → aislamiento → core y antebrazo al final
  const CORE_LAST = ['abdomen', 'oblicuos', 'antebrazo'];
  function orderSlots(tpl, ctx) {
    const fixed = new Set(ctx.fixed);
    const rank = s => {
      if (s.mech === 'compuesto') return [1, fixed.has(s.muscle) ? 0 : (MuscleMap.isLarge(s.muscle) ? 1 : 2)];
      if (CORE_LAST.includes(s.muscle)) return [4, 0];
      return [fixed.has(s.muscle) ? 2 : 3, 0];
    };
    tpl.days.forEach(d => {
      d.slots = d.slots.map((s, i) => ({ s, i, r: rank(s) }))
        .sort((a, b) => (a.r[0] - b.r[0]) || (a.r[1] - b.r[1]) || (a.i - b.i)).map(x => x.s);
    });
    return tpl;
  }

  // Construye el plan a partir de las recetas (sin ajustes de volumen ni de tiempo)
  function buildRaw(tpl, ctx) {
    const uses = new Map();
    const missing = [];
    const volume = {};
    let totalSets = 0, failureSets = 0;

    const days = tpl.days.map((day, di) => {
      const exercises = [];
      const intensity = ctx.method === 'dup' ? Methods.dayIntensity(di, tpl.days.length, ctx.goal) : null;
      day.slots.forEach((slot, si) => {
        const picked = pick(slot, ctx, uses, `${di}.${si}.${slot.muscle}.${slot.mech}`);
        if (!picked) {
          const label = `${MuscleMap.muscleLabel(slot.muscle)} (${slot.mech})`;
          if (!missing.includes(label)) missing.push(label);
          return;
        }
        const ex = picked.ex;
        uses.set(ex.id, (uses.get(ex.id) || 0) + 1);
        const res = Methods.makeSets({ method: ctx.method, goal: ctx.goal, intensity, mech: Exercises.mechanicOf(ex), muscle: slot.muscle, n: slot.sets });
        const targetSets = res.targetSets;
        volume[slot.muscle] = (volume[slot.muscle] || 0) + targetSets.length;
        totalSets += targetSets.length;
        failureSets += targetSets.filter(s => s.rir === 0).length;
        exercises.push({ exercise: ex, muscle: slot.muscle, targetSets, restSeconds: res.restSeconds, method: res.applied ? ctx.method : null, why: picked.why });
      });
      return { name: day.name, dayIntensity: intensity, exercises, sets: exercises.reduce((n, e) => n + e.targetSets.length, 0) };
    });

    return { template: tpl, method: ctx.method, goal: ctx.goal, days, missing, volume, totalSets, failureSets,
             excludedCount: Exercises.all().filter(ex => ctx.excluded.has(ex.id)).length,
             failurePct: totalSets ? Math.round(failureSets / totalSets * 100) : 0 };
  }

  // Superseries antagonistas: junta pecho/espalda, cuádriceps/isquiotibiales y bíceps/tríceps del mismo tipo
  function pairAntagonists(plan) {
    plan.days.forEach(d => {
      const ex = d.exercises;
      const used = new Set();
      let key = 0;
      ReferenceData.ANTAGONISTS.forEach(([a, b]) => ['compuesto', 'aislamiento'].forEach(mech => {
        const isMech = e => Exercises.mechanicOf(e.exercise) === mech;
        const A = ex.find(e => !used.has(e) && e.muscle === a && isMech(e));
        const B = ex.find(e => !used.has(e) && e.muscle === b && isMech(e));
        if (!A || !B) return;
        ex.splice(ex.indexOf(B), 1);
        ex.splice(ex.indexOf(A) + 1, 0, B);
        A.ssKey = B.ssKey = ++key;
        used.add(A); used.add(B);
      }));
    });
    return plan;
  }

  const buildWithPairs = (tpl, ctx) => { const plan = buildRaw(tpl, ctx); if (ctx.supersets) pairAntagonists(plan); return plan; };

  /* ---------------- Presupuesto de volumen ---------------- */

  // Suma (delta > 0) o resta (delta < 0) series de un músculo repartiéndolas entre sus días, sin pasar del tope por sesión
  function adjustMuscle(tpl, m, delta) {
    const inDay = d => d.slots.filter(s => s.muscle === m).reduce((n, s) => n + s.sets, 0);
    let did = false;
    for (let step = 0; step < Math.abs(delta); step++) {
      let moved = false;
      if (delta > 0) {
        const days = tpl.days.filter(d => inDay(d) > 0 && inDay(d) < SESSION_CAP).sort((a, b) => inDay(a) - inDay(b));
        for (const d of days) {
          const s = d.slots.filter(x => x.muscle === m && x.sets < 5).sort((a, b) => (a.sets - b.sets) || (a.mech === 'aislamiento' ? -1 : 1))[0];
          if (s) { s.sets++; moved = true; break; }
        }
      } else {
        const days = tpl.days.filter(d => inDay(d) > 0).sort((a, b) => inDay(b) - inDay(a));
        for (const d of days) {
          const s = d.slots.filter(x => x.muscle === m && x.sets > (x.mech === 'compuesto' ? 3 : 2)).sort((a, b) => (a.mech === b.mech ? b.sets - a.sets : (a.mech === 'aislamiento' ? -1 : 1)))[0];
          if (s) { s.sets--; moved = true; break; }
        }
      }
      if (!moved) break;
      did = true;
    }
    return did;
  }

  const planDays = plan => plan.days.map(d => ({ name: d.name, exercises: d.exercises.map(e => ({ exerciseId: e.exercise.id, targetSets: e.targetSets })) }));

  // Acerca el volumen de cada músculo al rango de su nivel (y lo baja si pasa del máximo recuperable). Los músculos con énfasis no se tocan.
  function fitVolume(tpl, ctx) {
    if (!ctx.level) return tpl;
    const fixed = new Set(ctx.fixed);
    for (let iter = 0; iter < 4; iter++) {
      const plan = buildRaw(tpl, ctx);
      const a = Volume.analyze(planDays(plan), ctx.clientId);
      let changed = false;
      new Set(tpl.days.flatMap(d => d.slots.map(s => s.muscle))).forEach(m => {
        if (fixed.has(m)) return;
        const row = a.rows.find(r => r.id === m);
        if (!row) return;
        const t = ReferenceData.volumeTarget(m, ctx.level, ctx.goal);
        const value = Volume.metricOf(row).value;
        let delta = 0;
        if (value < t.lo) delta = Math.min(3, Math.max(1, Math.round(t.target - value)));
        else if (value > t.hi) delta = -Math.min(3, Math.max(1, Math.round(value - t.hi)));
        if (row.total > a.targets.mrv) delta = -Math.min(3, Math.max(1, Math.ceil(row.total - a.targets.mrv)));
        if (delta && adjustMuscle(tpl, m, delta)) changed = true;
      });
      if (!changed) break;
    }
    return tpl;
  }

  /* ---------------- Presupuesto de tiempo ---------------- */

  const restOf = e => e.restSeconds || Routines.autoRest(e.exercise.id);

  // Minutos de una sesión: calentamiento + por serie (ejecución + descanso). En una superserie el descanso va al terminar el par.
  function dayMinutes(day) {
    const T = ReferenceData.TIME;
    let sec = 0;
    const ex = day.exercises;
    for (let i = 0; i < ex.length; i++) {
      const e = ex[i], f = ex[i + 1];
      if (e.ssKey && f && f.ssKey === e.ssKey) {
        const a = e.targetSets.length, b = f.targetSets.length, m = Math.min(a, b);
        sec += m * (2 * T.execSec + Math.max(restOf(e), restOf(f)));
        sec += Math.abs(a - b) * (T.execSec + restOf(a > b ? e : f));
        i++;
        continue;
      }
      sec += e.targetSets.length * (T.execSec + restOf(e));
    }
    return Math.round(T.warmupMin + sec / 60);
  }

  // Quita una serie o un ejercicio de aislamiento de menor prioridad; los compuestos solo bajan hasta 3 series
  function trimDay(day, tpl, fixed) {
    const rank = m => { const i = ReferenceData.TRIM_ORDER.indexOf(m); return i < 0 ? 6 : i; };
    const weekly = m => tpl.days.reduce((n, d) => n + d.slots.filter(s => s.muscle === m).length, 0);
    const order = (a, b) => ((fixed.has(a.muscle) ? 1 : 0) - (fixed.has(b.muscle) ? 1 : 0)) || (rank(a.muscle) - rank(b.muscle)) || (b.sets - a.sets);
    const iso = day.slots.filter(s => s.mech === 'aislamiento').sort(order);
    for (const s of iso) if (s.sets > 2) { s.sets--; return true; }
    for (const s of iso) if (weekly(s.muscle) > 1 || ReferenceData.TRIM_DISPOSABLE.includes(s.muscle)) { day.slots.splice(day.slots.indexOf(s), 1); return true; }
    const comp = day.slots.filter(s => s.mech === 'compuesto').sort(order);
    for (const s of comp) if (s.sets > 3) { s.sets--; return true; }
    if (iso.length) { day.slots.splice(day.slots.indexOf(iso[0]), 1); return true; }
    return false;
  }

  function fitTime(tpl, ctx) {
    if (!ctx.minutes) return tpl;
    const fixed = new Set(ctx.fixed);
    const stuck = new Set();   // días que ya no se pueden recortar más
    for (let guard = 0; guard < 400; guard++) {
      const plan = buildWithPairs(tpl, ctx);
      const di = plan.days.findIndex((d, i) => !stuck.has(i) && dayMinutes(d) > ctx.minutes);
      if (di < 0) break;
      if (!trimDay(tpl.days[di], tpl, fixed)) stuck.add(di);
    }
    return tpl;
  }

  /**
   * Arma el plan: orden de sesión → volumen según nivel → recorte por tiempo → ejercicios → superseries.
   * opts: equipment, priority, method, goal, level, minutes, supersets, seed, excluded, fixed (músculos con énfasis), clientId
   */
  function build(tpl, opts) {
    const ctx = makeCtx(opts);
    let work = orderSlots(cloneTpl(tpl), ctx);
    work = fitVolume(work, ctx);
    work = fitTime(work, ctx);
    const plan = buildWithPairs(work, ctx);
    plan.template = tpl;
    plan.level = ctx.level; plan.seed = ctx.seed; plan.priority = ctx.priority;
    plan.minutes = plan.days.map(dayMinutes);
    plan.limit = ctx.minutes;
    plan.timeOver = ctx.minutes ? plan.days.filter((d, i) => plan.minutes[i] > ctx.minutes * ReferenceData.TIME.tolerance).map(d => d.name) : [];
    return plan;
  }

  function planToDraft(plan, clientId, name) {
    const m = Methods.get(plan.method);
    const rules = ReferenceData.GOAL_RULES[plan.goal] || ReferenceData.GOAL_RULES.default;
    return {
      clientId,
      name,
      notes: `Plantilla: ${plan.template.name}. Método: ${m.name}.${plan.goal ? ` Objetivo: ${plan.goal.toLowerCase()}.` : ''}${plan.level ? ` Nivel: ${plan.level}.` : ''} Compuestos de ${rules.compuesto.reps} repeticiones y aislamiento de ${rules.aislamiento.reps}${rules.aislamiento.repsWide ? ' (hasta 20 en hombro lateral y pantorrillas)' : ''}, con reserva de ${rules.compuesto.rir[0]}-${rules.compuesto.rir[1]} en compuestos. Tempo ${DEFAULT_TEMPO} (bajada, pausa, subida). Descanso: 2 a 3 min en compuestos y 60 a 90 s en aislamiento. Duración estimada: ${Math.min(...plan.minutes)}-${Math.max(...plan.minutes)} min por sesión.`,
      days: plan.days.filter(d => d.exercises.length).map(d => {
        const ssIds = {};
        return {
          id: Utils.uid('day'),
          name: d.name,
          ...(d.dayIntensity ? { dayIntensity: d.dayIntensity } : {}),
          exercises: d.exercises.map(e => ({
            exerciseId: e.exercise.id, targetSets: e.targetSets, tempo: DEFAULT_TEMPO,
            ...(e.restSeconds ? { restSeconds: e.restSeconds } : {}),
            ...(e.method ? { method: e.method } : {}),
            ...(e.ssKey ? { supersetId: (ssIds[e.ssKey] = ssIds[e.ssKey] || Utils.uid('ss')) } : {})
          }))
        };
      })
    };
  }

  /* ---------------- Asistente ---------------- */

  const esc = Utils.escapeHtml;

  // "1 × 4-6 (Top) · 3 × 6-10 (Back-off)": agrupa series consecutivas iguales
  function setsSummary(sets) {
    const groups = [];
    sets.forEach(st => {
      const last = groups[groups.length - 1];
      if (last && last.reps === st.reps && last.type === (st.type || '')) last.n++;
      else groups.push({ n: 1, reps: st.reps, type: st.type || '' });
    });
    return groups.map(g => `${g.n} × ${esc(g.reps)}${g.type ? ` (${Methods.TYPE[g.type].label})` : ''}`).join(' · ');
  }

  function rirText(sets) {
    const first = sets[0].rir, last = sets[sets.length - 1].rir;
    return first === last ? `${first}` : `${first}→${last}`;
  }

  function volumeChips(plan) {
    const client = State.getActiveClient();
    const days = plan.days.map(d => ({ name: d.name, exercises: d.exercises.map(e => ({ exerciseId: e.exercise.id, targetSets: e.targetSets })) }));
    const a = Volume.analyze(days, client && client.id);
    const cls = { ok: 'is-ok', warn: 'is-low', danger: 'is-high', neutral: '' };
    return a.rows.map(r =>
      `<span class="chip tpl-vol-chip ${cls[r.level]}" title="${esc(`${r.direct} directas + ${r.indirect} indirectas = ${r.total} efectivas. ${r.hint}`)}">${esc(MuscleMap.muscleLabel(r.id))} · ${r.direct}</span>`).join('');
  }

  // "🔗 A1" / "🔗 A2": etiqueta de superserie de un ejercicio dentro de su día
  function ssTag(day, e) {
    if (!e.ssKey) return '';
    const keys = [];
    day.exercises.forEach(x => { if (x.ssKey && !keys.includes(x.ssKey)) keys.push(x.ssKey); });
    const pos = day.exercises.filter(x => x.ssKey === e.ssKey).indexOf(e) + 1;
    return `<span class="chip chip-ss" title="Superserie antagonista: se alternan sin descansar entre ellos">🔗 ${String.fromCharCode(65 + keys.indexOf(e.ssKey))}${pos}</span> `;
  }

  function previewMarkup(plan) {
    const days = plan.days.map(d => `
      <div class="tpl-day">
        <div class="tpl-day-head"><h4>${esc(d.name)}${d.dayIntensity ? ` <span class="chip chip-type" title="${esc(Methods.INTENSITY[d.dayIntensity].desc)}">${esc(Methods.INTENSITY[d.dayIntensity].label)}</span>` : ''}</h4><span class="badge ${plan.limit && plan.minutes[plan.days.indexOf(d)] > plan.limit * ReferenceData.TIME.tolerance ? 'is-over' : ''}" title="Calentamiento + series + descansos">${d.exercises.length} ejercicios · ${d.sets} series · ≈ ${plan.minutes[plan.days.indexOf(d)]} min</span></div>
        ${d.exercises.map(e => `
          <div class="tpl-ex">
            <strong>${ssTag(d, e)}${esc(e.exercise.name)}</strong>
            <span>${setsSummary(e.targetSets)} reps · reserva ${rirText(e.targetSets)} · ${esc(e.exercise.equipment || '')}</span>
            <details class="tpl-why"><summary>¿Por qué este?</summary><p>${esc(e.why)}</p></details>
          </div>`).join('') || '<p class="text-muted" style="font-size:var(--fs-sm)">Sin ejercicios disponibles para este día con el equipo elegido.</p>'}
      </div>`).join('');

    return `
      ${plan.excludedCount ? `<p class="text-muted" style="font-size:var(--fs-xs);">🚫 Se omiten ${plan.excludedCount} ejercicio${plan.excludedCount === 1 ? '' : 's'} que marcaste para evitar con este cliente.</p>` : ''}
      ${plan.timeOver.length ? `<div class="dep-warning">${esc(plan.timeOver.join(', '))} ${plan.timeOver.length === 1 ? 'supera' : 'superan'} los ${plan.limit} min incluso recortando. Considera más días, menos ejercicios o activar las superseries.</div>` : ''}
      ${plan.missing.length ? `<div class="dep-warning">No hay ejercicios con este equipo para: ${esc(plan.missing.join(', '))}. Puedes agregar uno propio desde la biblioteca o cambiar el equipo.</div>` : ''}
      <h4>${Help.term('seriesdirectas', 'Series directas por semana')}</h4>
      <div class="tpl-vol">${volumeChips(plan)}</div>
      <p class="text-muted" style="font-size:var(--fs-xs); margin:var(--space-2) 0 var(--space-3);">
        Verde: en rango. Ámbar: conviene revisar (pocas series directas, bajo el mínimo o cerca del máximo). Rojo: supera el máximo recuperable.
        El número es de series directas; el panel de volumen del constructor suma además las indirectas.
        Series al fallo (reserva 0): ${plan.failurePct}% del total.</p>
      ${days}`;
  }

  function choice(group, value, label, hint, active) {
    return `<button type="button" class="tpl-choice ${active ? 'active' : ''}" data-group="${group}" data-v="${esc(value)}" aria-pressed="${active}">
      <strong>${esc(label)}</strong><small>${esc(hint)}</small></button>`;
  }

  function openWizard(onDone) {
    const client = State.getActiveClient();
    if (!client) { Utils.toast('Elige o crea un cliente primero', 'danger'); return; }

    const st = { days: 4, templateId: null, emphasis: '', method: 'tradicional', methodTouched: false, equipment: 'gym', priority: 'principiante',
      level: client.level || 'intermedio', minutes: Number(client.sessionMinutes) || 0, supersets: client.goal === 'Pérdida de grasa', supersetsTouched: false, seed: 0,
      name: '', nameTouched: false };
    const host = document.createElement('div');
    let plan = null;

    const paint = () => {
      const list = forDays(st.days);
      if (!list.some(t => t.id === st.templateId)) st.templateId = list[0].id;
      const base = list.find(t => t.id === st.templateId);
      const tpl = applyEmphasis(base, st.emphasis);
      if (!st.methodTouched) st.method = base.method || 'tradicional';   // una plantilla preset trae su método
      if (!st.nameTouched) st.name = `${tpl.name} - ${client.name}`;
      plan = build(tpl, { equipment: st.equipment, priority: st.priority, excluded: client.excludedExerciseIds, method: st.method, goal: client.goal,
        level: st.level, minutes: st.minutes, supersets: st.supersets, seed: st.seed, fixed: st.emphasis ? EMPHASIS[st.emphasis].muscles : [], clientId: client.id });

      host.innerHTML = `
        <p class="text-muted" style="font-size:var(--fs-sm);">Una ${Help.term('plantilla', 'plantilla')} arma la rutina con ejercicios de tu biblioteca. Después podrás cambiar todo antes de guardarla.</p>

        <section class="tpl-section">
          <h4>1. ¿Cuántos días por semana puede entrenar ${esc(client.name)}?</h4>
          <div class="seg tpl-seg" role="group" aria-label="Días por semana">
            ${DAY_OPTIONS.map(n => `<button type="button" class="seg-btn ${n === st.days ? 'active' : ''}" data-group="days" data-v="${n}">${n}</button>`).join('')}
          </div>
        </section>

        <section class="tpl-section">
          <h4>2. División</h4>
          <div class="tpl-choices">${list.map(t => choice('template', t.id, t.name, t.description, t.id === st.templateId)).join('')}</div>
        </section>

        <section class="tpl-section">
          <h4>3. ${Help.term('nivel', 'Nivel')} y tiempo por sesión</h4>
          <div class="seg tpl-seg" role="group" aria-label="Nivel de experiencia">
            ${Object.entries(ReferenceData.LEVELS).map(([k, l]) => `<button type="button" class="seg-btn ${k === st.level ? 'active' : ''}" data-group="level" data-v="${k}">${l}</button>`).join('')}
          </div>
          <p class="text-muted" style="font-size:var(--fs-xs); margin:6px 0 var(--space-2);">${client.level ? `Nivel del cliente: ${esc(ReferenceData.LEVELS[client.level].toLowerCase())}.` : 'El cliente no tiene nivel definido: se usa intermedio hasta que elijas otro.'} El volumen semanal de cada músculo se ajusta a su rango.</p>
          <div class="seg tpl-seg" role="group" aria-label="Minutos por sesión">
            ${[...new Set([0, 30, 45, 60, 75, 90, 120, st.minutes])].sort((a, b) => a - b).map(n => `<button type="button" class="seg-btn ${n === st.minutes ? 'active' : ''}" data-group="minutes" data-v="${n}">${n ? n + ' min' : 'Sin límite'}</button>`).join('')}
          </div>
          <p class="text-muted" style="font-size:var(--fs-xs); margin:6px 0 0;">Si una sesión no cabe, se recortan primero las series de aislamiento de menor prioridad; los compuestos principales no se quitan. ${Help.term('duracion', '¿Cómo se estima?')}</p>
        </section>

        <section class="tpl-section">
          <h4>4. ¿Quieres darle énfasis a una zona? (opcional)</h4>
          <div class="mf-group-items">
            ${[['', 'Sin énfasis'], ...Object.entries(EMPHASIS).map(([k, e]) => [k, e.label])]
              .map(([k, l]) => `<button type="button" class="mf-chip ${k === st.emphasis ? 'active' : ''}" data-group="emphasis" data-v="${k}" aria-pressed="${k === st.emphasis}">${l}</button>`).join('')}
          </div>
          <p class="text-muted" style="font-size:var(--fs-xs); margin:6px 0 0;">${st.emphasis ? esc(EMPHASIS[st.emphasis].hint) : 'Agrega series extra a la zona que quieres priorizar, repartidas entre sus días y sin pasar de 8 series por sesión.'}</p>
        </section>

        <section class="tpl-section">
          <h4>5. Método de entrenamiento</h4>
          <div class="tpl-choices">${Methods.all().map(m => choice('method', m.id, m.name, m.description, m.id === st.method)).join('')}</div>
          <p class="text-muted" style="font-size:var(--fs-xs); margin:6px 0 0;">Aplica a: ${esc(Methods.get(st.method).appliesTo.toLowerCase())}. ${esc(Methods.get(st.method).progression)}
            Las repeticiones y la reserva siguen el objetivo del cliente (${esc(client.goal || 'sin definir: se usa ganancia muscular')}).</p>
          ${Methods.warnings(st.method, client).map(w => `<div class="dep-warning ${w.level === 'danger' ? 'danger' : ''}">${esc(w.text)}</div>`).join('')}
          <label class="section-check" style="margin-top:var(--space-3);">
            <input type="checkbox" id="tpl-ss" ${st.supersets ? 'checked' : ''}>
            <span>Superseries antagonistas <small style="display:block;font-weight:400;">Junta pecho con espalda, cuádriceps con isquiotibiales y bíceps con tríceps para ahorrar tiempo. ${Help.term('superserie', '¿Qué es?')}</small></span>
          </label>
        </section>

        <section class="tpl-section">
          <h4>6. Equipo disponible</h4>
          <div class="seg tpl-seg" role="group" aria-label="Equipo disponible">
            ${Object.entries(EQUIPMENT_PROFILES).map(([k, p]) => `<button type="button" class="seg-btn ${k === st.equipment ? 'active' : ''}" data-group="equipment" data-v="${k}">${p.label}</button>`).join('')}
          </div>
          <p class="text-muted" style="font-size:var(--fs-xs); margin:6px 0 0;">${esc(EQUIPMENT_PROFILES[st.equipment].hint)}</p>
        </section>

        <section class="tpl-section">
          <h4>7. ¿Qué ejercicios priorizar?</h4>
          <div class="tpl-choices">${Object.entries(PRIORITIES).map(([k, p]) => choice('priority', k, p.label, p.hint, k === st.priority)).join('')}</div>
        </section>

        <section class="tpl-section">
          <label class="field"><span>Nombre de la rutina</span>
            <input type="text" id="tpl-name" value="${esc(st.name)}"></label>
        </section>

        <section class="tpl-section tpl-preview">
          <div class="tpl-preview-head"><h4>Vista previa</h4>
            <button type="button" class="btn-sm btn-secondary" data-group="variant" data-v="1" title="Cambia los ejercicios por otras opciones equivalentes">🎲 Otra variante${st.seed ? ` (n.º ${st.seed + 1})` : ''}</button></div>
          ${previewMarkup(plan)}
        </section>`;

      host.querySelectorAll('[data-group]').forEach(btn => btn.addEventListener('click', () => {
        const g = btn.dataset.group, v = btn.dataset.v;
        if (g === 'variant') st.seed++; else st.seed = 0;   // cualquier otro cambio vuelve a la versión base
        if (g === 'level') st.level = v;
        if (g === 'minutes') st.minutes = Number(v);
        if (g === 'days') { st.days = Number(v); st.templateId = null; }
        if (g === 'template') st.templateId = v;
        if (g === 'emphasis') st.emphasis = v;
        if (g === 'method') { st.method = v; st.methodTouched = true; }
        if (g === 'equipment') st.equipment = v;
        if (g === 'priority') st.priority = v;
        paint();
      }));
      host.querySelector('#tpl-ss').addEventListener('change', e => { st.supersets = e.target.checked; st.supersetsTouched = true; st.seed = 0; paint(); });
      host.querySelector('#tpl-name').addEventListener('input', e => { st.name = e.target.value; st.nameTouched = true; });
    };

    UI.openModal({
      title: '📐 Crear rutina desde plantilla',
      bodyEl: host,
      wide: true,
      confirmLabel: 'Revisar y editar',
      onOpen: paint,
      onConfirm: () => {
        if (!plan.days.some(d => d.exercises.length)) { Utils.toast('Esta combinación no tiene ejercicios disponibles', 'danger'); return false; }
        const name = (st.name || '').trim() || `${plan.template.name} - ${client.name}`;
        const draft = planToDraft(plan, client.id, name);
        // Al cerrar este diálogo se abre el constructor ya con la rutina armada (no se guarda hasta que el usuario lo haga)
        setTimeout(() => Routines.openBuilder(null, onDone, draft), 0);
      }
    });
  }

  /* ---------------- Mis plantillas (guardadas por el usuario) ---------------- */

  const clone = v => JSON.parse(JSON.stringify(v));
  const countEx = t => t.days.reduce((n, d) => n + d.exercises.length, 0);

  // Guarda una rutina como plantilla reutilizable para cualquier cliente
  function saveFromRoutine(routineId, onDone) {
    const r = Routines.get(routineId);
    if (!r) return;
    UI.openModal({
      title: '📚 Guardar como plantilla',
      body: `
        <p class="text-muted" style="font-size:var(--fs-sm);">La plantilla guarda los días, ejercicios, series, reservas, tempo y descanso. Después la podrás usar para cualquier cliente.</p>
        <label class="field"><span>Nombre de la plantilla</span><input type="text" id="mt-name" maxlength="60" value="${esc(r.name)}"></label>
        <label class="field" style="margin-top:var(--space-3);"><span>Descripción (opcional)</span>
          <textarea id="mt-desc" rows="2" placeholder="Para quién es, qué busca, notas..."></textarea></label>
        <label class="section-check" style="margin-top:var(--space-3);">
          <input type="checkbox" id="mt-weights"><span>Conservar los pesos meta <small style="display:block;font-weight:400;">Si no, la plantilla queda sin pesos y cada cliente pone los suyos.</small></span>
        </label>`,
      confirmLabel: 'Guardar plantilla',
      onConfirm: () => {
        const name = document.getElementById('mt-name').value.trim();
        if (!name) { Utils.toast('Ponle nombre a la plantilla', 'danger'); return false; }
        const keep = document.getElementById('mt-weights').checked;
        Storage.insert('routineTemplates', {
          name,
          description: document.getElementById('mt-desc').value.trim() || r.notes || '',
          targetWeightUnit: r.targetWeightUnit || null,
          days: r.days.map(d => ({
            id: Utils.uid('day'), name: d.name, ...(d.dayIntensity ? { dayIntensity: d.dayIntensity } : {}),
            exercises: d.exercises.map(e => {
              const out = { exerciseId: e.exerciseId, targetSets: Routines.normalizeTargetSets(e).map(st => ({ ...st, weight: keep ? st.weight : '' })) };
              if (e.tempo) out.tempo = e.tempo;
              if (e.restSeconds) out.restSeconds = e.restSeconds;
              if (e.method) out.method = e.method;
              if (e.supersetId) out.supersetId = e.supersetId;
              return out;
            })
          }))
        });
        Utils.toast('Plantilla guardada', 'success');
        onDone && onDone();
      }
    });
    setTimeout(() => { const i = document.getElementById('mt-name'); if (i) i.select(); }, 50);
  }

  function draftFromSaved(t, client) {
    const days = clone(t.days).map(d => ({
      ...d, id: Utils.uid('day'),
      exercises: d.exercises.filter(e => Exercises.get(e.exerciseId))   // se omiten ejercicios que ya no existen
    }));
    return { clientId: client.id, name: `${t.name} - ${client.name}`, notes: t.description || '', targetWeightUnit: t.targetWeightUnit || undefined, days };
  }

  function openMine(onDone) {
    const client = State.getActiveClient();
    if (!client) { Utils.toast('Elige o crea un cliente primero', 'danger'); return; }
    const host = document.createElement('div');

    const paint = () => {
      const list = Storage.all('routineTemplates').slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      host.innerHTML = list.length ? `
        <p class="text-muted" style="font-size:var(--fs-sm);">Plantillas que guardaste. "Usar" las abre en el constructor para ${esc(client.name)}, donde puedes cambiar lo que quieras antes de guardar.</p>
        <div class="mgr-list">${list.map(t => `
          <div class="mgr-group" data-id="${esc(t.id)}">
            <div class="mgr-group-head">
              <h4>${esc(t.name)}</h4>
              <div class="mgr-group-actions">
                <button type="button" class="btn-sm btn-primary" data-act="use">Usar</button>
                <button type="button" class="btn-icon-sm" data-act="rename" title="Renombrar" aria-label="Renombrar plantilla">✏️</button>
                <button type="button" class="btn-icon-sm" data-act="delete" title="Eliminar" aria-label="Eliminar plantilla">🗑️</button>
              </div>
            </div>
            <div class="chip-row"><span class="chip">${t.days.length} día${t.days.length === 1 ? '' : 's'}</span><span class="chip">${countEx(t)} ejercicios</span>
              ${t.days.map(d => `<span class="chip">${esc(d.name)}</span>`).join('')}</div>
            ${t.description ? `<p class="text-muted" style="font-size:var(--fs-xs); margin:0;">${esc(t.description)}</p>` : ''}
          </div>`).join('')}</div>`
        : `<div class="empty-state"><span class="empty-icon">📚</span><h3>Aún no tienes plantillas propias</h3>
            <p>En la lista de rutinas, usa "📚 Guardar plantilla" en una rutina que te haya funcionado para reutilizarla con otros clientes.</p></div>`;
    };

    host.addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const id = btn.closest('[data-id]').dataset.id;
      const t = Storage.find('routineTemplates', id);
      if (!t) return;
      if (btn.dataset.act === 'use') {
        const draft = draftFromSaved(t, client);
        if (!draft.days.some(d => d.exercises.length)) { Utils.toast('A esta plantilla ya no le quedan ejercicios en la biblioteca', 'danger'); return; }
        UI.closeModal();
        setTimeout(() => Routines.openBuilder(null, onDone, draft), 0);
      }
      if (btn.dataset.act === 'rename') {
        UI.openModal({
          title: 'Renombrar plantilla',
          body: `<label class="field"><span>Nombre</span><input type="text" id="mt-rename" maxlength="60" value="${esc(t.name)}"></label>`,
          confirmLabel: 'Guardar',
          onConfirm: () => {
            const name = document.getElementById('mt-rename').value.trim();
            if (!name) { Utils.toast('Escribe un nombre', 'danger'); return false; }
            Storage.update('routineTemplates', id, { name });
            paint();
          }
        });
      }
      if (btn.dataset.act === 'delete') {
        UI.confirm(`¿Eliminar la plantilla "${esc(t.name)}"? Las rutinas que ya creaste con ella no se tocan.`, () => {
          Storage.remove('routineTemplates', id);
          Utils.toast('Plantilla eliminada', 'info');
          paint();
        });
      }
    });

    UI.openModal({
      title: '📚 Mis plantillas',
      bodyEl: host,
      wide: true,
      hideFooter: true,
      onOpen: paint,
      onClose: () => { if (onDone) onDone(); }
    });
  }

  return { TEMPLATES, EMPHASIS, EQUIPMENT_PROFILES, PRIORITIES, build, applyEmphasis, openWizard, saveFromRoutine, openMine };
})();
