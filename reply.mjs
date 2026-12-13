import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const messages = {
  EMPTY: ['没有可见正文，先检查输出格式。', 'No visible text. Check the requested format.'],
  TRUNCATED: ['达到长度限制，核对输出预算和上下文。', 'Check the output budget and context length.'],
  TOOL: ['有工具调用信号，请检查客户端处理记录。', 'Check how the client handled the tool call.'],
  FILTERED: ['接口报告内容过滤。', 'The API reported content filtering.'],
  REFUSAL: ['存在明确的拒答字段。', 'The response includes an explicit refusal field.'],
  INTERRUPTED: ['接口报告生成中断或资源不足。', 'The API reported interrupted generation or insufficient resources.'],
  INCOMPLETE: ['缺少结束原因或流结束标记，检查采集是否完整。', 'Missing finish reason or stream terminator. Check the capture.'],
  REASONING: ['只有推理字段，没有可见正文。', 'Reasoning was present without visible text.'],
  TEXT: ['有正文，请对照原题判断。', 'Compare the text with the original request.'],
  ERROR: ['回包包含错误，请在本地查看详情。', 'API error. Inspect the details locally.'],
  UNKNOWN: ['格式或结束原因不受支持。', 'Unrecognized format or finish reason.'],
};

const endings = new Map([
  ['stop', null], ['length', 'TRUNCATED'], ['content_filter', 'FILTERED'],
  ['tool_calls', 'TOOL'], ['function_call', 'TOOL'],
  ['aborted', 'INTERRUPTED'], ['insufficient_system_resource', 'INTERRUPTED'],
]);

const nonblank = value => typeof value === 'string' && /\S/u.test(value);
const DONE = Symbol('DONE');

function* events(body) {
  for (const block of body.replace(/\r\n?/g, '\n').split(/\n\n+/)) {
    const data = block.split('\n').filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).replace(/^ /, '')).join('\n').trim();
    if (!data) continue;
    if (data === '[DONE]') {
      yield DONE;
      return;
    }
    yield JSON.parse(data);
  }
}

export function inspect(raw) {
  const body = raw.trim();
  const stream = /^(?:data:|event:|:|id:|retry:)/.test(body);
  let done = !stream, seen = false, text = false, reasoning = false, tool = false, refusal = false;
  let finish = null;
  // Never echo free-form API values, even in error messages.
  const result = kind => ({ kind, text, finish: endings.has(finish) ? finish : '-' });
  const frames = stream ? events(body) : [JSON.parse(body)];
  for (const frame of frames) {
    if (frame === DONE) { done = true; break; }
    if (frame?.error != null) return result('ERROR');
    if (!Array.isArray(frame?.choices)) return result('UNKNOWN');
    const choice = frame.choices.find((c, i) => (c?.index ?? i) === 0);
    if (!choice) continue; // Usage-only events and other choices are not the answer.
    const part = stream ? choice.delta : choice.message;
    if (!part || typeof part !== 'object' || Array.isArray(part)) return result('UNKNOWN');
    if (part.content != null && typeof part.content !== 'string') return result('UNKNOWN');
    seen = true;
    text ||= nonblank(part.content);
    reasoning ||= nonblank(part.reasoning_content);
    refusal ||= nonblank(part.refusal);
    tool ||= (Array.isArray(part.tool_calls) && part.tool_calls.length > 0) || !!part.function_call;
    finish = choice.finish_reason ?? finish;
  }
  if (!seen) return result('UNKNOWN');
  if (!done || finish == null) return result('INCOMPLETE');
  if (!endings.has(finish)) return result('UNKNOWN');
  if (finish !== 'stop') return result(endings.get(finish));
  if (refusal) return result('REFUSAL');
  if (tool) return result('TOOL');
  if (text) return result('TEXT');
  return result(reasoning ? 'REASONING' : 'EMPTY');
}

export function format({ kind, text, finish }, english = false) {
  return `${kind.padEnd(11)}finish=${finish.padEnd(8)}text=${text ? 'yes' : 'no '}  ${messages[kind][Number(english)]}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const english = args[0] === '--en';
  if (english) args.shift();
  if (args.length !== 1 || args[0] === '--help') {
    console.log('node reply.mjs [--en] <reply.json | reply.sse | ->');
    if (args.length !== 1) process.exitCode = 2;
  } else {
    try {
      const report = inspect(readFileSync(args[0] === '-' ? 0 : args[0], 'utf8'));
      console.log(format(report, english));
      if (['ERROR', 'UNKNOWN', 'INCOMPLETE'].includes(report.kind)) process.exitCode = 1;
    } catch {
      console.error(english ? 'Cannot read or parse input. Check the file and encoding.' : '无法读取或解析输入，请检查文件和编码。');
      process.exitCode = 2;
    }
  }
}
