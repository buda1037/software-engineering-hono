// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { mkdirSync, rmSync, rmdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const directory = '.tls';
const key = join(directory, 'key.pem');
const certificate = join(directory, 'certificate.crt');

try {
    mkdirSync(directory, { mode: 0o700 });
} catch (error) {
    throw new Error(
        'Cannot create .tls. If it already exists, keep the existing certificate or move the directory first.',
        { cause: error },
    );
}

try {
    const { OPENSSL: openssl } = process.env;
    execFileSync(
        openssl ?? 'openssl',
        [
            'req',
            '-x509',
            '-newkey',
            'ec',
            '-pkeyopt',
            'ec_paramgen_curve:prime256v1',
            '-sha256',
            '-days',
            '365',
            '-noenc',
            '-subj',
            '/CN=localhost',
            '-addext',
            'subjectAltName=DNS:localhost,IP:127.0.0.1',
            '-keyout',
            key,
            '-out',
            certificate,
        ],
        { stdio: 'inherit' },
    );
} catch (error) {
    rmSync(key, { force: true });
    rmSync(certificate, { force: true });
    rmdirSync(directory);
    throw new Error(
        'Certificate generation failed. Install OpenSSL 3 or set OPENSSL to its executable path.',
        { cause: error },
    );
}

console.log('Created a local TLS key and certificate in .tls.');
