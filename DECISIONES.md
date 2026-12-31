# EJERCILUCAS · Decisiones del sprint M0

Documento de trabajo. Registra qué se decidió, con qué fuente y qué sigue pendiente de que el entrenador lo confirme.
Estado de cada decisión: **Adoptada** (ya está en el código), **Propuesta** (se usa por defecto, falta tu visto bueno) o **Pendiente** (falta un dato).

---

## 1. Discrepancias entre las dos guías (tabla 1.2 del plan)

| Tema | Decisión | Estado |
|---|---|---|
| Umbral de fuerza máxima | ≥ 80 % del 1RM como umbral; 85-100 % como rango "pesado" | Propuesta (respaldada por la ACSM 2026, ver sección 5) |
| Descanso en fuerza | 3-5 min en fuerza; 2-3 min en compuestos de hipertrofia; 60-90 s en aislamiento | Propuesta |
| Bíceps (series/semana) | Rango según rol: base 8-12, prioridad 12-16 | Propuesta |
| Deltoides lateral | Rango según rol: base 12-20 (guía de hipertrofia), prioridad 14-18 (guía de métodos) | Propuesta |
| Volumen de mantenimiento (MV) | Tabla propia por músculo. Hoy solo hay dato para pecho (8), cuádriceps (6) e isquiotibiales (4) | **Pendiente** para el resto |
| Parciales en estiramiento | Como remate después del fallo técnico, con tope de 8 | Propuesta (ver nota en la sección 5) |
| Citas de 2025-2026 | Verificadas; "Burke 2025" se reemplazó por otras dos fuentes (sección 5) | Adoptada |

Todo está en `js/referenceData.js` (solo datos), con el origen de cada valor (`guia` o `propuesta`).

## 2. Regla de conteo de volumen (ratificar)

- Top set y back-off cuentan como series normales.
- Cluster y rest-pause cuentan como **una** serie; sus subseries son repeticiones de esa serie.
- Las bajadas (drop sets) **no** suman volumen directo; se muestran aparte.
- Los parciales cuentan como una serie.
- Las series indirectas (músculos secundarios) siguen valiendo la mitad, como en el panel de volumen actual.

## 3. Modelo de datos (sección 5 del plan)

Confirmado tal como está en el plan. Reglas que se mantienen:
- Todos los campos nuevos son opcionales: un respaldo viejo debe importarse sin errores.
- `EMPTY_DB.version` pasa de 1 a 2 en M1, con migración idempotente.
- Los datos de salud no se guardan en campos nuevos; las molestias van en las notas que ya existen.

## 4. Músculos nuevos del catálogo

| Músculo | Sección | Tamaño | Zona en la silueta |
|---|---|---|---|
| Cuello | Torso | Pequeño | No |
| Aductores | Pierna | **Grande** (propuesta) | No |
| Tibial anterior | Pierna | Pequeño | No |

- **Tamaño de aductores:** el plan lo menciona entre los grandes; se deja así por defecto y se puede cambiar en Ajustes → Gestionar músculos.
- **Silueta:** la silueta ilustrativa (`MuscleMap.render`) hoy no se usa en ninguna pantalla; los selectores son por campo. Por eso no se crean zonas nuevas. Si algún día vuelve el mapa, se dibujan entonces.
- **Quien ya los había creado a mano:** al abrir la app, un músculo propio llamado "Cuello", "Aductores" o "Tibial anterior" se reemplaza por el de fábrica. Sus ejercicios se reasignan y se conservan la sección y el tamaño que había elegido.
- **Ejercicios:** este sprint no agrega ejercicios de esos músculos a la biblioteca; hasta que existan, aparecen en los selectores y en el panel de volumen solo si el entrenador crea uno propio.

## 5. Verificación de las citas de 2025-2026

| Cita | Resultado |
|---|---|
| **ACSM 2026** | **Verificada.** Posición oficial "Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews" (Medicine & Science in Sports & Exercise). Resume 137 revisiones sistemáticas con más de 30,000 participantes y es la primera actualización mayor desde 2009. |
| **Wolf 2025** | **Verificada.** Wolf et al., PeerJ 13:e18904. Parciales en posición estirada frente a rango completo, en 30 personas entrenadas, 8 semanas, solo tren superior. Concluye adaptaciones similares; conviene enfatizar la posición estirada. |
| **Burke 2025** | **Se reemplaza.** No hay documento de origen, así que se quita de la app y del plan. En su lugar se usan las dos fuentes de abajo. |
| **Parciales tras el fallo** (Frontiers in Psychology, 2025, pantorrilla) | **Verificada.** Estudio sobre repeticiones parciales más allá del fallo en el gastrocnemio. Sustituye a Burke 2025 como respaldo de los parciales, solo para pantorrilla. |
| **Revisión sistemática de volumen** (Journal of Human Kinetics, 2022) | **Verificada.** Efectos de distintos volúmenes de entrenamiento de fuerza sobre la hipertrofia. Respalda el rango de 12-20 series semanales para músculos grandes. |

