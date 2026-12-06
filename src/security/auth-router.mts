// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { Hono } from 'hono';
import { requestToken } from './keycloak-service.mts';
import { z } from 'zod';

const loginSchema = z.object({
    username: z.string().min(1),
    password: z.string().min(1),
});

export const router = new Hono();

// Missing or invalid login data returns 401, like a wrong password.
router.query('/token', async (c) => {
    let body: unknown;
    try {
        body = await c.req.json();
    } catch {
        throw new HTTPException(401);
    }

    const login = loginSchema.safeParse(body);
    if (!login.success) {
        throw new HTTPException(401);
    }

    const { username, password } = login.data;
    return c.json(await requestToken(username, password));
});
