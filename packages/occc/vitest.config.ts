import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            exclude: [
                'node_modules/',
                'example_compute_occc.ts',
                '*.test.ts',
                '*.config.ts'
            ]
        },
        // Set a reasonable timeout for bootstrap tests
        testTimeout: 10000,
    },
});