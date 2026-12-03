import { HomeSettingsManagementPage } from '../pages/modules/HomeSettingsManagementPage.js';


import { test as base } from 'playwright-bdd';
import { LoginPage } from '../pages/modules/LoginPage.js';


type PageFixtures = {
  homeSettingsManagementPage: HomeSettingsManagementPage;
  
    loginPage: LoginPage;
};

export const test = base.extend<PageFixtures>({
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
  homeSettingsManagementPage: async ({ page }, use) => {
    await use(new HomeSettingsManagementPage(page));
  },
});

export { expect } from '@playwright/test';