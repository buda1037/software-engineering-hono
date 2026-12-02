// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { addressTable, examResultTable, studentTable } from './schema.mts';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(
    { addressTable, examResultTable, studentTable },
    (rel) => ({
        addressTable: {
            student: rel.one.studentTable({
                from: rel.addressTable.studentId,
                to: rel.studentTable.id,
            }),
        },
        examResultTable: {
            student: rel.one.studentTable({
                from: rel.examResultTable.studentId,
                to: rel.studentTable.id,
            }),
        },
        studentTable: {
            address: rel.one.addressTable(),
            examResults: rel.many.examResultTable(),
        },
    }),
);
