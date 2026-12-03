import { Page, Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';

export class LoginPage extends BasePage {
    readonly usernameInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;
    readonly forgotCredentialsLink: Locator;
    readonly pageHeading: Locator;

    constructor(page: Page) {
        super(page);

        // Tag-scoped locator to resolve duplicate ID collisions (input#login vs a#login)
        this.usernameInput = page.locator('input#login');
        this.passwordInput = page.locator('input#password');

        // P2: getByRole for link styled as a button
        this.loginButton = page.getByRole('link', { name: 'Login' });
        this.forgotCredentialsLink = page.getByRole('link', { name: 'I forgot my Username or Password' });
        this.pageHeading = page.getByRole('heading', { name: 'Subscriber Login' });
    }

    async openLoginPage(): Promise<void> {
        await this.navigateTo('/login');
    }

    async enterUsername(username: string): Promise<void> {
        await this.fillText(this.usernameInput, username);
    }

    async enterPassword(password: string): Promise<void> {
        await this.fillText(this.passwordInput, password);
    }

    async clickLoginButton(): Promise<void> {
        await this.clickElement(this.loginButton);
    }

    async performLogin(username: string, password: string): Promise<void> {
        await this.enterUsername(username);
        await this.enterPassword(password);
        await this.clickLoginButton();
    }
}