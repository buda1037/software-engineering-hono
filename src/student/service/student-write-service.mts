// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { addressTable, examResultTable, studentTable } from '../../db/schema.mts';
import { DatabaseError } from 'pg';
import { type StudentCreate, type StudentUpdate } from './student-create.mts';
import { and, eq, sql } from 'drizzle-orm';
import { UniqueValueError } from './errors.mts';
import { sendmail } from '../../mail/sendmail.mts';

const uniqueViolation = '23505';
const uniqueFields = new Map([
    ['student_matriculation_number_key', 'matriculation_number'],
    ['student_username_key', 'username'],
    ['student_email_key', 'email'],
]);

// PostgreSQL also reports duplicates that two requests save at the same moment.
const toUniqueValueError = (error: unknown): UniqueValueError | undefined => {
    const cause = error instanceof Error ? error.cause : undefined;
    if (!(cause instanceof DatabaseError) || cause.code !== uniqueViolation) {
        return undefined;
    }

    const field = uniqueFields.get(cause.constraint ?? '');
    return field === undefined ? undefined : new UniqueValueError(field);
};

const studentValues = (student: StudentUpdate) => ({
    matriculationNumber: student.matriculation_number,
    username: student.username ?? null,
    firstName: student.first_name,
    lastName: student.last_name,
    gender: student.gender ?? null,
    dateOfBirth: student.date_of_birth,
    email: student.email,
    studyProgram: student.study_program,
    enrollmentDate: student.enrollment_date,
});

export const create = async (student: StudentCreate): Promise<number> => {
    const { db } = await import('../../config/db.mts');
    const { address, exam_results: examResults } = student;

    let id: number;
    try {
        id = await db.transaction(async (tx) => {
            const [row] = await tx
                .insert(studentTable)
                .values(studentValues(student))
                .returning({ id: studentTable.id });
            if (row === undefined) {
                throw new Error('The student was not saved.');
            }

            await tx.insert(addressTable).values({
                street: address.street,
                houseNumber: address.house_number,
                postalCode: address.postal_code,
                city: address.city,
                studentId: row.id,
            });

            // One insert for all exam results
            if (examResults.length > 0) {
                await tx.insert(examResultTable).values(
                    examResults.map((examResult) => ({
                        module: examResult.module,
                        grade: examResult.grade,
                        ects: examResult.ects,
                        examDate: examResult.exam_date,
                        studentId: row.id,
                    })),
                );
            }

            return row.id;
        });
    } catch (error) {
        throw toUniqueValueError(error) ?? error;
    }

    await sendmail('New student', `Student ${id} was created.`);
    return id;
};

export const update = async (id: number, student: StudentUpdate, version: number) => {
    const { db } = await import('../../config/db.mts');
    try {
        // Checking the version in the UPDATE prevents two writers from using the same version.
        const [updated] = await db
            .update(studentTable)
            .set({ ...studentValues(student), version: sql`${studentTable.version} + 1` })
            .where(and(eq(studentTable.id, id), eq(studentTable.version, version)))
            .returning({ version: studentTable.version });
        if (updated !== undefined) {
            return updated.version;
        }

        const existing = await db.query.studentTable.findFirst({
            where: { id },
            columns: { id: true },
        });
        return existing === undefined ? 'not-found' : 'version-mismatch';
    } catch (error) {
        throw toUniqueValueError(error) ?? error;
    }
};

export const deleteFn = async (id: number) => {
    const { db } = await import('../../config/db.mts');
    await db.delete(studentTable).where(eq(studentTable.id, id));
};
