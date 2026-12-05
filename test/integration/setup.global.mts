// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { baseURL, createClient } from './client.mts';
import { type AxiosResponse } from 'axios';

// Runs once before all integration tests: every run starts with the CSV data.
export default async function setup() {
    const { data, status }: AxiosResponse<{ db_populate?: string }> = await createClient(baseURL)
        .query('/dev/db_populate')
        .catch((error: unknown) => {
            throw new Error(`Cannot reach the server at ${baseURL}. Is it running (pnpm dev)?`, {
                cause: error,
            });
        });

    if (data.db_populate !== 'ok') {
        throw new Error(`The database was not reloaded (status ${status}).`);
    }
}
