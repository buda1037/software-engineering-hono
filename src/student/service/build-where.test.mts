// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import { buildWhere } from './build-where.mts';

const toQuery = (search: Parameters<typeof buildWhere>[0]) =>
    new PgDialect().sqlToQuery(buildWhere(search));

describe('buildWhere', () => {
    test('matches all students without filters', () => {
        // when
        const query = toQuery({});

        // then
        expect(query).toStrictEqual({ sql: 'true', params: [] });
    });

    test('searches part of the last name without case', () => {
        // when
        const query = toQuery({ last_name: 'muster' });

        // then
        expect(query.sql).toBe('"student"."student"."last_name" ilike $1');
        expect(query.params).toStrictEqual(['%muster%']);
    });

    test('treats wildcard characters in the last name as text', () => {
        // when
        const query = toQuery({ last_name: String.raw`100%_\x` });

        // then
        expect(query.params).toStrictEqual([String.raw`%100\%\_\\x%`]);
    });

    test('combines all filters with and', () => {
        // when
        const query = toQuery({
            last_name: 'a',
            email: 'max.mustermann@example.com',
            study_program: 'DATA_SCIENCE',
        });

        // then
        expect(query.sql).toBe(
            '(("student"."student"."last_name" ilike $1) and ("student"."student"."email" = $2) and ("student"."student"."study_program" = $3))',
        );
        expect(query.params).toStrictEqual(['%a%', 'max.mustermann@example.com', 'DATA_SCIENCE']);
    });
});
