// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { find, findById } from '../service/student-service.mts';
import { HTTPException } from 'hono/http-exception';
import { rolesRequired } from '../../security/roles-required.mts';
import { createPage } from './page.mts';
import { createPageable } from '../service/pageable.mts';
import { parseId } from './parse-id.mts';
import { searchParametersSchema } from '../service/search-parameters.mts';
import { Hono } from 'hono';
import { findFileByStudentId } from '../service/student-file-service.mts';

export const router = new Hono();

// Without an Accept header, the client accepts everything.
const acceptsJson = (accept = '*/*'): boolean => {
    const ranges = accept
        .toLowerCase()
        .split(',')
        .map((range) => range.split(';').map((part) => part.trim()));

    // A specific media type takes precedence over a wildcard.
    for (const mediaType of ['application/json', 'application/*', '*/*']) {
        const range = ranges.find(([type]) => type === mediaType);
        if (range !== undefined) {
            const quality = range.find((part) => part.startsWith('q='));
            return quality === undefined || Number(quality.slice(2)) > 0;
        }
    }

    return false;
};

router.get('/', rolesRequired('admin'), async (c) => {
    const { req } = c;
    if (!acceptsJson(req.header('Accept'))) {
        return c.body(null, 406);
    }

    const { page, size, ...filters } = req.query();
    const pageable = createPageable({ page, size });
    const search = searchParametersSchema.safeParse(filters);
    if (pageable === undefined || !search.success) {
        return c.notFound();
    }

    const students = await find(search.data, pageable);
    if (students.content.length === 0) {
        return c.notFound();
    }

    return c.json(createPage(students, pageable));
});

// Students may only read their own data.
router.get('/:id', rolesRequired('admin', 'student'), async (c) => {
    const { req } = c;
    if (!acceptsJson(req.header('Accept'))) {
        return c.body(null, 406);
    }

    const id = parseId(req.param('id'));
    if (id === undefined) {
        return c.notFound();
    }

    const student = await findById(id);
    const { username, roles } = c.get('user');
    // Also 403 for unknown IDs, so students cannot find out which IDs exist.
    if (!roles.includes('admin') && (student === undefined || student.username !== username)) {
        throw new HTTPException(403);
    }

    if (student === undefined) {
        return c.notFound();
    }

    const { version, ...data } = student;
    const etag = `"${version}"`;
    c.header('ETag', etag);
    if (req.header('If-None-Match') === etag) {
        return c.body(null, 304);
    }
    return c.json(data);
});

router.get('/file/:id', rolesRequired('admin', 'student'), async (c) => {
    const id = parseId(c.req.param('id'));
    if (id === undefined) {
        return c.notFound();
    }

    const student = await findFileByStudentId(id);
    const { username, roles } = c.get('user');
    if (!roles.includes('admin') && (student === undefined || student.username !== username)) {
        throw new HTTPException(403);
    }
    const file = student?.file;
    if (!file) {
        return c.notFound();
    }

    return c.body(new Uint8Array(file.data), {
        headers: {
            'Content-Type': file.mimetype,
            'Content-Disposition': 'attachment',
        },
    });
});
