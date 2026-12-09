// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { parseId } from './parse-id.mts';
import { saveFile } from '../service/student-file-service.mts';
import { create, deleteFn, update } from '../service/student-write-service.mts';
import { rolesRequired } from '../../security/roles-required.mts';
import { studentCreateSchema, studentUpdateSchema } from '../service/student-create.mts';

export const router = new Hono();

// For a body that cannot be read as JSON or as a form
const badRequest = (): never => {
    throw new HTTPException(400);
};

router.post('/', rolesRequired('admin'), async (c) => {
    // Throws a ZodError for invalid data.
    const student = studentCreateSchema.parse(await c.req.json().catch(badRequest));
    const id = await create(student);

    const location = new URL(`/rest/${id}`, c.req.url);
    return c.body(null, 201, { Location: location.href });
});

router.put('/:id', rolesRequired('admin'), async (c) => {
    const { req } = c;
    const id = parseId(req.param('id'));
    if (id === undefined) {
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

    const student = studentUpdateSchema.parse(await req.json().catch(badRequest));
    const updated = await update(id, student, version);
    if (updated === 'not-found') {
        return c.notFound();
    }
    if (updated === 'version-mismatch') {
        throw new HTTPException(412);
    }

    return c.body(null, 204, { ETag: `"${updated}"` });
});

router.delete('/:id', rolesRequired('admin'), async (c) => {
    const id = parseId(c.req.param('id'));
    if (id !== undefined) {
        await deleteFn(id);
    }
    return c.body(null, 204);
});

const maxFileSize = 10 * 1024 * 1024;

router.post(
    '/:id',
    rolesRequired('admin'),
    // The multipart envelope needs a little space in addition to the file.
    bodyLimit({ maxSize: maxFileSize + 64 * 1024, onError: badRequest }),
    async (c) => {
        const id = parseId(c.req.param('id'));
        if (id === undefined) {
            return c.notFound();
        }

        const form = await c.req.formData().catch(badRequest);
        const file = form.get('file');
        const files = [...form.values()].filter((value) => value instanceof File);
        if (!(file instanceof File) || files.length !== 1 || file.size > maxFileSize) {
            throw new HTTPException(400);
        }
        if (!(await saveFile(id, file))) {
            return c.notFound();
        }

        const location = new URL(`/rest/file/${id}`, c.req.url);
        return c.body(null, 204, { Location: location.href });
    },
);
