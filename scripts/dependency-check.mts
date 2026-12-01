// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import process from 'node:process';

const coursePath = process.platform === 'win32' ? 'C:/Zimmermann' : '/Zimmermann';
const extension = process.platform === 'win32' ? 'bat' : 'sh';
const scanner = `${coursePath}/dependency-check/bin/dependency-check.${extension}`;

const reportDirectory = '.dependency-check-report';
mkdirSync(reportDirectory, { recursive: true });

const options = [
    '--project software-engineering-hono',
    '--scan pnpm-lock.yaml',
    '--scan package.json',
    '--scan "node_modules/.pnpm/**/package.json"',
    '--format HTML',
    '--format JSON',
    '--out ' + reportDirectory,
    `--data "${coursePath}/dependency-check-data"`,
    '--disableOssIndex',
];

if (process.platform === 'win32') {
    // The Java scanner needs the full path to the pnpm launcher on Windows.
    const [pnpm] = execSync('where.exe pnpm.cmd', { encoding: 'utf8' }).trim().split(/\r?\n/u);
    options.push(`--pnpm "${pnpm}"`);
}

if (existsSync('.dependency-check.properties')) {
    options.push('--propertyfile .dependency-check.properties');
}

if (process.argv.includes('--cached')) {
    options.push('--noupdate');
}

execSync(`"${scanner}" ${options.join(' ')}`, { stdio: 'inherit' });
