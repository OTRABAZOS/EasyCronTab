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
