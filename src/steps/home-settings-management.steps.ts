import { createBdd } from 'playwright-bdd';
import { test, expect } from '../fixtures/page.fixture.js';

const { Given, When, Then } = createBdd(test);

Given('I am on the Edit Home Settings page', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyOnEditHomeSettingsPage();
});

When('I click the Edit button under the home image preview', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.clickEditButton();
});

Then('I should be navigated to the "Home Settings" page', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyNavigatedToHomeSettings();
});

Then('I should see the "HOME INFORMATION" section header on the Edit Home page', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyHomeInformationHeader();
});

When('I fill in the "Home Name" field with "{string}" on the Edit Home page', async ({ homeSettingsManagementPage }, value: string) => {
    await homeSettingsManagementPage.fillHomeNameField(value);
});

When('I fill in the "Home Name" field with "Updated Home" on the Edit Home page', async ({ homeSettingsManagementPage }, value: string) => {
    await homeSettingsManagementPage.fillHomeNameField(value);
});

When('I select "{string}" from the "Home State" dropdown on the Edit Home page', async ({ homeSettingsManagementPage }, state: string) => {
    await homeSettingsManagementPage.selectHomeState(state);
});

When('I click the "Save Changes" button in the Edit Home module', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.clickSaveChangesButton();
});

Then('the updated home information values should persist on the Edit Home page', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyUpdatedHomeInformation();
});

Then('I should remain on the Edit Home Settings page', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyRemainsOnEditHomeSettingsPage();
});

When('I click the "Feature Code" button in the Edit Home module', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.clickFeatureCodeButton();
});

Then('a modal popup should be displayed with title "Please enter your feature code:"', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyFeatureCodeModalDisplayed();
});

Then('I should see an input text field with Cancel and OK buttons on the Feature Code modal', async ({ homeSettingsManagementPage }) => {
    await homeSettingsManagementPage.verifyFeatureCodeModalElements();
});