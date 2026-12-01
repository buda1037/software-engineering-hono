// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parse } from 'smol-toml';
import { z } from 'zod';

const configSchema = z.object({
    server: z.object({
        port: z.number().int().min(1).max(65535),
        allow_http1: z.boolean(),
    }),
    tls: z.object({
        key: z.string().trim().min(1),
        certificate: z.string().trim().min(1),
    }),
});

export function loadConfig(path = resolve(import.meta.dirname, '../config.toml')) {
    try {
        const { server, tls } = configSchema.parse(parse(readFileSync(path, 'utf8')));
        const directory = dirname(path);

        return {
            port: server.port,
            allowHTTP1: server.allow_http1,
            key: resolve(directory, tls.key),
            cert: resolve(directory, tls.certificate),
        };
    } catch (error) {
        const reason =
            error instanceof z.ZodError
                ? error.issues
                      .map((issue) => issue.path.join('.') + ': ' + issue.message)
                      .join('; ')
                : error instanceof Error
                  ? error.message
                  : String(error);

        throw new Error('Cannot load server configuration ' + path + ': ' + reason, {
            cause: error,
        });
    }
}
