import { BrowserContext, Page } from 'playwright';
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import { StepSemanticResolution } from './stage2-reusability.js';
import { AuthBootstrap } from './auth-bootstrap.js';

export interface ElementBlueprint {
    elementName: string;
    targetDescription: string;
    resolvedLocator: string;
    locatorPriority: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
}

export interface LocatorBlueprint {
    stepId: string;
    rawText: string;
    actionType: 'click' | 'fill' | 'select' | 'verify' | 'upload' | 'modal_action';
    componentScope: 'MainPage' | 'FeatureCodeModal' | 'GlobalNav';
    elements: ElementBlueprint[];
    ariaSnapshot?: string;
}

export interface Stage3PerceptionReport {
    featureName: string;
    targetUrl: string;
    totalNewStepsProcessed: number;
    blueprints: LocatorBlueprint[];
}

export class Stage3Perception {
    private openai: OpenAI;

    constructor() {
        this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    public async runPerception(
        resolutions: StepSemanticResolution[],
        customUrl?: string,
        onProgress?: (message: string) => void
    ): Promise<Stage3PerceptionReport> {
        const configPath = path.join(process.cwd(), 'atep.config.json');
        let config = {
            baseUrl: 'https://www.tranehome.com',
            defaultRoute: '/houses/3354024/edit',
            headless: false
        };

        if (fs.existsSync(configPath)) {
            config = { ...config, ...JSON.parse(fs.readFileSync(configPath, 'utf-8')) };
        }

        const targetUrl = customUrl || `${config.baseUrl}${config.defaultRoute}`;
        const targetSteps = resolutions.filter(
            r => r.selectedAction === 'GENERATE_NEW' || r.selectedAction === 'REFACTOR_EXISTING'
        );

        if (onProgress) onProgress(`Initializing authenticated browser session...`);

        // Obtain Playwright BrowserContext directly from AuthBootstrap
        const context: BrowserContext = await AuthBootstrap.getAuthenticatedContext(
            config.headless,
            config.baseUrl,
            onProgress
        );

        // Reuse page or create a single active tab
        const pages = context.pages();
        const page: Page = pages.length > 0 ? pages[0] : await context.newPage();

        let ariaSnapshotText = '';
        try {
            if (onProgress) onProgress(`Navigating authenticated page to ${targetUrl}...`);
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
            await page.waitForLoadState('networkidle').catch(() => { });

            if (onProgress) onProgress('Capturing live authenticated ARIA snapshot...');
            ariaSnapshotText = await page.locator('body').ariaSnapshot().catch(() => '<body> snapshot unavailable');
        } catch (e: any) {
            if (onProgress) onProgress(`Navigation warning: ${e.message}. Reading current page state...`);
            ariaSnapshotText = await page.locator('body').ariaSnapshot().catch(() => '');
        }

        const blueprints: LocatorBlueprint[] = [];

        for (const step of targetSteps) {
            if (onProgress) onProgress(`Extracting multi-element locators for step: "${step.rawText}"...`);

            const systemPrompt = `You are an expert Playwright Test Automation Architect resolving element locators from ARIA snapshots.

Your job is to identify ALL target elements in a Gherkin step (handling compound steps with multiple inputs/buttons).

Extract locators using the P1 -> P5 Hierarchy:
- P1: getByTestId('...')
- P2: getByRole('role', { name: '...' })
- P3: getByLabel('...')
- P4: getByPlaceholder('...')
- P5: locator('css-selector')

Output ONLY a JSON object:
{
  "actionType": "click" | "fill" | "select" | "verify" | "upload" | "modal_action",
  "componentScope": "MainPage" | "FeatureCodeModal" | "GlobalNav",
  "elements": [
    {
      "elementName": "codeInput",
      "targetDescription": "Feature code text field",
      "resolvedLocator": "page.getByRole('textbox', { name: 'Feature Code' })",
      "locatorPriority": "P2"
    },
    {
      "elementName": "cancelButton",
      "targetDescription": "Cancel button on modal",
      "resolvedLocator": "page.getByRole('button', { name: 'Cancel' })",
      "locatorPriority": "P2"
    },
    {
      "elementName": "okButton",
      "targetDescription": "OK button on modal",
      "resolvedLocator": "page.getByRole('button', { name: 'OK' })",
      "locatorPriority": "P2"
    }
  ]
}`;

            const userPayload = {
                stepText: step.rawText,
                keyword: step.keyword,
                ariaSnapshot: ariaSnapshotText
            };

            const completion = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: JSON.stringify(userPayload) }
                ],
                response_format: { type: 'json_object' },
                temperature: 0.1
            });

            const parsed = JSON.parse(completion.choices[0].message.content || '{}');
            const elements: ElementBlueprint[] = parsed.elements || [
                {
                    elementName: 'targetElement',
                    targetDescription: step.rawText,
                    resolvedLocator: `page.getByText("${step.rawText}")`,
                    locatorPriority: 'P2'
                }
            ];

            blueprints.push({
                stepId: step.stepId,
                rawText: step.rawText,
                actionType: parsed.actionType || 'click',
                componentScope: parsed.componentScope || 'MainPage',
                elements,
                // Omit or truncate large ariaSnapshot strings to keep HTTP payloads lightweight
                ariaSnapshot: undefined
            });
        }

        await context.browser()?.close();

        return {
            featureName: 'Home Settings Management',
            targetUrl,
            totalNewStepsProcessed: targetSteps.length,
            blueprints
        };
    }
}