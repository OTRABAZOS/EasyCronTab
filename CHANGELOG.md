# Changelog — EasyCronTab (rama v4, uso local)

## [Sin publicar] — 2026-12-04

### Añadido
- Nombre/título opcional por tarea, en crear y editar; se muestra en «Todas las tareas», «Lanzamientos», «Calendario» e «Inicio». Sin nombre se mantiene el título autogenerado (PR #8).
- Copia de seguridad del crontab antes de cada guardado, en `~/.config/easycrontab/backups` (últimas 30). Si la copia falla no se guarda. API: `GET /api/backups`, `GET /api/backups/:name`, `POST /api/backups/restore` (PR #9).

### Cambiado
- Los títulos se guardan como `# título: …` encima de la tarea (mismo formato que `main`). Se sigue leyendo el formato anterior `# easycrontab:name=…`.

### Corregido
- Al guardar ya no se pierden los comentarios escritos a mano, las variables (`MAILTO=`, `PATH=`…) ni el pie del crontab.

## [1.2.0]
- Estado previo a estos cambios (ver historial de git).
