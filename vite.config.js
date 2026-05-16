import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx, defineManifest } from '@crxjs/vite-plugin';
const manifest = defineManifest({
    manifest_version: 3,
    name: 'Lunch Money Reconcile',
    version: '0.1.0',
    description: 'Bank reconciliation for Lunch Money accounts',
    permissions: ['storage', 'alarms'],
    host_permissions: ['https://dev.lunchmoney.app/*'],
    action: {
        default_popup: 'popup.html',
        default_title: 'LM Reconcile',
    },
    options_page: 'options.html',
    background: {
        service_worker: 'src/background.ts',
        type: 'module',
    },
});
export default defineConfig({
    plugins: [react(), crx({ manifest })],
    build: {
        rollupOptions: {
            input: {
                options: 'options.html',
                popup: 'popup.html',
            },
        },
    },
});
