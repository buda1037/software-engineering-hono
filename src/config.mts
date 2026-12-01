// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { dirname, resolve } from 'node:path';
import { parse } from 'smol-toml';
import { readFileSync } from 'node:fs';
import { z } from 'zod';

const maxPort = 65535;
const configSchema = z.object({
    server: z.object({
        port: z.number().int().min(1).max(maxPort),
        allow_http1: z.boolean(),
    }),
    tls: z.object({
        key: z.string().trim().min(1),
        certificate: z.string().trim().min(1),
    }),
});

type ServerConfig = {
    port: number;
    allowHTTP1: boolean;
    key: string;
    cert: string;
};

export const loadConfig = (path = resolve(import.meta.dirname, '../config.toml')): ServerConfig => {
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
        let reason = error instanceof Error ? error.message : String(error);
        if (error instanceof z.ZodError) {
            reason = error.issues
                .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
                .join('; ');
        }

        throw new Error(`Cannot load server configuration ${path}: ${reason}`, {
            cause: error,
        });
    }
};
