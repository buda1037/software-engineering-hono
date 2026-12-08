// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { DatabaseError } from 'pg';
import { eq } from 'drizzle-orm';
import { studentFileTable, studentTable } from '../../db/schema.mts';

export const saveFile = async (studentId: number, file: File) => {
    const { db } = await import('../../config/db.mts');
    const values = {
        filename: file.name,
        mimetype: file.type || 'application/octet-stream',
        data: Buffer.from(await file.arrayBuffer()),
    };

    try {
        await db
            .insert(studentFileTable)
            .values({ studentId, ...values })
            .onConflictDoUpdate({
                target: studentFileTable.studentId,
                set: values,
            });
        return true;
    } catch (error) {
        const cause = error instanceof Error ? error.cause : undefined;
        if (cause instanceof DatabaseError && cause.code === '23503') {
            return false;
        }
        throw error;
    }
};

export const findFileByStudentId = async (id: number) => {
    const { db } = await import('../../config/db.mts');
    const [student] = await db
        .select({
            username: studentTable.username,
            file: { data: studentFileTable.data, mimetype: studentFileTable.mimetype },
        })
        .from(studentTable)
        .leftJoin(studentFileTable, eq(studentTable.id, studentFileTable.studentId))
        .where(eq(studentTable.id, id));
    return student;
};
