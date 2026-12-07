// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, test, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import { type SQL } from 'drizzle-orm';
import { deleteFn } from './student-write-service.mts';
import { studentTable } from '../../db/schema.mts';

const { remove, where } = vi.hoisted(() => {
    const filter = vi.fn<(condition: SQL) => Promise<void>>();
    return { remove: vi.fn(() => ({ where: filter })), where: filter };
});

vi.mock('../../config/db.mts', () => ({ db: { delete: remove } }));

test('deletes only the student with the requested ID', async () => {
    // when
    await deleteFn(7);

    // then
    expect(remove).toHaveBeenCalledWith(studentTable);
    const condition = where.mock.lastCall?.[0];
    expect(condition && new PgDialect().sqlToQuery(condition).params).toEqual([7]);
});
