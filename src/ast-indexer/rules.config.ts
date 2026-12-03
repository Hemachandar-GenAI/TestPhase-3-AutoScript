export interface LocatorRule {
    priority: number;
    strategy: string;
    pattern: string;
    useCase: string;
    fallbackCriteria?: string;
}

export const FRAMEWORK_RULES = {
    locatorHierarchy: [
        {
            priority: 1,
            strategy: 'getByTestId',
            pattern: "page.getByTestId('...')",
            useCase: 'Used whenever data-testid, data-test, or data-cy attributes are present in the DOM.'
        },
        {
            priority: 2,
            strategy: 'getByRole',
            pattern: "page.getByRole('role', { name: '...' })",
            useCase: 'Used for interactive elements like buttons, links, checkboxes, headings, and dialogs.'
        },
        {
            priority: 3,
            strategy: 'getByLabel / getByPlaceholder',
            pattern: "page.getByLabel('...') / page.getByPlaceholder('...')",
            useCase: 'Used for form input controls (textboxes, textareas, selects).',
            fallbackCriteria: 'ONLY use getByLabel if the label is a native <label> tag, aria-label, or aria-labelledby. If label text is inside generic <div>/<span> tags, fall back to Priority 5 (input#id or name).'
        },
        {
            priority: 4,
            strategy: 'getByText',
            pattern: "page.getByText('...')",
            useCase: 'Used for static text assertions or unique text element validation.'
        },
        {
            priority: 5,
            strategy: 'CSS Selector (Fallback)',
            pattern: "page.locator('tag#id') or page.locator('[name=\"...\"]')",
            useCase: 'Used when P1-P4 are unavailable or when form inputs lack true semantic labels. ALWAYS scope with tag name (e.g., input#login) if duplicate IDs exist.'
        }
    ] as LocatorRule[],

    domPerceptionRules: {
        duplicateIdDisambiguation: 'When raw IDs collide across multiple DOM tags (e.g., <input id="login"> and <a id="login">), ALWAYS prefix the CSS selector with its tag name: input#login or a#login.',
        pseudoLabels: 'Treat generic <div> or <span> elements containing text near inputs as non-semantic labels. Use explicit input#id or [name] instead of getByLabel.',
        linkButtons: 'Anchor <a> tags styled visually as buttons MUST be located using page.getByRole("link", { name: "..." }) or page.locator("a#id").'
    },

    codingStandards: {
        baseClassInheritance: 'All Page Objects MUST extend BasePage.',
        locatorDeclaration: 'All locators MUST be declared as readonly properties in the class constructor.',
        actionWrappers: 'Methods MUST use BasePage action wrappers (e.g., this.fillText, this.clickElement).',
        moduleImports: 'All relative module imports MUST use explicit .js extensions under ESM resolution.',
        fixtureInjection: 'Page instances MUST be injected via page.fixture.ts test extension.'
    }
};