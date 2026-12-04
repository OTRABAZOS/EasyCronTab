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

// Prefijo del comentario que EasyCronTab usa para guardar el nombre/título de una tarea.
// Formato: una línea de comentario justo encima de la línea del cron:
//   # easycrontab:name=Mi título
// Editar el crontab a mano no rompe nada: las tareas sin este comentario siguen funcionando.
const NAME_COMMENT_RE = /^#\s*easycrontab:name=(.*)$/;

/**
 * Parsea las líneas del crontab en entradas con schedule, comando y (si lo tiene) nombre.
 * Cada línea válida (5 campos de tiempo + comando, o @atajo + comando) se devuelve como objeto.
 * Si justo encima hay un comentario `# easycrontab:name=...`, su valor se asigna como `name`.
 * @param {string} crontabContent
 * @returns {Array<{ schedule: string, command: string, line: string, name: string }>}
 */
function parseCrontabLines(crontabContent) {
  if (!crontabContent || !crontabContent.trim()) return [];
  const lines = crontabContent.split('\n');
  const result = [];
  let pendingName = '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { pendingName = ''; continue; }
    if (trimmed.startsWith('#')) {
      const m = trimmed.match(NAME_COMMENT_RE);
      // Solo el comentario de nombre queda "pendiente" para la siguiente línea de cron;
      // cualquier otro comentario descarta el nombre pendiente.
      pendingName = m ? m[1].trim() : '';
      continue;
    }
    const parts = trimmed.split(/\s+/);
    let entry = null;
    if (parts.length >= 2 && parts[0].startsWith('@')) {
      entry = { schedule: parts[0], command: parts.slice(1).join(' '), line: trimmed, name: pendingName };
    } else if (parts.length >= 6) {
      entry = { schedule: parts.slice(0, 5).join(' '), command: parts.slice(5).join(' '), line: trimmed, name: pendingName };
    }
    if (entry) result.push(entry);
    pendingName = '';
  }
  return result;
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
  return clean ? '# easycrontab:name=' + clean : '';
}

module.exports = {
  readCrontab,
  writeCrontab,
  parseCrontabLines,
  sanitizeTaskName,
  nameCommentLine
};