Qué dice la ACSM 2026 y cómo afecta a las decisiones:
- Fuerza: cargas de ≥ 80 % del 1RM con 2-3 series por ejercicio. Respalda el umbral de la sección 1.
- Hipertrofia: alrededor de 10 series por grupo muscular por semana. Respalda el MEV de ~10.
- Potencia: cargas de 30-70 % del 1RM, moviendo la carga lo más rápido posible en la fase concéntrica. Coincide con `powerLoadPct`.
- Entrenar al fallo, usar máquinas o pesos libres y la periodización compleja **no** cambiaron los resultados de forma consistente en adultos sanos promedio. Por eso el fallo debe ser una **opción** de la app, no una exigencia, y "20-30 % de las series al fallo" se queda como orientación para hipertrofia avanzada.
- Entrenar todos los grupos grandes al menos 2 veces por semana importa más que buscar un programa "perfecto".

Notas sobre los parciales:
- Los estudios de parciales **después del fallo** que encontré son de pantorrilla (gastrocnemio), con muestras pequeñas. El tope de 3-8 parciales no está respaldado para otros músculos; en M3 se muestra como sugerencia, no como regla.
- Una revisión preliminar de 2026 (medRxiv, aún sin revisión por pares) no encuentra base para preferir 1, 2 o 3 sesiones por músculo a igual volumen semanal. La regla "frecuencia 2-3" se mantiene como criterio de reparto, no como dogma.

## 6. Valores sin fuente confirmada (para que los revises)

1. MRV: 25 en músculos grandes y 22 en pequeños. La guía solo dice "22-25".
2. MEV de 8 en músculos pequeños. La guía dice ~10 en general y 8-15 como rango de series directas.
3. MV de todos los músculos salvo pecho, cuádriceps e isquiotibiales.
4. Tamaño "grande" de los aductores.

Si compartes las dos guías completas en el proyecto, se pueden reemplazar las propuestas por sus valores reales en un cambio chico a `js/referenceData.js`.

---

## 7. Decisiones del sprint M1 (objetivo, nivel y tiempo del cliente)

- **Campos nuevos del cliente:** `level` (principiante, intermedio, avanzado o vacío), `sessionMinutes`, `excludedExerciseIds` y `goalHistory`. Todos son opcionales; la base pasa a `version: 2` con una migración que no borra nada y se puede repetir.
- **Cambiar de objetivo:** solo se hace desde la pantalla "Cambiar objetivo" (botón 🎯 en la tarjeta del cliente o dentro de "Editar cliente"), para que siempre quede en el historial. Nunca modifica rutinas ni registros. La tabla "ahora / nuevo" sale de `ReferenceData.GOAL_PROFILES` (sección 3.2 del plan).
- **Vías después del cambio:** A (crear una rutina nueva con una plantilla) abre el asistente actual; B (transición de 2-4 semanas) queda desactivada hasta los bloques (M6).
- **Nivel sugerido (propuesta):** principiante si lleva menos de 3 meses o menos de 24 sesiones; intermedio si lleva menos de 24 meses o menos de 200 sesiones; avanzado en los demás casos. Es solo una sugerencia con botón "Usar"; el entrenador decide. Los umbrales están en `ReferenceData.LEVEL_HINT`.
- **Ejercicios a evitar:** el generador de plantillas ya los omite. La app no registra ni interpreta condiciones de salud; las molestias van en las notas.
- **Gráfica de progreso:** una línea punteada 🎯 marca cada cambio de objetivo (peso, % de grasa, volumen mensual y fuerza).

---

## 8. Decisiones del sprint M2 (métodos base y progresión)

