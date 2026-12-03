Feature: Home Settings Management



Scenario: Navigate to Edit Home Settings page via Edit button
When I click the Edit button under the home image preview
Then I should be navigated to the "Home Settings" page
And I should see the "HOME INFORMATION" section header on the Edit Home page

Scenario: Successfully update and save valid home information in Edit Home module
Given I am on the Edit Home Settings page
When I fill in the "Home Name" field with "My New Home" on the Edit Home page
And I select "California" from the "Home State" dropdown on the Edit Home page
And I click the "Save Changes" button in the Edit Home module
Then the updated home information values should persist on the Edit Home page

Scenario: Page remains on Edit Home Settings after saving changes
Given I am on the Edit Home Settings page
When I fill in the "Home Name" field with "Updated Home" on the Edit Home page
And I click the "Save Changes" button in the Edit Home module
Then I should remain on the Edit Home Settings page
Scenario: Open Feature Code modal form from Edit Home page

Given I am on the Edit Home Settings page
When I click the "Feature Code" button in the Edit Home module
Then a modal popup should be displayed with title "Please enter your feature code:"
And I should see an input text field with Cancel and OK buttons on the Feature Code modal
