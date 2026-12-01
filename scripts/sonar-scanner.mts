// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { execSync } from 'node:child_process';
import process from 'node:process';

const scanner =
    process.platform === 'win32'
        ? 'C:/Zimmermann/sonar-scanner/bin/sonar-scanner.bat'
        : '/Zimmermann/sonar-scanner/bin/sonar-scanner';

const version = process.argv.includes('--version') ? ' --version' : '';
execSync(`"${scanner}"${version}`, { stdio: 'inherit' });