- **Catálogo de métodos** (`js/methods.js`): tradicional, top set + back-off, ondulante diaria (DUP) y 5 × 5. Cada uno declara a quién se recomienda (objetivos y niveles) y cómo progresar. El asistente avisa si el cliente no encaja (nivel, objetivo) y desaconseja cualquiera distinto del tradicional en rehabilitación.
- **Repeticiones y reserva salen del objetivo** (`ReferenceData.GOAL_RULES`). Las repeticiones vienen del plan (sección 3.2); el reparto de la reserva por serie es **propuesta**. Sin objetivo definido se usa lo de ganancia muscular. Con el método tradicional y ese objetivo el resultado es idéntico al de antes (comprobado en las 7 plantillas).
- **Top set + back-off:** solo en compuestos. 1 top set con reserva 1 y de 2 a 3 back-offs con reserva 2 (más series no se agregan: con 5 series de plantilla salen 1 + 3). Repeticiones: top 4-6 y back-off 6-10; en rendimiento deportivo, top 3-5 y back-off 5-8. Descanso sugerido de 3 min.
- **Caída sugerida para los back-offs:** 10 % menos que el top set (**propuesta**, `ReferenceData.BACKOFF_DROP_PCT`).
- **Ondulante diaria:** la primera mitad de los días es de fuerza y la segunda de hipertrofia; en rendimiento deportivo, con 3 días o más, el último es de potencia. Fuerza: compuestos de 3-6 repeticiones con reserva 2→1 y 3 min de descanso. Potencia: compuestos de 3-5 repeticiones con reserva 3 (sin fallo). El entrenador puede cambiar la intensidad de cada día en el constructor.
- **5 × 5:** 5 series de 5 repeticiones (25 por compuesto) con reserva 2 y la última con 1. Fuerza el compuesto a 5 series, así que el volumen total sube; el asistente lo avisa. También hay una plantilla "Fuerza base 5 × 5 (Full Body)" que trae este método ya elegido.
- **Datos nuevos (opcionales):** `days[].dayIntensity`, `days[].exercises[].method` y `targetSets[].type` (`top` / `backoff`; ausente = normal). Se guardan también en "Mis plantillas" y en el registro de cada serie.
- **Conteo de volumen:** top set y back-off cuentan como series normales (regla de la sección 2).
- **Avisos de progresión:** dentro de la sesión, al completar el tope de repeticiones del top set se sugiere la carga de los back-offs; entre sesiones, si la última vez se completó el tope, se sugiere subir la carga (2.5 kg o 5 lb). Para ejercicios con top set se desactiva el aviso general de doble progresión.

---

## 9. Decisiones del sprint M3 (intensificadores y superseries)

- **Tipos de serie nuevos:** cluster, rest-pause, drop y parcial. Se eligen por serie en el constructor (junto al número de serie) y la serie guarda solo los campos que ese tipo usa. Quedan junto a Top y Back-off del M2.
- **Valores por defecto (propuesta):** cluster 4+4+4 con 20 s de micro-descanso; rest-pause 8+3+2 con 20 s (la primera subserie va al fallo técnico); drop de 1 bajada con 20 % menos de carga; parciales: 5. El micro-descanso se puede ajustar de 5 a 60 s y cada bajada baja entre 5 y 50 %.
- **Topes de seguridad:** máximo **2 bajadas por ejercicio** (suma de todas sus series), de **3 a 8 parciales** y subseries de 2 a 8 en cada serie. El constructor los hace cumplir y el panel de volumen avisa si un respaldo importado los supera. Cada tipo muestra el aviso de no usarlo con cargas máximas. Con objetivo de rehabilitación, el panel recomienda evitarlos.
- **Conteo de volumen (ratificado de la sección 2):** cluster, rest-pause, drop y parcial cuentan como **una** serie. Las bajadas y los parciales no suman series; se muestran aparte en el panel y en el resumen del registro. El volumen de carga (peso × repeticiones) usa la serie principal y todas las subseries de un cluster o rest-pause, pero no las bajadas.
- **Máximo estimado y récords:** en cluster y rest-pause se calculan con las repeticiones de la **primera subserie**, no con el total, para no inflar el 1RM.
- **Registro:** las subseries tienen su propia casilla y arrancan el micro-descanso con el temporizador existente (etiquetado "Micro-descanso"); las repeticiones totales de la serie se suman solas. En las bajadas, la carga de cada una se sugiere sola (cada una baja el porcentaje respecto a la anterior) y se puede cambiar. Los parciales tienen tope de 8.
- **Superseries:** pares de ejercicios consecutivos (A1/A2, B1/B2…) que se crean con "Superserie con el siguiente". En el registro, al hacer una serie de A1 no arranca el descanso; al hacer la de A2 arranca el mayor de los descansos de los dos. Si se reordenan y quedan separados, el vínculo se limpia solo. El emparejamiento automático de antagonistas llega con el generador v2 (M4).
- **Datos nuevos (opcionales):** `targetSets[].subsets`, `intraRestSec`, `drops`, `dropPct`, `partials`; en el registro `subsets` (con repeticiones y hecho), `drops` (peso y repeticiones) y `partials`; en la rutina `exercises[].supersetId`. Un respaldo anterior se importa sin cambios.
- **PDF e historial:** muestran el tipo de serie, las subseries (por ejemplo 6+2+2+2), las bajadas, los parciales y la etiqueta de superserie.

