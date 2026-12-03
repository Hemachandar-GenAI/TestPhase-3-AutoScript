import { createBdd } from 'playwright-bdd';
import { test, expect } from '../fixtures/page.fixture.js';

const { Given, When, Then } = createBdd(test);

Given('I navigate to the Trane Home login page', async ({ loginPage }) => {
    await loginPage.openLoginPage();
});

When(
    'I fill in the username {string} and password {string}',
    async ({ loginPage }, username: string, password: string) => {
        await loginPage.enterUsername(username);
        await loginPage.enterPassword(password);
    }
);

When('I click the Login button', async ({ loginPage }) => {
    await loginPage.clickLoginButton();
});

Then('I should be navigated away from the login page', async ({ page }) => {
    await expect(page).not.toHaveURL(/.*\/login$/);
});

Then('I should remain on the login page', async ({ page }) => {
    await expect(page).toHaveURL(/.*\/login$/);
});