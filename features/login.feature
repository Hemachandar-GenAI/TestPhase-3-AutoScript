Feature: Subscriber Login Security and Authentication

  Background:
    Given I navigate to the Trane Home login page

  Scenario: Successful login with valid subscriber credentials
    When I fill in the username "user54321" and password "ZXasqw12"
    And I click the Login button
    Then I should be navigated away from the login page

  Scenario: Failed login attempt with invalid subscriber credentials
    When I fill in the username "invalid_user" and password "wrong_password"
    And I click the Login button
    Then I should remain on the login page