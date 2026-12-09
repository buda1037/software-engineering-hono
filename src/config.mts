// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { dirname, resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'smol-toml';
import process from 'node:process';
import { z } from 'zod';

// Variables that are already set win over the local .env file.
const envFile = new URL('../.env', import.meta.url);
if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

const text = z.string().trim().min(1);
const port = z.number().int().min(1).max(65535);

// The sections of config.toml
const configSchema = z.object({
    server: z.object({ port, allow_http1: z.boolean() }),
    tls: z.object({ key: text, certificate: text }),
    log: z.object({
        dir: text,
        file: text,
        level: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']),
        pretty: z.boolean(),
    }),
    db: z.object({
        host: text,
        port,
        user: text,
        database: text,
        cert: text,
        admin: text,
        populate: z.boolean(),
    }),
    keycloak: z.object({
        host: text,
        port,
        realm: text,
        client_id: text,
        issuer: z.url(),
        audience: text,
        cert: text,
    }),
    mail: z
        .object({
            enabled: z.boolean().default(false),
            host: text.default('127.0.0.1'),
            port: port.default(1025),
            from: z.email().default('hono@example.test'),
            to: z.email().default('office@example.test'),
        })
        .prefault({}),
});

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
});

export const loadConfig = (path = resolve(import.meta.dirname, '../config.toml')) => {
    try {
        const { server, tls, log, db, keycloak, mail } = configSchema.parse(
            parse(readFileSync(path, 'utf8')),
        );
        const { NODE_ENV: nodeEnv } = envSchema.parse(process.env);
        const directory = dirname(path);

        return {
            nodeEnv,
            mail,
            port: server.port,
            allowHTTP1: server.allow_http1,
            key: resolve(directory, tls.key),
            cert: resolve(directory, tls.certificate),
            log: { ...log, dir: resolve(directory, log.dir) },
            db: { ...db, cert: resolve(directory, db.cert) },
            keycloak: {
                url: `https://${keycloak.host}:${keycloak.port}`,
                realm: keycloak.realm,
                clientId: keycloak.client_id,
                issuer: keycloak.issuer,
                audience: keycloak.audience,
                cert: resolve(directory, keycloak.cert),
            },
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

export const config = loadConfig();
