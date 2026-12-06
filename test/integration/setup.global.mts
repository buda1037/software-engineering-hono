// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { baseURL, createClient } from './client.mts';
import { type AxiosResponse } from 'axios';
import { type TestProject } from 'vitest/node';
import { getToken } from './token.mts';

// The tests get the tokens with inject('adminToken') and inject('studentToken').
declare module 'vitest' {
    export interface ProvidedContext {
        adminToken: string;
        studentToken: string;
    }
}

export default async function setup(project: TestProject) {
    const adminToken = await getToken('admin');
    const studentToken = await getToken('mamu1011');

    const { data, status }: AxiosResponse<{ db_populate?: string }> = await createClient(
        baseURL,
        adminToken,
    ).query('/dev/db_populate');
    if (data.db_populate !== 'ok') {
        throw new Error(`The database was not reloaded (status ${status}).`);
    }

    project.provide('adminToken', adminToken);
    project.provide('studentToken', studentToken);
}
