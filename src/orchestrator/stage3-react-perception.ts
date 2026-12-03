import OpenAI from 'openai';
import { Page } from '@playwright/test';
import { Stage3ReActPerception } from './stage3-react-perception.js';

export interface LocatorItem {
    strategy: string;
    value: string;
    priority: number;
}

export interface LocatorBlueprint {
    stepText: string;
    keyword: string;
    targetElement: string;
    locators: LocatorItem[];
    suggestedAction: string;
    componentScope: string;
}

export interface Stage3PerceptionReport {
    targetUrl: string;
    blueprints: LocatorBlueprint[];
    rawAriaSnapshot: string;
}

export class Stage3Perception {
    private openai: OpenAI;
    private reactPerception: Stage3ReActPerception;

    constructor() {
        this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        this.reactPerception = new Stage3ReActPerception();
    }

    public async perceivePage(
        page: Page,
        targetUrl: string,
        stepsToPerceive: Array<{ text: string; keyword: string }>,
        featureName: string
    ): Promise<Stage3PerceptionReport> {
        console.log(`[Stage 3] Navigating to ${targetUrl}...`);
        await page.goto(targetUrl, { waitUntil: 'networkidle' });

        // Phase A: Static ARIA Snapshot Pass
        const ariaSnapshot = await page.locator('body').ariaSnapshot();
        const blueprints: LocatorBlueprint[] = [];

        for (const step of stepsToPerceive) {
            console.log(`[Stage 3 Phase A] Evaluating static snapshot for step: "${step.text}"`);

            const staticPrompt = `Analyze the given ARIA snapshot for Gherkin Step: "${step.text}" (${step.keyword}).
ARIA Snapshot:
${ariaSnapshot}

If element exists in this static DOM, return JSON:
{
  "found": true,
  "blueprint": {
    "stepText": "${step.text}",
    "keyword": "${step.keyword}",
    "targetElement": "element name",
    "locators": [{"strategy": "getByRole/getByLabel", "value": "...", "priority": 1}],
    "suggestedAction": "click|fill|verify",
    "componentScope": "MainPage"
  }
}

If element is NOT present in this static snapshot (e.g. requires interacting with popups/modals), return:
{ "found": false }`;

            const completion = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [{ role: 'system', content: staticPrompt }],
                response_format: { type: 'json_object' },
                temperature: 0.1
            });

            const res = JSON.parse(completion.choices[0].message.content || '{}');

            if (res.found && res.blueprint) {
                blueprints.push(res.blueprint);
            } else {
                // Phase B: Trigger ReAct Interactive Loop for dynamic/modal steps
                console.log(`[Stage 3 Phase B] Element missing from static snapshot. Handoff to ReAct Loop...`);
                const reactBlueprint = await this.reactPerception.exploreAndPerceive(page, step.text, step.keyword, featureName);
                if (reactBlueprint) {
                    blueprints.push(reactBlueprint);
                } else {
                    // Fallback safeguard if element still cannot be found
                    blueprints.push({
                        stepText: step.text,
                        keyword: step.keyword,
                        targetElement: 'Unknown Element',
                        locators: [{ strategy: 'getByText', value: step.text, priority: 5 }],
                        suggestedAction: 'verify',
                        componentScope: 'MainPage'
                    });
                }
            }
        }

        return {
            targetUrl,
            blueprints,
            rawAriaSnapshot: ariaSnapshot
        };
    }
}