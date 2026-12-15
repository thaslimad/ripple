import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import { once } from 'node:events';
import type { Socket } from 'node:net';
import type { Express } from 'express';
// Feed actual HTTP message objects to Express without binding a local port.
export async function dispatch(app: Express, path: string, body?: object) {
    const data = body ? JSON.stringify(body) : '';
    const chunks: Buffer[] = [];
    const wire = new Duplex({
        read() { },
        write(chunk, _encoding, done) { chunks.push(Buffer.from(chunk)); done(); }
    }) as Socket;
    const req = new IncomingMessage(wire);
    req.url = '/api/v1' + path;
    req.method = body ? 'POST' : 'GET';
    req.headers = { host: 'localhost', 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(data)) };
    const res = new ServerResponse(req);
    res.assignSocket(wire);
    const finished = once(res, 'finish');
    app(req, res);
    if (data)
        req.push(data);
    req.complete = true;
    req.push(null);
    await finished;
    const text = Buffer.concat(chunks).toString().split('\r\n\r\n').slice(1).join('\r\n\r\n');
    wire.destroy();
    return { status: res.statusCode, json: async () => JSON.parse(text) };
}