---

## 10. Decisiones del sprint M4 (generador de plantillas v2)

- **Orden de la sesión:** compuestos (primero los de la zona con énfasis, luego los de músculos grandes) → aislamiento de la zona con énfasis → resto del aislamiento → abdomen, oblicuos y antebrazo al final. La pliometría y la velocidad irán antes de todo cuando lleguen en M5.
- **Presupuesto de volumen:** el nivel del cliente (o el elegido en el asistente) fija el rango semanal de cada músculo (`ReferenceData.LEVEL_TARGETS`). Si un músculo queda por debajo se suben series hacia un valor objetivo; si pasa del tope del rango o del máximo recuperable, se bajan. Los músculos con énfasis no se tocan. Los grandes se miden en series efectivas y los pequeños en directas, igual que el panel de volumen. Cada sesión mantiene un máximo de 8 series directas por músculo.
- **Dónde cae el objetivo dentro del rango (propuesta):** pérdida de grasa 30 %, ganancia muscular 70 %, rendimiento deportivo 40 %, salud general y rehabilitación en el límite inferior, sin objetivo 50 % (`ReferenceData.VOLUME_GOAL_FACTOR`).
- **Presupuesto de tiempo:** duración = 8 min de calentamiento + por serie 45 s de ejecución y el descanso del ejercicio. En una superserie el descanso cuenta una vez por par. Si una sesión pasa del límite del cliente se recorta, en este orden: (1) series de aislamiento de menor prioridad, hasta dejarlas en 2; (2) ejercicios de aislamiento de menor prioridad que el músculo siga trabajando en otro día (o que sean prescindibles: abdomen, oblicuos, antebrazo, trapecio, pantorrillas); (3) series de compuestos, hasta dejarlos en 3; (4) como último recurso, el aislamiento que quede. **Nunca se quita un compuesto principal.** Los músculos con énfasis se recortan al final. Si aun así no cabe, la vista previa lo avisa.
- **Criterio de la "tolerancia de ±10 %":** una sesión pasa la prueba si dura como máximo el límite más 10 %. Las que duran menos del límite no se alargan.
- **Superseries antagonistas:** opción del asistente (marcada por defecto en pérdida de grasa). Junta pecho con espalda, cuádriceps con isquiotibiales y bíceps con tríceps, siempre compuesto con compuesto y aislamiento con aislamiento. Quedan como superseries (A1/A2) en el constructor.
- **Prioridades de ejercicios (de 2 a 6):** principiante primero, poleas y máquinas primero, compuestos libres primero (fuerza), seguridad articular, variedad máxima y "los que el cliente ya domina" (según su historial; sin historial funciona como principiante primero). A un cliente de nivel principiante no se le asignan ejercicios avanzados si hay alternativa.
- **Variantes con semilla:** "Otra variante" cambia la semilla. Con la misma entrada y la misma semilla el resultado es siempre idéntico; con otra semilla se baraja entre los ejercicios equivalentes. Cambiar cualquier ajuste vuelve a la variante base.
- **Explicación por ejercicio:** cada ejercicio de la vista previa trae un "¿Por qué este?" con el rol del ejercicio, el criterio de prioridad aplicado, si se rotó para no repetirlo y si hubo que relajar el tipo por falta de equipo. No se guarda en la rutina.
- **Comprobado (matriz de aceptación):** 7 plantillas × 5 objetivos × 3 equipos × 3 niveles × 4 límites de tiempo (sin límite, 45, 60 y 90 min) = 1,260 planes. Ninguno tiene avisos rojos de volumen, ninguna sesión pasa del límite más 10 %, ningún ejercicio excluido aparece y repetir la misma entrada da el mismo resultado.
