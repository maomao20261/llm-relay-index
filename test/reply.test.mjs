import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inspect, format } from '../reply.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const response = (message, finish_reason) => JSON.stringify({ choices: [{ message, finish_reason }] });
const event = (delta, finish_reason = null) =>
  `data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
const done = 'data: [DONE]\n\n';

for (const [kind, message, finish] of [
  ['TEXT', { content: '抱歉，我不能在周六到岗。' }, 'stop'],
  ['REFUSAL', { content: null, refusal: 'declined' }, 'stop'],
  ['REASONING', { reasoning_content: 'work', content: '' }, 'stop'],
  ['EMPTY', { content: ' \t\n' }, 'stop'],
  ['TRUNCATED', { reasoning_content: 'work' }, 'length'],
  ['FILTERED', { content: null }, 'content_filter'],
  ['TOOL', { tool_calls: [{ id: 'example' }] }, 'stop'],
  ['TOOL', { content: null }, 'tool_calls'],
  ['TOOL', {}, 'function_call'],
  ['INTERRUPTED', {}, 'aborted'],
  ['INTERRUPTED', {}, 'insufficient_system_resource'],
  ['UNKNOWN', { content: [] }, 'stop'],
  ['INCOMPLETE', { content: 'partial' }, null],
]) {
  test(`${finish} => ${kind}`, () => assert.equal(inspect(response(message, finish)).kind, kind));
}

test('both README examples match the actual output in each language', () => {
  for (const file of ['examples/blank.json', 'examples/cut.sse']) {
    const report = inspect(read(file));
    assert.ok(read('README.md').includes(format(report)));
    assert.ok(read('README.en.md').includes(format(report, true)));
  }
});

test('SSE role, text, empty delta, usage and CRLF with keepalive', () => {
  const body = ': ping\n\n' + event({ role: 'assistant' }) + event({ content: 'hi' })
    + event({}, 'stop') + 'data: {"choices":[],"usage":{}}\n\n' + done;
  assert.deepEqual(inspect(body.replaceAll('\n', '\r\n')), { kind: 'TEXT', text: true, finish: 'stop' });
});

test('SSE ignores other choices and handles multiline data', () => {
  const body = 'data: {"choices":[{"index":1,"delta":{"content":"ignore"}},\n'
    + 'data: {"index":0,"delta":{},"finish_reason":"stop"}]}\n\n' + done;
  assert.equal(inspect(body).kind, 'EMPTY');
});

test('missing stream markers are not classified as a refusal', () => {
  assert.equal(inspect(event({ content: 'hi' }, 'stop')).kind, 'INCOMPLETE');
  assert.equal(inspect(event({ content: 'hi' }) + done).kind, 'INCOMPLETE');
  assert.equal(inspect(event({}, 'stop') + 'data: null').kind, 'UNKNOWN');
});

test('other protocols, API errors and unexpected finish reasons are separate', () => {
  assert.equal(inspect('{"output":[]}').kind, 'UNKNOWN');
  assert.equal(inspect('data: {"error":{"message":"example"}}\n\n').kind, 'ERROR');
  const result = inspect(response({ content: 'hidden' }, 'hidden'));
  assert.equal(result.kind, 'UNKNOWN');
  assert.doesNotMatch(format(result), /hidden/);
});

test('CLI reads stdin and never echoes input, even on a parse error', () => {
  const cli = fileURLToPath(new URL('../reply.mjs', import.meta.url));
  for (const [input, status] of [[response({ content: 'PRIVATE' }, 'stop'), 0], ['{"error":"PRIVATE"}', 1], ['PRIVATE', 2]]) {
    const run = spawnSync(process.execPath, [cli, '--en', '-'], { input, encoding: 'utf8' });
    assert.equal(run.status, status);
    assert.doesNotMatch(run.stdout + run.stderr, /PRIVATE/);
  }
});
