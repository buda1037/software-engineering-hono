// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type JWTPayload, createRemoteJWKSet, jwtVerify } from 'jose';
import { HTTPException } from 'hono/http-exception';
import { JOSEError } from 'jose/errors';
import { config } from '../config.mts';
import { getLogger } from '../logger/logger.mts';

const { url, realm, issuer, audience } = config.keycloak;
// jose loads Keycloak's public keys on first use and caches them.
const keys = createRemoteJWKSet(new URL(`${url}/realms/${realm}/protocol/openid-connect/certs`), {
    timeoutDuration: 5000,
});
const logger = getLogger('token');

// Errors that mean the token itself is invalid, not that Keycloak is unavailable
const invalidTokenCodes = new Set([
    'ERR_JOSE_ALG_NOT_ALLOWED',
    'ERR_JOSE_NOT_SUPPORTED',
    'ERR_JWKS_MULTIPLE_MATCHING_KEYS',
    'ERR_JWKS_NO_MATCHING_KEY',
    'ERR_JWS_INVALID',
    'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
    'ERR_JWT_CLAIM_VALIDATION_FAILED',
    'ERR_JWT_EXPIRED',
    'ERR_JWT_INVALID',
]);

// Checks the signature, issuer, audience and expiry of an access token.
export const verifyToken = async (token: string): Promise<JWTPayload> => {
    let payload: JWTPayload;
    try {
        ({ payload } = await jwtVerify(token, keys, {
            issuer,
            audience,
            algorithms: ['RS256'],
            requiredClaims: ['exp'],
        }));
    } catch (error) {
        if (error instanceof JOSEError && invalidTokenCodes.has(error.code)) {
            throw new HTTPException(401, { cause: error });
        }

        const reason = error instanceof JOSEError ? error.code : String(error);
        logger.warn({ reason }, 'Cannot load the keys from Keycloak');
        throw new HTTPException(503, { cause: error });
    }

    // ID tokens have the same issuer and audience, but are no access tokens.
    if (payload['typ'] !== 'Bearer') {
        throw new HTTPException(401);
    }

    return payload;
};
