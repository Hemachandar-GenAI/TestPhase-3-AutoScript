import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import { Stage1Response } from './stage1-standardizer.js';
import { StepSemanticResolution } from './stage2-reusability.js';
import { LocatorBlueprint } from './stage3-perception.js';

export interface GeneratedFileArtifact {
    fileName: string;
    filePath: string;
    fileType: 'page_object' | 'step_definition' | 'fixture';
    content: string;
}

export interface Stage4SynthesisReport {
    featureName: string;
    generatedArtifacts: GeneratedFileArtifact[];
}

export class Stage4Synthesis {
    private openai: OpenAI;

    constructor() {
        this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    private toPascalCase(str: string): string {
        return str
            .replace(/[^a-zA-Z0-9\s]/g, '')
            .split(/\s+/)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
            .join('');
    }

    private toKebabCase(str: string): string {
        return str
            .replace(/[^a-zA-Z0-9\s]/g, '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '-');
    }

    private updateFixtureFileSafely(className: string, fixtureName: string, fixturesDir: string): string {
        const fixturePath = path.join(fixturesDir, 'page.fixture.ts');

        if (!fs.existsSync(fixturePath)) {
            const initialContent = `import { test as base } from 'playwright-bdd';
import { ${className} } from '../pages/modules/${className}.js';

type PageFixtures = {
  ${fixtureName}: ${className};
};

export const test = base.extend<PageFixtures>({
  ${fixtureName}: async ({ page }, use) => {
    await use(new ${className}(page));
  },
});

export { expect } from '@playwright/test';
`;
            fs.writeFileSync(fixturePath, initialContent, 'utf-8');
            return initialContent;
        }

        let fileContent = fs.readFileSync(fixturePath, 'utf-8');

        // 1. Ensure Import Exists
        const importLine = `import { ${className} } from '../pages/modules/${className}.js';`;
        if (!fileContent.includes(importLine)) {
            fileContent = `${importLine}\n${fileContent}`;
        }

        // 2. Ensure Type Declaration Exists
        const typeSignature = `${fixtureName}: ${className};`;
        if (!fileContent.includes(typeSignature)) {
            fileContent = fileContent.replace(
                /type PageFixtures = {/,
                `type PageFixtures = {\n  ${typeSignature}`
            );
        }

        // 3. Ensure Fixture Factory Function Exists in base.extend with comma separation
        if (!fileContent.includes(`${fixtureName}: async`)) {
            const extendStartIndex = fileContent.indexOf('base.extend<PageFixtures>({');
            if (extendStartIndex !== -1) {
                const closingBraceIndex = fileContent.indexOf('});', extendStartIndex);
                if (closingBraceIndex !== -1) {
                    const beforeClosing = fileContent.slice(0, closingBraceIndex).trimEnd();
                    const needsComma = !beforeClosing.endsWith(',');
                    const comma = needsComma ? ',' : '';

                    fileContent =
                        beforeClosing +
                        `${comma}\n  ${fixtureName}: async ({ page }, use) => {\n    await use(new ${className}(page));\n  },\n` +
                        fileContent.slice(closingBraceIndex);
                }
            }
        }

        fs.writeFileSync(fixturePath, fileContent, 'utf-8');
        return fileContent;
    }

    public async synthesizeCode(
        stage1Output: Stage1Response,
        stage2Resolutions: StepSemanticResolution[],
        stage3Blueprints: LocatorBlueprint[]
    ): Promise<Stage4SynthesisReport> {
        const pagesDir = path.join(process.cwd(), 'src', 'pages', 'modules');
        const stepsDir = path.join(process.cwd(), 'src', 'steps');
        const fixturesDir = path.join(process.cwd(), 'src', 'fixtures');

        if (!fs.existsSync(pagesDir)) fs.mkdirSync(pagesDir, { recursive: true });
        if (!fs.existsSync(stepsDir)) fs.mkdirSync(stepsDir, { recursive: true });
        if (!fs.existsSync(fixturesDir)) fs.mkdirSync(fixturesDir, { recursive: true });

        const baseName = stage1Output.featureName || 'AutomatedFeature';
        const className = `${this.toPascalCase(baseName)}Page`;
        const pageFileName = `${className}.ts`;
        const stepFileName = `${this.toKebabCase(baseName)}.steps.ts`;
        const fixtureName = className.charAt(0).toLowerCase() + className.slice(1);

        const targetSteps = stage2Resolutions.filter(
            r => r.selectedAction === 'GENERATE_NEW' || r.selectedAction === 'REFACTOR_EXISTING'
        );

        const systemPrompt = `You are a Principal Test Automation Architect generating 100% complete, executable TypeScript code for a Playwright-BDD framework.

CRITICAL ARCHITECTURAL RULES:

1. PAGE OBJECT CLASS ("${className}.ts"):
   - Import Page and expect: import { Page, expect } from '@playwright/test';
   - Class name MUST be: export class ${className} { constructor(private page: Page) {} }
   - EVERY method called in step definitions MUST be explicitly defined here.
   - Use Playwright expect assertions (e.g. await expect(this.page.getByRole(...)).toBeVisible()).

2. STEP DEFINITION FILE ("${stepFileName}"):
   - Must import createBdd from 'playwright-bdd': import { createBdd } from 'playwright-bdd';
   - Must import test fixture: import { test, expect } from '../fixtures/page.fixture.js';
   - MUST initialize createBdd with test: const { Given, When, Then } = createBdd(test);
   - Inject fixture parameter into step callbacks: async ({ ${fixtureName} }) => { await ${fixtureName}.method(); }
   - ALWAYS include double quotes around {string} parameters in pattern definitions when matching Gherkin quoted strings (e.g., When('I fill in the "{string}" field with "{string}"...', async ({ ${fixtureName} }, field: string, val: string) => ...)).
   - Support DataTable parameters where applicable (e.g., dataTable.rowsHash()).
   - ZERO PLACEHOLDERS OR TODO COMMENTS.

3. NO DUPLICATE STEP PATTERNS:
   - NEVER generate duplicate step definition patterns across Given/When/Then for identical text templates.
   - Combine duplicate patterns into a single When(...) or Given(...) handler.

Return ONLY a JSON object:
{
  "pageObjectCode": "// Complete TypeScript Page Object class...",
  "stepDefCode": "// Complete TypeScript Step Definition file..."
}`;

        const userPayload = {
            featureName: stage1Output.featureName,
            className,
            fixtureName,
            targetSteps,
            blueprints: stage3Blueprints
        };

        const completion = await this.openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: JSON.stringify(userPayload) }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.1,
            max_tokens: 4000
        });

        const parsed = JSON.parse(completion.choices[0].message.content || '{}');

        const pageObjectPath = path.join(pagesDir, pageFileName);
        const stepDefPath = path.join(stepsDir, stepFileName);

        const pageObjectContent = parsed.pageObjectCode || '';
        const stepDefContent = parsed.stepDefCode || '';

        fs.writeFileSync(pageObjectPath, pageObjectContent, 'utf-8');
        fs.writeFileSync(stepDefPath, stepDefContent, 'utf-8');

        const updatedFixtureContent = this.updateFixtureFileSafely(className, fixtureName, fixturesDir);

        return {
            featureName: stage1Output.featureName,
            generatedArtifacts: [
                {
                    fileName: pageFileName,
                    filePath: pageObjectPath,
                    fileType: 'page_object',
                    content: pageObjectContent
                },
                {
                    fileName: stepFileName,
                    filePath: stepDefPath,
                    fileType: 'step_definition',
                    content: stepDefContent
                },
                {
                    fileName: 'page.fixture.ts',
                    filePath: path.join(fixturesDir, 'page.fixture.ts'),
                    fileType: 'fixture',
                    content: updatedFixtureContent
                }
            ]
        };
    }
}