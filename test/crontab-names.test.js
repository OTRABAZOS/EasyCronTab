const test = require('node:test');
const assert = require('node:assert');
const { parseCrontabLines, parseCrontabBlocks, nameCommentLine, taskKey } = require('../lib/crontab');

const SAMPLE = [
  'MAILTO=oscar@example.com',
  '# título: Aviso a Gerard',
  '0 13 * * * /x/aviso_gerard.py mediodia --enviar >> /l/a.log 2>&1',
  '# GrowthOS: comentario escrito a mano',
  '41 10-19 * * 1-5 cd /g && node estado.js',
  '',
  '# easycrontab:name=Formato antiguo (PR #8)',
  '@hourly /x/repaso.sh',
  '# nota final'
].join('\n') + '\n';

test('lee título nuevo, formato antiguo y no confunde comentarios ajenos', () => {
  const t = parseCrontabLines(SAMPLE);
  assert.deepStrictEqual(t.map(x => x.name), ['Aviso a Gerard', '', 'Formato antiguo (PR #8)']);
  assert.strictEqual(t[2].schedule, '@hourly');
});

test('MAILTO= no se toma por tarea y se conserva como línea previa', () => {
  const { entries, trailer } = parseCrontabBlocks(SAMPLE);
  assert.strictEqual(entries.length, 3);
  assert.deepStrictEqual(entries[0].preceding, ['MAILTO=oscar@example.com']);
  assert.deepStrictEqual(entries[1].preceding, ['# GrowthOS: comentario escrito a mano']);
  assert.deepStrictEqual(trailer, ['# nota final']);
});

test('nameCommentLine escribe el formato de main y sanea saltos de línea', () => {
  assert.strictEqual(nameCommentLine('Mi\ntarea '), '# título: Mi tarea');
  assert.strictEqual(nameCommentLine('   '), '');
});

test('taskKey ignora diferencias de espacios', () => {
  assert.strictEqual(taskKey('0  9 * * 1', 'a   b'), taskKey('0 9 * * 1', 'a b'));
});

test('copias de seguridad: crea, reutiliza si es idéntica y lista', () => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  process.env.EASYCRONTAB_BACKUPS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ect-bk-'));
  const b = require('../lib/backups');
  const one = b.createBackup('0 9 * * 1 x\n');
  assert.ok(one.ok && !one.reused);
  assert.ok(b.createBackup('0 9 * * 1 x\n').reused);
  assert.ok(!b.createBackup('0 9 * * 2 x\n').reused);
  assert.strictEqual(b.listBackups().length, 2);
  assert.strictEqual(b.readBackup(one.name).content, '0 9 * * 1 x\n');
  assert.ok(!b.readBackup('../../etc/passwd').ok);
});
