import { chromium, BrowserContext, Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import { LoginPage } from '../pages/modules/LoginPage.js';

export class AuthBootstrap {
    private static storagePath = path.join(process.cwd(), 'playwright', '.auth', 'user.json');

    public static async getAuthenticatedContext(
        headless: boolean,
        baseUrl: string,
        onProgress?: (msg: string) => void
    ): Promise<BrowserContext> {
        const log = (msg: string) => {
            console.log(`[AUTH BOOTSTRAP] ${msg}`);
            if (onProgress) onProgress(msg);
        };

        const authDir = path.dirname(this.storagePath);
        if (!fs.existsSync(authDir)) {
            fs.mkdirSync(authDir, { recursive: true });
        }

        if (fs.existsSync(this.storagePath)) {
            log(`Found existing storage state at ${this.storagePath}. Reusing session...`);
            const browser = await chromium.launch({ headless });
            return await browser.newContext({ storageState: this.storagePath });
        }

        log('No valid session state found. Triggering mandatory authentication pre-pass...');

        const username = process.env.TRANE_USER || process.env.TEST_USER;
        const password = process.env.TRANE_PASS || process.env.TEST_PASS;

        log(`Credential Check: TRANE_USER=${username ? 'PRESENT (' + username + ')' : 'MISSING'}, TRANE_PASS=${password ? 'PRESENT' : 'MISSING'}`);

        const browser = await chromium.launch({ headless, slowMo: 100 });
        const context = await browser.newContext();
        const page: Page = await context.newPage();

        if (!username || !password) {
            log('ERROR: Credentials missing in .env file! Set TRANE_USER and TRANE_PASS in .env');
            return context;
        }

        try {
            // 1. Instantiate the existing Page Object
            const loginPage = new LoginPage(page);

            log(`Navigating to login page: ${baseUrl}/login...`);
            await page.goto(`${baseUrl.replace(/\/$/, '')}/login`, { waitUntil: 'domcontentloaded', timeout: 30000 });
            log(`Page loaded. Current URL: ${page.url()}`);

            // 2. Wait for input#login to attached/visible state
            log('Waiting for username input field (input#login)...');
            await loginPage.usernameInput.waitFor({ state: 'attached', timeout: 15000 });

            log(`Entering username: ${username}...`);
            await loginPage.usernameInput.fill(username);

            log('Entering password...');
            await loginPage.passwordInput.waitFor({ state: 'attached', timeout: 10000 });
            await loginPage.passwordInput.fill(password);

            log('Clicking Login button (link element)...');
            await Promise.all([
                page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(err => log(`Navigation notice: ${err.message}`)),
                loginPage.loginButton.click()
            ]);

            log(`Post-login URL: ${page.url()}`);

            // 3. Save state to disk
            await context.storageState({ path: this.storagePath });
            log(`Session successfully saved to ${this.storagePath}!`);

        } catch (err: any) {
            log(`[AUTH ERROR] Authentication failed: ${err.message}`);
            const debugScreenshotPath = path.join(process.cwd(), 'playwright', '.auth', 'login_error.png');
            await page.screenshot({ path: debugScreenshotPath }).catch(() => { });
            log(`Debug screenshot saved to ${debugScreenshotPath}`);
        }

        await page.close();
        return context;
    }
}