// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { config } from '../config.mts';
import { defineMiddleware } from 'hono/factory';
import { verifyToken } from './verify-token.mts';
import { z } from 'zod';

export type Role = 'admin' | 'student';

// The logged-in user, for handlers after the middleware: c.get('user')
export type User = {
    username: string | undefined;
    roles: string[];
};

const { clientId } = config.keycloak;

const claimsSchema = z.object({
    preferred_username: z.string().optional(),
    resource_access: z.record(z.string(), z.object({ roles: z.array(z.string()) })).optional(),
});

// Requires a valid access token with at least one of the roles.
export const rolesRequired = (...roles: Role[]) =>
    defineMiddleware<{ Variables: { user: User } }>(async (c, next) => {
        const [, token] = /^Bearer\s+(\S+)$/iu.exec(c.req.header('Authorization') ?? '') ?? [];
        if (token === undefined) {
            throw new HTTPException(401);
        }

        const claims = claimsSchema.safeParse(await verifyToken(token));
        const user: User = {
            username: claims.data?.preferred_username,
            roles: claims.data?.resource_access?.[clientId]?.roles ?? [],
        };
        if (!roles.some((role) => user.roles.includes(role))) {
            throw new HTTPException(403);
        }

        c.set('user', user);
        await next();
    });
