import { Page, expect } from '@playwright/test';

export class HomeSettingsManagementPage {
    constructor(private page: Page) {}

    async clickEditButton() {
        await this.page.getByRole('link', { name: 'Edit' }).click();
    }

    async verifyNavigatedToHomeSettings() {
        await expect(this.page.getByRole('heading', { name: 'Home Settings' })).toBeVisible();
    }

    async verifyHomeInformationHeader() {
        await expect(this.page.getByRole('heading', { name: 'Home Information' })).toBeVisible();
    }

    async verifyOnEditHomeSettingsPage() {
        await expect(this.page.getByRole('heading', { name: 'Home Settings' })).toBeVisible();
        await expect(this.page.getByLabel('Home Name*:')).toBeVisible();
        await expect(this.page.getByLabel('Home Street Address*:')).toBeVisible();
        await expect(this.page.getByLabel('Home City*:')).toBeVisible();
        await expect(this.page.getByRole('combobox', { name: 'Home State*:' })).toBeVisible();
        await expect(this.page.getByLabel('Home Zip Code*:')).toBeVisible();
        await expect(this.page.getByRole('combobox', { name: 'Time Zone*:' })).toBeVisible();
        await expect(this.page.getByRole('link', { name: 'Save Changes' })).toBeVisible();
        await expect(this.page.getByRole('button', { name: 'Choose File' })).toBeVisible();
    }

    async fillHomeNameField(value: string) {
        await this.page.getByLabel('Home Name*:').fill(value);
    }

    async selectHomeState(value: string) {
        await this.page.getByRole('combobox', { name: 'Home State*:' }).selectOption(value);
    }

    async clickSaveChangesButton() {
        await this.page.getByRole('link', { name: 'Save Changes' }).click();
    }

    async verifyUpdatedHomeInformation() {
        await expect(this.page.getByLabel('Home Name*:')).toHaveValue();
        await expect(this.page.getByRole('combobox', { name: 'Country*:' })).toBeVisible();
        await expect(this.page.getByLabel('Home Street Address*:')).toHaveValue();
        await expect(this.page.getByLabel('Home City*:')).toHaveValue();
        await expect(this.page.getByRole('combobox', { name: 'Home State*:' })).toBeVisible();
        await expect(this.page.getByLabel('Home Zip Code*:')).toHaveValue();
        await expect(this.page.getByRole('combobox', { name: 'Time Zone*:' })).toBeVisible();
        await expect(this.page.getByRole('link', { name: 'Save Changes' })).toBeVisible();
    }

    async clickFeatureCodeButton() {
        await this.page.getByRole('link', { name: 'Feature Code' }).click();
    }

    async verifyFeatureCodeModalDisplayed() {
        await expect(this.page.getByRole('heading', { name: 'Please enter your feature code:' })).toBeVisible();
    }

    async verifyFeatureCodeModalElements() {
        await expect(this.page.getByRole('textbox', { name: 'Feature Code' })).toBeVisible();
        await expect(this.page.getByRole('button', { name: 'Cancel' })).toBeVisible();
        await expect(this.page.getByRole('button', { name: 'OK' })).toBeVisible();
    }

    async verifyRemainsOnEditHomeSettingsPage() {
        await expect(this.page.getByRole('heading', { name: 'Home Settings' })).toBeVisible();
    }
}