const { execSync, spawnSync } = require('child_process');

/**
 * Lee el crontab del usuario actual.
 * @returns {{ ok: boolean, content: string, error?: string }}
 */
function readCrontab() {
  try {
    const content = execSync('crontab -l', { encoding: 'utf8', maxBuffer: 1024 * 1024 });
    return { ok: true, content: content || '' };
  } catch (err) {
    if (err.status === 1 && err.stderr && /no crontab for/.test(err.stderr)) {
      return { ok: true, content: '' };
    }
    return { ok: false, content: '', error: err.message || String(err.stderr) };
  }
}

/**
 * Guarda el crontab del usuario (reemplaza todo el crontab).
 * @param {string} content - Contenido completo del crontab
 * @returns {{ ok: boolean, error?: string }}
 */
function writeCrontab(content) {
  try {
    const result = spawnSync('crontab', ['-'], {
      input: content || '',
      encoding: 'utf8',
      maxBuffer: 1024 * 1024
    });
    if (result.status !== 0) {
      return { ok: false, error: result.stderr || result.error?.message || 'Error al guardar crontab' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
}

// Comentario donde EasyCronTab guarda el título de una tarea, justo encima de su línea de cron:
//   # título: Mi título
// Es el MISMO formato que usa la rama main, para que los títulos sobrevivan a una futura unión.
// También se lee el formato anterior `# easycrontab:name=...` (PR #8), que ya no se escribe.
// Editar el crontab a mano no rompe nada: las tareas sin este comentario siguen funcionando.
const NAME_COMMENT_RE = /^#\s*(?:easycrontab:name=|t[ií]tulo\s*:\s*)(.*)$/i;

/**
 * Parsea el crontab en bloques conservando TODO lo que no es una tarea.
 * Cada entrada lleva en `preceding` las líneas crudas que la preceden desde la tarea anterior
 * (comentarios ajenos, líneas en blanco, variables de entorno tipo MAILTO=/PATH=...), excepto el
 * comentario de nombre de EasyCronTab, que se interpreta como `name` si está justo encima.
 * Lo que queda tras la última tarea va en `trailer`.
 * @param {string} crontabContent
 * @returns {{ entries: Array<{ schedule: string, command: string, line: string, name: string, preceding: string[] }>, trailer: string[] }}
 */
function parseCrontabBlocks(crontabContent) {
  const entries = [];
  if (!crontabContent || !crontabContent.trim()) return { entries, trailer: [] };
  const lines = crontabContent.split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  let pending = [];
  let pendingName = '';
  for (const raw of lines) {
    const line = raw.replace(/\r$/, '');
    const trimmed = line.trim();
    if (!trimmed) { pending.push(line); pendingName = ''; continue; }
    if (trimmed.startsWith('#')) {
      const m = trimmed.match(NAME_COMMENT_RE);
      if (m) { pendingName = m[1].trim(); }
      else { pending.push(line); pendingName = ''; }
      continue;
    }
    const parts = trimmed.split(/\s+/);
    let entry = null;
    if (parts.length >= 2 && parts[0].startsWith('@')) {
      entry = { schedule: parts[0], command: parts.slice(1).join(' '), line: trimmed };
    } else if (parts.length >= 6 && !/^[A-Za-z_][A-Za-z0-9_]*=/.test(parts[0])) {
      entry = { schedule: parts.slice(0, 5).join(' '), command: parts.slice(5).join(' '), line: trimmed };
    }
    if (entry) {
      entry.name = pendingName;
      entry.preceding = pending;
      entries.push(entry);
      pending = [];
    } else {
      // Línea que no es tarea (p. ej. MAILTO=..., PATH=...): se conserva tal cual.
      pending.push(line);
    }
    pendingName = '';
  }
  return { entries, trailer: pending };
}

/**
 * Parsea las líneas del crontab en entradas con schedule, comando y (si lo tiene) nombre.
 * @param {string} crontabContent
 * @returns {Array<{ schedule: string, command: string, line: string, name: string }>}
 */
function parseCrontabLines(crontabContent) {
  return parseCrontabBlocks(crontabContent).entries.map(e => ({
    schedule: e.schedule, command: e.command, line: e.line, name: e.name
  }));
}

/** Clave estable de una tarea (schedule + comando normalizado) para casar tareas al guardar. */
function taskKey(schedule, command) {
  return String(schedule || '').trim().split(/\s+/).join(' ') + '\n' + String(command || '').trim().split(/\s+/).join(' ');
}

/**
 * Normaliza un nombre/título de tarea para guardarlo en una sola línea de comentario.
 * Elimina saltos de línea (que romperían el crontab) y espacios sobrantes.
 * @param {string} name
 * @returns {string}
 */
function sanitizeTaskName(name) {
  if (!name || typeof name !== 'string') return '';
  return name.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Devuelve la línea de comentario que guarda el nombre de una tarea, o '' si no hay nombre.
 * @param {string} name
 * @returns {string}
 */
function nameCommentLine(name) {
  const clean = sanitizeTaskName(name);
  return clean ? '# título: ' + clean : '';
}

module.exports = {
  readCrontab,
  writeCrontab,
  parseCrontabLines,
  parseCrontabBlocks,
  taskKey,
  sanitizeTaskName,
  nameCommentLine
};
