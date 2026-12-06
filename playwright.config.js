// ============================================================
// CONFIGURACIÓN DE PLAYWRIGHT (tests de interfaz)
// Usa el Chrome instalado en el equipo (no descarga navegadores).
// Uso:  npx playwright test
// ============================================================
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests/e2e',
    timeout: 45000,
    retries: 0,
    workers: 1,
    reporter: [['list']],
    use: {
        baseURL: 'http://127.0.0.1:8123',
        channel: 'chrome',
        headless: true,
        viewport: { width: 1280, height: 720 },
        actionTimeout: 10000
    },
    projects: [
        {
            name: 'escritorio',
            testIgnore: /movil\.spec\.js/
        },
        {
            // 📱 Móvil en horizontal (tamaño típico de teléfono moderno)
            name: 'movil',
            testMatch: /movil\.spec\.js/,
            use: {
                viewport: { width: 844, height: 390 },
                hasTouch: true
            }
        }
    ],
    // 🖥️ Servidor real (sirve estáticos + API online). Así los e2e prueban
    // el mismo servidor que producción, incluida la sala de 2 jugadores.
    webServer: {
        command: 'node servidor-online.js',
        env: { PORT: '8123', ACCESS_KEY: '', ADMIN_KEY: '' },
        port: 8123,
        reuseExistingServer: true,
        timeout: 90000
    }
});
