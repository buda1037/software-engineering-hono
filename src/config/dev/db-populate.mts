// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { config } from '../../config.mts';
import { drizzle } from 'drizzle-orm/node-postgres';
import process from 'node:process';
import { readFile } from 'node:fs/promises';
import { sql } from 'drizzle-orm';

// The same files that initialize the database in Docker Compose
const sqlDir = new URL('../../../extras/compose/postgres/init/student/sql/', import.meta.url);

// Never reload in production, so it cannot delete real data.
export const canPopulate = config.nodeEnv === 'development' || config.nodeEnv === 'test';

const readSql = (file: string) => readFile(new URL(file, sqlDir), 'utf8');

export const populate = async (): Promise<void> => {
    if (!canPopulate) {
        throw new Error(`The database cannot be reloaded in ${config.nodeEnv}.`);
    }

    // COPY reads the CSV files on the database server, which needs the admin.
    const { DB_ADMIN_PASSWORD: password } = process.env;
    if (!password) {
        throw new Error('Set DB_ADMIN_PASSWORD in the local .env file.');
    }

    const [dropTable, createTable, copyCsv, addVersion, createStudentFile] = await Promise.all([
        readSql('drop-table.sql'),
        readSql('create-table.sql'),
        readSql('copy-csv.sql'),
        readSql('add-version.sql'),
        readSql('create-student-file.sql'),
    ]);

    const { host, port, admin, database, cert, user } = config.db;
    const dbAdmin = drizzle({
        connection: {
            host,
            port,
            user: admin,
            database,
            password,
            ssl: { ca: await readFile(cert), minVersion: 'TLSv1.3' },
            max: 1,
            connectionTimeoutMillis: 5000,
        },
    });

    try {
        // One transaction: if anything fails, the old data stays.
        await dbAdmin.transaction(async (tx) => {
            // The tables belong to the app's user, as in init-student-db.sh.
            // The schema has the same name (CREATE SCHEMA AUTHORIZATION).
            await tx.execute(sql`SET LOCAL ROLE ${sql.identifier(user)}`);
            await tx.execute(sql`SET LOCAL search_path TO ${sql.identifier(user)}`);
            await tx.execute(sql.raw(dropTable));
            await tx.execute(sql.raw(createTable + createStudentFile));
            await tx.execute(sql`RESET ROLE`);
            await tx.execute(sql.raw(copyCsv));
            // The CSV files have no version column, so add it after loading them.
            await tx.execute(sql`SET LOCAL ROLE ${sql.identifier(user)}`);
            await tx.execute(sql.raw(addVersion));
        });
    } finally {
        // Close the admin connection, so each reload gives it back.
        await dbAdmin.$client.end();
    }
};
