// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

// Docker's health check. The hardened image has no shell or curl, so Node asks
// the readiness endpoint. Exit code 0 means ready, 1 means not ready.

import { config } from '../config.mts';
import { connect } from 'node:http2';
import process from 'node:process';
import { readFileSync } from 'node:fs';

// Trust the server's own certificate instead of turning off TLS checks.
const session = connect(`https://localhost:${config.port}`, { ca: readFileSync(config.cert) });
const request = session.request({ ':path': '/health/readiness' });

process.exitCode = 1;
request.on('response', (headers) => {
    if (headers[':status'] === 200) {
        process.exitCode = 0;
    }
    session.destroy();
});
// For example, the server is not running yet.
request.on('error', () => session.destroy());
session.on('error', () => session.destroy());
request.end();
