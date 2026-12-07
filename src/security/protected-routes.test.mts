// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { app } from '../app.mts';

const { create, find, findById, populate, update, verifyToken } = vi.hoisted(() => ({
    create: vi.fn(),
    find: vi.fn(),
    findById: vi.fn(),
    populate: vi.fn(),
    update: vi.fn(),
    verifyToken: vi.fn(),
}));

vi.mock('../config/db.mts', () => ({ db: {} }));
vi.mock('../config/dev/db-populate.mts', () => ({ canPopulate: true, populate }));
vi.mock('../student/service/student-service.mts', () => ({ find, findById }));
vi.mock('../student/service/student-write-service.mts', () => ({ create, update }));
vi.mock('./verify-token.mts', () => ({ verifyToken }));

// The token is the name of the user, so the tests stay readable.
const users: Record<string, string[]> = { admin: ['admin'], mamu1011: ['student'] };

const send = (method: string, path: string, user?: string) =>
    app.request(path, {
        method,
        headers: user === undefined ? {} : { Authorization: `Bearer ${user}` },
    });

const students = [
    { id: 1, username: 'mamu1011', last_name: 'Mustermann' },
    { id: 2, username: null, last_name: 'Musterfrau' },
];

const routes = [
    ['GET', '/rest'],
    ['POST', '/rest'],
    ['PUT', '/rest/1'],
    ['QUERY', '/dev/db_populate'],
    ['GET', '/rest/1'],
] as const;

const adminRoutes = routes.filter(([method, path]) => method !== 'GET' || path !== '/rest/1');

describe('Protected routes', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        verifyToken.mockImplementation((token: string) => {
            const roles = users[token];
            if (roles === undefined) {
                throw new HTTPException(401);
            }

            return Promise.resolve({
                preferred_username: token,
                resource_access: { 'hono-client': { roles } },
            });
        });
        findById.mockImplementation((id: number) =>
            Promise.resolve(students.find((student) => student.id === id)),
        );
        find.mockResolvedValue({ content: students, totalElements: 2 });
        populate.mockResolvedValue(undefined);
    });

    test.each(routes)('%s %s returns 401 without a token', async (method, path) => {
        // when
        const response = await send(method, path);

        // then
        expect(response.status).toBe(401);
        expect(response.headers.get('WWW-Authenticate')).toBe('Bearer');
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
    });

    test.each(routes)('%s %s returns 401 for an invalid token', async (method, path) => {
        // when
        const response = await send(method, path, 'invalid');

        // then
        expect(response.status).toBe(401);
    });

    test.each(adminRoutes)('%s %s returns 403 for a student', async (method, path) => {
        // when
        const response = await send(method, path, 'mamu1011');

        // then
        expect(response.status).toBe(403);
        expect(find).not.toHaveBeenCalled();
        expect(create).not.toHaveBeenCalled();
        expect(update).not.toHaveBeenCalled();
        expect(populate).not.toHaveBeenCalled();
    });

    test.each([
        ['GET', '/rest', 200],
        ['QUERY', '/dev/db_populate', 200],
    ] as const)('%s %s works for an admin', async (method, path, status) => {
        // when
        const response = await send(method, path, 'admin');

        // then
        expect(response.status).toBe(status);
    });

    test.each([
        ['their own data', 1, 200],
        ['another student', 2, 403],
        ['an unknown ID', 999, 403],
    ])('GET /rest/:id as a student for %s (ID %i) returns %i', async (_case, id, status) => {
        // when
        const response = await send('GET', `/rest/${id}`, 'mamu1011');

        // then
        expect(response.status).toBe(status);
    });

    test('GET /rest/:id returns 404 for a student and an invalid ID', async () => {
        // when
        const response = await send('GET', '/rest/abc', 'mamu1011');

        // then
        expect(response.status).toBe(404);
    });

    test.each([
        [1, 200],
        [2, 200],
        [999, 404],
    ])('GET /rest/%i for an admin returns %i', async (id, status) => {
        // when
        const response = await send('GET', `/rest/${id}`, 'admin');

        // then
        expect(response.status).toBe(status);
    });
});
