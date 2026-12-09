// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { config } from '../config.mts';
import { getLogger } from '../logger/logger.mts';
import process from 'node:process';
import { z } from 'zod';

const { url, realm, clientId } = config.keycloak;
const tokenUrl = `${url}/realms/${realm}/protocol/openid-connect/token`;
const timeoutMs = 5000;
const logger = getLogger('keycloak');

// The token response from Keycloak, passed on unchanged
const tokenResponseSchema = z.looseObject({ access_token: z.string().min(1) });
export type TokenResponse = z.infer<typeof tokenResponseSchema>;

// Only Keycloak's error code is logged, because it never contains secrets.
const errorResponseSchema = z.object({ error: z.string() });

// Never log the request body: it contains the password and the client secret.
export const requestToken = async (username: string, password: string): Promise<TokenResponse> => {
    const body = new URLSearchParams({
        grant_type: 'password',
        client_id: clientId,
        client_secret: process.env['CLIENT_SECRET'] ?? '',
        username,
        password,
    });

    const signal = AbortSignal.timeout(timeoutMs);
    const response = await fetch(tokenUrl, { method: 'POST', body, signal }).catch(
        (error: unknown) => {
            logger.warn({ reason: reasonOf(error) }, 'Keycloak is not available');
            throw new HTTPException(503, { cause: error });
        },
    );

    const json: unknown = await response.json().catch(() => undefined);
    if (response.ok) {
        const token = tokenResponseSchema.safeParse(json);
        if (token.success) {
            return token.data;
        }

        logger.warn('Keycloak sent no access token');
        throw new HTTPException(503);
    }

    // Keycloak answers 400 (invalid_grant) for a wrong username or password.
    if (response.status === 400) {
        throw new HTTPException(401);
    }

    const keycloakError = errorResponseSchema.safeParse(json).data?.error;
    if (response.status >= 500) {
        logger.warn({ status: response.status, keycloakError }, 'Keycloak is not available');
        throw new HTTPException(503);
    }

    // For example 401 unauthorized_client: the client secret in .env is wrong.
    logger.error({ status: response.status, keycloakError }, 'Keycloak rejected the client');
    throw new HTTPException(500);
};

const reasonOf = (error: unknown) => {
    if (error instanceof Error) {
        const { cause } = error;
        const code = cause instanceof Error && 'code' in cause ? String(cause.code) : undefined;
        return code ?? error.name;
    }

    return 'unknown';
};
