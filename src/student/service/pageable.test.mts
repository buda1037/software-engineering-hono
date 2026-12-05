// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { createPageable } from './pageable.mts';

describe('createPageable', () => {
    test('uses the first page with 5 students by default', () => {
        // when / then
        expect(createPageable({})).toStrictEqual({ number: 0, size: 5 });
    });

    test.each([
        ['1', '1', 0, 1],
        ['2', '10', 1, 10],
        ['3', '100', 2, 100],
    ])('counts page %s with size %s from 0', (page, size, number, expectedSize) => {
        // when / then
        expect(createPageable({ page, size })).toStrictEqual({ number, size: expectedSize });
    });

    test.each([
        [{ page: '0' }],
        [{ page: '-1' }],
        [{ page: '1.5' }],
        [{ page: 'abc' }],
        [{ page: '' }],
        [{ size: '0' }],
        [{ size: '101' }],
        [{ size: '1e2' }],
    ])('rejects %o', (query) => {
        // when / then
        expect(createPageable(query)).toBeUndefined();
    });
});
