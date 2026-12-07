// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { gender, studyProgram } from '../../db/schema.mts';
import { z } from 'zod';

// Letters from any language, so names such as "Özdemir" are valid.
const name = z
    .string()
    .trim()
    .regex(/^\p{L}[\p{L}' -]*$/u)
    .max(64);

const addressSchema = z.strictObject({
    street: z.string().trim().min(1).max(64),
    house_number: z.string().trim().min(1).max(8),
    postal_code: z.string().regex(/^\d{5}$/u),
    city: z.string().trim().min(1).max(64),
});

const examResultSchema = z.strictObject({
    module: z.string().trim().min(1).max(64),
    grade: z.number().min(1).max(5).multipleOf(0.1),
    ects: z.int().min(1).max(30),
    exam_date: z.iso.date(),
});

export const studentCreateSchema = z.strictObject({
    matriculation_number: z.string().regex(/^\d{6}$/u),
    username: z
        .string()
        .regex(/^[a-z][a-z\d]{2,31}$/u)
        .optional(),
    first_name: name,
    last_name: name,
    gender: z.enum(gender.enumValues).optional(),
    date_of_birth: z.iso.date(),
    email: z.email().max(128),
    study_program: z.enum(studyProgram.enumValues),
    enrollment_date: z.iso.date(),
    address: addressSchema,
    exam_results: z.array(examResultSchema).max(100).default([]),
});

export type StudentCreate = z.infer<typeof studentCreateSchema>;

export const studentUpdateSchema = studentCreateSchema.omit({
    address: true,
    exam_results: true,
});

export type StudentUpdate = z.infer<typeof studentUpdateSchema>;
