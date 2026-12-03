import { Page, Locator, expect } from '@playwright/test';

export abstract class BasePage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async navigateTo(path: string = ''): Promise<void> {
        await this.page.goto(path, { waitUntil: 'domcontentloaded' });
    }

    async fillText(locator: Locator, text: string): Promise<void> {
        await locator.waitFor({ state: 'visible' });
        await locator.clear();
        await locator.fill(text);
    }

    async clickElement(locator: Locator): Promise<void> {
        await locator.waitFor({ state: 'visible' });
        await locator.click();
    }

    async verifyElementVisible(locator: Locator): Promise<void> {
        await expect(locator).toBeVisible();
    }
}