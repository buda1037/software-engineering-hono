// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { convertFile } from '@asciidoctor/core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';

const jar = process.argv[2] ?? process.env['PLANTUML_JAR'];
if (!jar) {
    throw new Error('Pass the PlantUML JAR path: pnpm run asciidoctor <path-to-plantuml.jar>');
}

const docs = resolve(import.meta.dirname, '../extras/doc');
const output = join(docs, 'html');
const diagrams = readdirSync(docs)
    .filter((name) => name.endsWith('.plantuml'))
    .map((name) => join(docs, name));

mkdirSync(output, { recursive: true });
execFileSync(
    'java',
    ['-jar', resolve(jar), '-failfast2', '-charset', 'UTF-8', '-tsvg', '-o', output, ...diagrams],
    {
        stdio: 'inherit',
    },
);

const html = join(output, 'projekthandbuch.html');
await convertFile(join(docs, 'projekthandbuch.adoc'), {
    safe: 'safe',
    base_dir: docs,
    to_file: html,
});
console.log(html);
