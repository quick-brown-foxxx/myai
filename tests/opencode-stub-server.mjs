import http from 'node:http';

/**
 * Minimal OpenAI-compatible chat-completions stub.
 *
 * The model answer echoes which myai marker it saw in the request, so a test can
 * prove a plugin injected a system/context part without a real model.
 */
export const startStubProvider = async () => {
  const requests = [];

  const server = http.createServer((req, res) => {
    if (req.method !== 'POST') {
      res.writeHead(404);
      res.end();
      return;
    }

    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 10 * 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      let payload = {};
      try {
        payload = JSON.parse(body);
      } catch {
        payload = {};
      }
      requests.push(payload);

      const seen = JSON.stringify(payload);
      const content = seen.includes('You have the myai skill set.')
        ? 'MYAI_SKILLS_BOOTSTRAP'
        : seen.includes('MYAI_GPT5_STYLE_HELPER')
          ? 'MYAI_GPT5_STYLE_HELPER'
          : 'NONE';

      if (payload.stream) {
        res.writeHead(200, { 'Content-Type': 'text/event-stream' });
        const base = { id: 'stub', object: 'chat.completion.chunk', created: 0, model: payload.model };
        res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content } }] })}\n\n`);
        res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        id: 'stub',
        object: 'chat.completion',
        created: 0,
        model: payload.model,
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }));
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    url: `http://127.0.0.1:${port}/v1`,
    requests,
    requestText: () => JSON.stringify(requests),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};
