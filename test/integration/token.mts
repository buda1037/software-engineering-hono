// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { baseURL, createClient } from './client.mts';
import { type AxiosResponse } from 'axios';
import { readFileSync } from 'node:fs';

// Both test users in the Keycloak realm have this password.
export const testPassword = readFileSync(
    'extras/compose/keycloak/.local/test-password.txt',
    'utf8',
).trim();

const authClient = createClient(`${baseURL}/auth`);

export const getToken = async (username: string): Promise<string> => {
    const { data, status }: AxiosResponse<{ access_token?: string }> = await authClient
        .query('/token', { username, password: testPassword })
        .catch((error: unknown) => {
            throw new Error(`Cannot reach the server at ${baseURL}. Is it running (pnpm dev)?`, {
                cause: error,
            });
        });

    if (data.access_token === undefined) {
        throw new Error(`No token for ${username} (status ${status}). Is Keycloak running?`);
    }

    return data.access_token;
};
