import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpServer, PACKAGE_VERSION } from './server';
import { MCP_PACKAGE } from './brand';
import { mcpProtectedResource, wwwAuthenticate } from './auth-metadata';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MiB

export interface HttpOptions {
  host: string;
  port: number;
  readOnly: boolean;
  authToken?: string;
}

class HttpBodyError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

function isLocalOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]'
    );
  } catch {
    return false;
  }
}

function isAllowedOrigin(req: IncomingMessage, options: HttpOptions): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (options.readOnly) return true;
  return isLocalOrigin(origin);
}

function setCors(req: IncomingMessage, res: ServerResponse, options: HttpOptions): void {
  if (options.readOnly) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else {
    const origin = req.headers.origin;
    if (origin && isLocalOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version'
  );
}

function unauthorized(
  req: IncomingMessage,
  res: ServerResponse,
  options: HttpOptions,
  resourceMetadataUrl: string
): void {
  setCors(req, res, options);
  res.writeHead(401, {
    'Content-Type': 'application/json',
    'WWW-Authenticate': wwwAuthenticate(resourceMetadataUrl),
  });
  res.end(JSON.stringify({ error: 'Unauthorized' }));
}

function checkAuth(req: IncomingMessage, token?: string): boolean {
  if (!token) return true;
  const header = req.headers.authorization;
  if (typeof header !== 'string') return false;
  const actual = createHash('sha256').update(header).digest();
  const expected = createHash('sha256').update(`Bearer ${token}`).digest();
  return timingSafeEqual(actual, expected);
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BODY_BYTES) {
      throw new HttpBodyError(413, 'Request body too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpBodyError(400, 'Invalid JSON body');
  }
}

/**
 * Streamable HTTP MCP. ChatGPT / Gemini chat apps need a public HTTPS URL
 * pointing at `/mcp`. Mutating tools only work when this process can see
 * the consumer project (local `--http`, not a remote catalog host).
 */
export function startHttpServer(options: HttpOptions): ReturnType<typeof createServer> {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

      if (req.method === 'OPTIONS') {
        if (!isAllowedOrigin(req, options)) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Forbidden origin' }));
          return;
        }
        setCors(req, res, options);
        res.writeHead(204);
        res.end();
        return;
      }

      if (url.pathname === '/' && req.method === 'GET') {
        setCors(req, res, options);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            ok: true,
            name: MCP_PACKAGE,
            version: PACKAGE_VERSION,
            transport: 'streamable-http',
            mcp: '/mcp',
            mutating: !options.readOnly,
          })
        );
        return;
      }

      if (url.pathname === '/.well-known/oauth-protected-resource' && req.method === 'GET') {
        setCors(req, res, options);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify(
            mcpProtectedResource(new URL('/mcp', url.origin).href, Boolean(options.authToken))
          )
        );
        return;
      }

      if (url.pathname !== '/mcp') {
        setCors(req, res, options);
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found. MCP is POST/GET /mcp.' }));
        return;
      }

      if (!isAllowedOrigin(req, options)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden origin' }));
        return;
      }

      if (!checkAuth(req, options.authToken)) {
        unauthorized(req, res, options, new URL('/.well-known/oauth-protected-resource', url.origin).href);
        return;
      }

      setCors(req, res, options);
      const parsedBody = req.method === 'POST' ? await readBody(req) : undefined;
      const mcp = createMcpServer({ mutating: !options.readOnly });
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });
      res.on('close', () => {
        void transport.close();
        void mcp.close();
      });
      await mcp.connect(transport);
      await transport.handleRequest(req, res, parsedBody);
    } catch (err) {
      if (err instanceof HttpBodyError) {
        if (!res.headersSent) {
          res.writeHead(err.status, { 'Content-Type': 'application/json' });
        }
        if (!res.writableEnded) {
          res.end(JSON.stringify({ error: err.message }));
        }
        return;
      }
      console.error(`${MCP_PACKAGE} HTTP error:`, err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
      }
      if (!res.writableEnded) {
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
      }
    }
  });

  server.listen(options.port, options.host, () => {
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : options.port;
    console.error(
      `${MCP_PACKAGE} v${PACKAGE_VERSION} Streamable HTTP on http://${options.host}:${port}/mcp` +
        (options.readOnly ? ' (read-only catalog)' : '')
    );
  });
  return server;
}
