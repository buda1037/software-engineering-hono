// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type Pageable } from './pageable.mts';
import { type SearchParameters } from './search-parameters.mts';
import { buildWhere } from './build-where.mts';
import { studentTable } from '../../db/schema.mts';
import { toStudentDto } from './student-dto.mts';

export const findById = async (id: number) => {
    const { db } = await import('../../config/db.mts');
    const student = await db.query.studentTable.findFirst({
        where: { id },
        with: { address: true, examResults: true },
    });

    return student === undefined
        ? undefined
        : { ...toStudentDto(student), version: student.version };
};

export const find = async (search: SearchParameters, { number, size }: Pageable) => {
    const { db } = await import('../../config/db.mts');
    const totalElements = await db.$count(studentTable, buildWhere(search));
    const offset = number * size;
    if (offset >= totalElements) {
        return { content: [], totalElements };
    }

    const students = await db.query.studentTable.findMany({
        where: { RAW: (table) => buildWhere(search, table) },
        orderBy: { id: 'asc' },
        offset,
        limit: size,
        with: { address: true, examResults: true },
    });

    return {
        content: students.map(toStudentDto),
        totalElements,
    };
};
