// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { saveFile } from '../service/student-file-service.mts';
import { create, deleteFn, update } from '../service/student-write-service.mts';
import { rolesRequired } from '../../security/roles-required.mts';
import { studentCreateSchema, studentUpdateSchema } from '../service/student-create.mts';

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

router.put('/:id', rolesRequired('admin'), async (c) => {
    const { req } = c;
    const id = req.param('id');
    const idNumber = Number(id);
    if (!/^\d+$/u.test(id) || idNumber < 1 || idNumber > 2_147_483_647) {
        return c.notFound();
    }

    const ifMatch = req.header('If-Match');
    if (ifMatch === undefined) {
        throw new HTTPException(428);
    }

    const version = Number(ifMatch.slice(1, -1));
    if (!/^"(?:0|[1-9]\d*)"$/u.test(ifMatch) || version > 2_147_483_647) {
        throw new HTTPException(412);
    }

    let body: unknown;
    try {
        body = await req.json();
    } catch {
        throw new HTTPException(400);
    }

    const student = studentUpdateSchema.parse(body);
    const updated = await update(idNumber, student, version);
    if (updated === 'not-found') {
        return c.notFound();
    }
    if (updated === 'version-mismatch') {
        throw new HTTPException(412);
    }

    return c.body(null, 204, { ETag: `"${updated}"` });
});

router.delete('/:id', rolesRequired('admin'), async (c) => {
    const id = c.req.param('id');
    const idNumber = Number(id);
    if (/^\d+$/u.test(id) && idNumber >= 1 && idNumber <= 2_147_483_647) {
        await deleteFn(idNumber);
    }
    return c.body(null, 204);
});

const maxFileSize = 10 * 1024 * 1024;

router.post(
    '/:id',
    rolesRequired('admin'),
    bodyLimit({
        // The multipart envelope needs a little space in addition to the file.
        maxSize: maxFileSize + 64 * 1024,
        onError: () => {
            throw new HTTPException(400);
        },
    }),
    async (c) => {
        const id = c.req.param('id');
        const idNumber = Number(id);
        if (!/^\d+$/u.test(id) || idNumber < 1 || idNumber > 2_147_483_647) {
            return c.notFound();
        }

        let form: FormData;
        try {
            form = await c.req.formData();
        } catch {
            throw new HTTPException(400);
        }

        const file = form.get('file');
        const files = [...form.values()].filter((value) => value instanceof File);
        if (!(file instanceof File) || files.length !== 1 || file.size > maxFileSize) {
            throw new HTTPException(400);
        }
        if (!(await saveFile(idNumber, file))) {
            return c.notFound();
        }

        const location = new URL('/rest/file/' + idNumber, c.req.url);
        return c.body(null, 204, { Location: location.href });
    },
);
