# SLO Volleyball Tournament 2027 · Season 3

Plan de trabajo en orden de ejecución. La vista pública utiliza datos de demostración. Cada casilla indica una entrega verificada en el ámbito señalado.

## 1. Fase regular y clasificación

- [x] Formato confirmado por la organización. Seis equipos, cinco jornadas, un set por partido. Avanzan cuatro. Semifinales 1.º contra 4.º y 2.º contra 3.º.
- [x] Standings de la demo. Calcular partidos, victorias, derrotas y diferencia con los marcadores finales. Mostrar la zona provisional de playoffs, el partido en vivo únicamente mientras se juega y el criterio de desempate.
- [ ] Cerrar el reglamento de empates tras igualdad en victorias y diferencia global. Probar empates simples, triples y en la línea del cuarto lugar.
- [ ] Unificar resultados, perfiles, previas y tabla en una misma fuente. Recalcular al cerrar, corregir o reabrir un partido.
- [x] Simular el cierre de MD4 y la apertura de MD5 con `?scenario=md5`. Los dos partidos simulados solo aportan marcadores.
- [ ] Activar la siguiente jornada cuando se confirmen todos los resultados de la anterior. MD1 se activa desde el inicio. Mantener el arte de victoria hasta el día de la siguiente jornada.
- [x] Demo de jornadas 4 y 5. Calcular clasificación matemática y eliminación con todos los partidos restantes. Distinguir puesto provisional, cupo asegurado y eliminación. Mostrar qué necesita cada equipo en la previa. Validar que un resultado parcial nunca selle un cupo.

## 2. Playoffs

- [x] Navegación táctil entre jornadas, semifinales, tercer puesto y final con cruces provisionales.
- [x] Demo visual con `?scenario=playoffs&view=matches&md=6`. Las previas usan escudos y texturas. Solo al iniciar el partido aparecen las mascotas enfrentadas. Los cruces y horarios son ilustrativos.

- [x] Recuperar el formato de fase regular en previa, directo y resultado. Mantener global y parciales visibles, últimos cinco puntos en vivo, estadísticas, líderes y destacado en la demo. Récords pendientes en el bloque 3.
- [x] Al terminar la gran final, sustituir la corona por el fondo propio del campeón en tonos dorados y una estela dorada. Conservar los colores de la mascota, el rival y el centro negro. Aplicar al ganador de cualquiera de los dos lados. Versión CSS de demostración.
- Referencia opcional guardada para revisión futura en la biblioteca del proyecto, `Roaring Red Dragon Final Scoreboard.png`. La pose del dragón rugiendo en tres cuartos queda pendiente de aprobación.

- [x] Generar el cuadro de la demo interactivo al confirmar las 15 finales de la fase regular y resolver empates. Mantener la clasificación regular separada de playoffs.
- [x] Eliminatorias al mejor de tres. Demo con parciales visibles, estadísticas simuladas por equipo y jugador, destacado y fondo dorado exclusivo del campeón.
- [x] Formato provisional. Semifinales y bronce a 15, 15 y 10. Final a 25, 25 y 15. El tope de fase regular queda fuera de playoffs.
- [x] Conectar el avance de ganadores y perdedores en la demo. Probar con `?scenario=playoffs&view=matches&md=9&result=all&upset=sf2`.
- [x] Presentación del campeón y podio en Home tras los cuatro resultados de playoffs de la demo.
- [x] Top 3 con empates y récords de partido de playoffs por grupo en Home. Las marcas simuladas se comparan con el archivo sin modificarlo.

## 3. Cierre e historial

- [ ] MVP por categoría, líderes definitivos y récords superados. Avisos de récords solo para estudiantes.
- [ ] Revisar Honors y Records. Evitar duplicidad entre Students y All Players. Asignar podio por equipo y temporada en Team history.
- [ ] Archivar Season 3 y verificar perfiles, históricos y filtros.

## 4. Operación y datos reales

- [ ] Firebase, permisos por rol y panel administrativo. Separar demo de producción.
- [ ] Captura en vivo de puntos y estadísticas, corrección, anulación e historial de cambios.
- [ ] Sincronización entre dispositivos, recuperación sin conexión y prevención de duplicados.

## 5. Lanzamiento

- [ ] Cerrar la intro animada y optimizar imágenes, carga inicial y transiciones.
- [ ] Ensayar torneo completo con anotador y espectadores, incluyendo correcciones y pérdida de conexión.
- [ ] Validar en Safari de iPhone y tablets reales en ambas orientaciones.
- [ ] Revisar datos y permisos, retirar datos de prueba de producción y verificar publicación.

- [ ] Confirmar el tope provisional de 27 para fase regular. Simulación a 25, ventaja de dos hasta 26–26, punto decisivo en 27. La demo no aplica este límite al anotador real.
