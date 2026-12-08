// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterAll, describe, expect, inject, test } from 'vitest';
import { type StudentCreate } from '../../../src/student/service/student-create.mts';
import { createClient, restURL } from '../client.mts';
import { db, disconnectDB } from '../../../src/config/db.mts';
import { eq } from 'drizzle-orm';
import { studentFileTable } from '../../../src/db/schema.mts';

const admin = createClient(restURL, inject('adminToken'));
const student = createClient(restURL, inject('studentToken'));

const upload = (file: Blob) => {
    const form = new FormData();
    form.append('file', file, 'example.txt');
    return form;
};
const textFile = (text: string) => new Blob([text], { type: 'text/plain' });

describe('Student files', () => {
    afterAll(disconnectDB);

    test('replaces a file and removes it when the student is deleted', async () => {
        // given
        const data: StudentCreate = {
            matriculation_number: '567890',
            first_name: 'Eva',
            last_name: 'Datei',
            date_of_birth: '2005-04-15',
            email: 'file.student@example.test',
            study_program: 'DATA_SCIENCE',
            enrollment_date: '2025-10-01',
            address: {
                street: 'Musterstraße',
                house_number: '2',
                postal_code: '76133',
                city: 'Karlsruhe',
            },
            exam_results: [],
        };
        const created = await admin.post('', data);
        expect(created.status).toBe(201);
        const studentUrl = String(created.headers['location']);
        const id = Number(new URL(studentUrl).pathname.split('/').at(-1));

        // when
        expect((await admin.post(studentUrl, upload(textFile('old')))).status).toBe(204);
        const replaced = await admin.post(studentUrl, upload(textFile('new')));
        expect(replaced.status).toBe(204);
        const location = String(replaced.headers['location']);
        expect(location).toBe(restURL + '/file/' + id);
        const download = await admin.get<Buffer>(location, { responseType: 'arraybuffer' });

        // then
        expect(download.status).toBe(200);
        expect(download.headers['content-type']).toBe('text/plain');
        expect(download.headers['content-disposition']).toBe('attachment');
        expect(download.data.toString()).toBe('new');
        expect((await admin.delete(studentUrl)).status).toBe(204);
        expect((await admin.get(location)).status).toBe(404);
        expect(await db.$count(studentFileTable, eq(studentFileTable.studentId, id))).toBe(0);
    });

    test('only an admin uploads and only the owner can download as a student', async () => {
        // given
        const file = textFile('owner file');
        expect((await admin.post('/1', upload(file))).status).toBe(204);

        // when / then
        expect((await student.post('/1', upload(file))).status).toBe(403);
        expect((await student.get('/file/1')).status).toBe(200);
        expect((await student.get('/file/2')).status).toBe(403);
    });

    test('returns 404 for an unknown student and a student without a file', async () => {
        expect((await admin.post('/999999', upload(textFile('example')))).status).toBe(404);
        expect((await admin.get('/file/2')).status).toBe(404);
    });

    test('rejects uploads without a file, with two files or with a file over 10 MB', async () => {
        // given
        const noFile = new FormData();
        noFile.append('file', 'text field');
        const twoFiles = upload(textFile('first'));
        twoFiles.append('second', textFile('second'), 'second.txt');
        const largeFile = new Blob([new Uint8Array(10 * 1024 * 1024 + 1)]);

        // when / then
        expect((await admin.post('/2', noFile)).status).toBe(400);
        expect((await admin.post('/2', twoFiles)).status).toBe(400);
        expect((await admin.post('/2', upload(largeFile))).status).toBe(400);
    });
});
