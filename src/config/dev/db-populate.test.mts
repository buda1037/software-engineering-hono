// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type * as Fs from 'node:fs';
import type * as FsPromises from 'node:fs/promises';
import { type SQL } from 'drizzle-orm';

const { drizzle, execute, end } = vi.hoisted(() => ({
    drizzle: vi.fn(),
    execute: vi.fn<(query: SQL) => Promise<unknown>>(),
    end: vi.fn(),
}));

vi.mock('drizzle-orm/node-postgres', () => ({ drizzle }));

// A local .env file must not change NODE_ENV in these tests.
vi.mock('node:fs', async (importOriginal) => {
    const actual = await importOriginal<typeof Fs>();
    return {
        ...actual,
        existsSync: (path: Fs.PathLike) =>
            !String(path).endsWith('/.env') && actual.existsSync(path),
    };
});

// The database certificate only exists on machines with a local database.
vi.mock('node:fs/promises', async (importOriginal) => {
    const actual = await importOriginal<typeof FsPromises>();
    return {
        ...actual,
        readFile: async (file: URL | string, options?: BufferEncoding) =>
            String(file).endsWith('server.crt')
                ? Buffer.from('certificate')
                : actual.readFile(file, options ?? null),
    };
});

const dialect = new PgDialect();
const executed = () => execute.mock.calls.map(([query]) => dialect.sqlToQuery(query).sql);

const loadPopulate = async () => {
    vi.resetModules();
    return import('./db-populate.mts');
};

describe('populate', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubEnv('NODE_ENV', 'test');
        vi.stubEnv('DB_ADMIN_PASSWORD', 'admin-password');
        drizzle.mockReturnValue({
            transaction: async (callback: (tx: { execute: typeof execute }) => Promise<void>) =>
                callback({ execute }),
            $client: { end },
        });
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    test('reloads the tables in one transaction as the admin', async () => {
        // given
        const { populate } = await loadPopulate();

        // when
        await populate();

        // then
        expect(drizzle).toHaveBeenCalledWith({
            connection: expect.objectContaining({
                user: 'postgres',
                database: 'student',
                password: 'admin-password',
                max: 1,
            }),
        });
        const statements = executed();
        expect(statements).toHaveLength(8);
        expect(statements[0]).toBe('SET LOCAL ROLE "student"');
        expect(statements[1]).toBe('SET LOCAL search_path TO "student"');
        expect(statements[2]).toContain('DROP TABLE IF EXISTS exam_result;');
        expect(statements[3]).toContain('CREATE TABLE IF NOT EXISTS student');
        expect(statements[4]).toBe('RESET ROLE');
        expect(statements[5]).toContain('COPY student.student FROM');
        expect(statements[6]).toBe('SET LOCAL ROLE "student"');
        expect(statements[7]).toContain('ADD COLUMN IF NOT EXISTS version');
        expect(end).toHaveBeenCalledOnce();
    });

    test('closes the admin connection when a step fails', async () => {
        // given
        const { populate } = await loadPopulate();
        execute.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('failed'));

        // when / then
        await expect(populate()).rejects.toThrow('failed');
        expect(end).toHaveBeenCalledOnce();
    });

    test('needs DB_ADMIN_PASSWORD', async () => {
        // given
        vi.stubEnv('DB_ADMIN_PASSWORD', '');
        const { populate } = await loadPopulate();

        // when / then
        await expect(populate()).rejects.toThrow('DB_ADMIN_PASSWORD');
        expect(drizzle).not.toHaveBeenCalled();
    });

    test.each([['production'], [undefined]])('never reloads with NODE_ENV %s', async (nodeEnv) => {
        // given
        vi.stubEnv('NODE_ENV', nodeEnv);
        const { canPopulate, populate } = await loadPopulate();

        // when / then
        expect(canPopulate).toBe(false);
        await expect(populate()).rejects.toThrow('cannot be reloaded in production');
        expect(drizzle).not.toHaveBeenCalled();
    });
});
