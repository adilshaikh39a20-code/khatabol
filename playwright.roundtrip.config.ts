import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir: './tests/upgrade',
 fullyParallel: false,
 retries: process.env.CI ? 1 : 0,
 reporter: 'list',
 use: { baseURL: 'http://127.0.0.1:4176', browserName: 'chromium', viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, trace: 'retain-on-failure' },
});
