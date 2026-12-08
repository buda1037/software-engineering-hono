// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

// k6 runs this file, not Node. It only strips the types from .ts files.
import http from 'k6/http';
import { check, sleep } from 'k6';
import execution from 'k6/execution';
import { type Options, type Scenario } from 'k6/options';
import { type StudentCreate } from '../../src/student/service/student-create.mts';

const baseUrl = __ENV['BASE_URL'] ?? 'https://localhost:3000';
const restUrl = `${baseUrl}/rest`;

// Both test users in the Keycloak realm have this password.
const password = open('../../extras/compose/keycloak/.local/test-password.txt').trim();

const ids = [1, 2] as const;
// Search is case-insensitive and also finds parts of a last name.
const lastNames = ['muster', 'mann', 'frau'] as const;
const missingLastNames = ['xyz', 'qqq'] as const;

interface SetupData {
    headers: Record<string, string>;
    etags: Record<string, string>;
}

const randomItem = <T>(items: readonly [T, ...T[]]): T =>
    items[Math.floor(Math.random() * items.length)] ?? items[0];

// The number of users grows for 10 seconds, stays for 20 and then drops to 0.
// k6 expects plain objects, although its types declare scenarios as classes.
// oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment
const growingUsers = (users: number, exec: string): Scenario => ({
    executor: 'ramping-vus',
    exec,
    stages: [
        { target: users, duration: '10s' },
        { target: users, duration: '20s' },
        { target: 0, duration: '5s' },
    ],
});

export const options: Options = {
    scenarios: {
        get_by_id: growingUsers(10, 'getById'),
        get_not_modified: growingUsers(10, 'getNotModified'),
        search: growingUsers(20, 'search'),
        search_missing: growingUsers(5, 'searchMissing'),
        create: growingUsers(5, 'create'),
    },
    thresholds: {
        http_req_failed: ['rate<0.01'],
        checks: ['rate>0.99'],
    },
    // k6 cannot trust a single extra certificate. The script only calls the local server.
    insecureSkipTLSVerify: true,
};

export function setup(): SetupData {
    const tokenResponse = http.query(
        `${baseUrl}/auth/token`,
        JSON.stringify({ username: 'admin', password }),
        { headers: { 'Content-Type': 'application/json' } },
    );
    const token = tokenResponse.status === 200 ? tokenResponse.json('access_token') : undefined;
    if (typeof token !== 'string') {
        throw new Error(`No token for admin (status ${tokenResponse.status}).`);
    }
    const headers = { Authorization: `Bearer ${token}` };

    // Every run starts with the students from the CSV files.
    const populateResponse = http.query(`${baseUrl}/dev/db_populate`, null, { headers });
    if (populateResponse.status !== 200) {
        throw new Error(`The database was not reloaded (status ${populateResponse.status}).`);
    }

    // The conditional requests send the current ETag of each student.
    const etags: Record<string, string> = {};
    for (const id of ids) {
        etags[id] = String(http.get(`${restUrl}/${id}`, { headers }).headers['Etag']);
    }

    return { headers, etags };
}

export function getById({ headers }: SetupData) {
    const response = http.get(`${restUrl}/${randomItem(ids)}`, { headers });

    check(response, {
        'status is 200': (r) => r.status === 200,
        'body is JSON': (r) => String(r.headers['Content-Type']).includes('application/json'),
    });
    sleep(1);
}

export function getNotModified({ headers, etags }: SetupData) {
    const id = randomItem(ids);
    const response = http.get(`${restUrl}/${id}`, {
        headers: { ...headers, 'If-None-Match': etags[id] ?? '' },
    });

    check(response, { 'status is 304': (r) => r.status === 304 });
    sleep(1);
}

export function search({ headers }: SetupData) {
    const response = http.get(`${restUrl}?last_name=${randomItem(lastNames)}`, { headers });

    check(response, {
        'status is 200': (r) => r.status === 200,
        'body is JSON': (r) => String(r.headers['Content-Type']).includes('application/json'),
    });
    sleep(1);
}

export function searchMissing({ headers }: SetupData) {
    // 404 is the expected answer here, so k6 does not count it as failed.
    const response = http.get(`${restUrl}?last_name=${randomItem(missingLastNames)}`, {
        headers,
        responseCallback: http.expectedStatuses(404),
    });

    check(response, { 'status is 404': (r) => r.status === 404 });
    sleep(1);
}

export function create({ headers }: SetupData) {
    // Matriculation numbers and emails must be unique.
    const number = 300_000 + execution.scenario.iterationInTest;
    const student: StudentCreate = {
        matriculation_number: String(number),
        first_name: 'Lena',
        last_name: 'Lasttest',
        date_of_birth: '2004-06-01',
        email: `lena.${number}@example.com`,
        study_program: 'DATA_SCIENCE',
        enrollment_date: '2025-10-01',
        address: {
            street: 'Moltkestraße',
            house_number: '30',
            postal_code: '76133',
            city: 'Karlsruhe',
        },
        exam_results: [],
    };
    const response = http.post(restUrl, JSON.stringify(student), {
        headers: { ...headers, 'Content-Type': 'application/json' },
    });

    check(response, {
        'status is 201': (r) => r.status === 201,
        'Location is set': (r) => String(r.headers['Location']).startsWith(`${restUrl}/`),
    });
    sleep(1);
}
