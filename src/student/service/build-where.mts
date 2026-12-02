// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { and, eq, ilike, sql } from 'drizzle-orm';
import { type SearchParameters } from './search-parameters.mts';
import { studentTable } from '../../db/schema.mts';

export const buildWhere = (search: SearchParameters, table = studentTable) => {
    const { last_name: lastName, email, study_program: studyProgram } = search;
    const conditions = [];

    if (lastName !== undefined) {
        // Treat SQL wildcard characters as part of the name.
        const name = lastName.replace(/[\\%_]/gu, '\\$&');
        conditions.push(ilike(table.lastName, '%' + name + '%'));
    }
    if (email !== undefined) {
        conditions.push(eq(table.email, email));
    }
    if (studyProgram !== undefined) {
        conditions.push(eq(table.studyProgram, studyProgram));
    }

    return and(...conditions) ?? sql.raw('true');
};
