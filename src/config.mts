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

const maxPort = 65535;
const logSchema = z.object({
    dir: z.string().trim().min(1),
    file: z.string().trim().min(1),
    level: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']),
    pretty: z.boolean(),
});

const dbSchema = z.object({
    host: z.string().trim().min(1),
    port: z.number().int().min(1).max(maxPort),
    user: z.string().trim().min(1),
    database: z.string().trim().min(1),
    cert: z.string().trim().min(1),
    admin: z.string().trim().min(1),
    populate: z.boolean(),
});

const keycloakSchema = z.object({
    host: z.string().trim().min(1),
    port: z.number().int().min(1).max(maxPort),
    realm: z.string().trim().min(1),
    client_id: z.string().trim().min(1),
    issuer: z.url(),
    audience: z.string().trim().min(1),
    cert: z.string().trim().min(1),
});

const mailSchema = z.object({
    enabled: z.boolean().default(false),
    host: z.string().trim().min(1).default('127.0.0.1'),
    port: z.number().int().min(1).max(maxPort).default(1025),
    from: z.email().default('hono@example.test'),
    to: z.email().default('office@example.test'),
});

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
});

const configSchema = z.object({
    db: dbSchema,
    keycloak: keycloakSchema,
    log: logSchema,
    mail: mailSchema.prefault({}),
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
    nodeEnv: z.infer<typeof envSchema>['NODE_ENV'];
    port: number;
    allowHTTP1: boolean;
    key: string;
    cert: string;
    log: z.infer<typeof logSchema>;
    db: z.infer<typeof dbSchema>;
    mail: z.infer<typeof mailSchema>;
    keycloak: {
        url: string;
        realm: string;
        clientId: string;
        issuer: string;
        audience: string;
        cert: string;
    };
};

export const loadConfig = (path = resolve(import.meta.dirname, '../config.toml')): ServerConfig => {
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
