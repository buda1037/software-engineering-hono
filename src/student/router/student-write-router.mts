// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { Hono } from 'hono';
import { create } from '../service/student-write-service.mts';
import { rolesRequired } from '../../security/roles-required.mts';
import { studentCreateSchema } from '../service/student-create.mts';

export const router = new Hono();

router.post('/', rolesRequired('admin'), async (c) => {
    let body: unknown;
    try {
        body = await c.req.json();
    } catch {
        throw new HTTPException(400);
    }

    // Throws a ZodError for invalid data.
    const student = studentCreateSchema.parse(body);
    const id = await create(student);

    const { origin, pathname } = new URL(c.req.url);
    c.header('Location', `${origin}${pathname.replace(/\/$/u, '')}/${id}`);
    return c.body(null, 201);
});
