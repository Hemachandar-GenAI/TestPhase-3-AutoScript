import * as fs from 'fs';
import * as path from 'path';

export interface StandardizedStep {
    keyword: 'Given' | 'When' | 'Then' | 'And' | 'But';
    rawText: string;
    pattern: string;
    tableData?: string[];
}

export interface StandardizedScenario {
    title: string;
    isOutline: boolean;
    steps: StandardizedStep[];
    examples?: string[];
}

export interface Stage1Response {
    featureName: string;
    backgroundSteps: StandardizedStep[];
    scenarios: StandardizedScenario[];
    standardizedGherkin: string;
    outputPath: string;
}

export class Stage1Standardizer {
    public static process(rawContent: string, fileName: string, outputDir: string = 'features'): Stage1Response {
        const lines = rawContent.split(/\r?\n/);
        let featureName = '';
        const backgroundSteps: StandardizedStep[] = [];
        const scenarios: StandardizedScenario[] = [];

        let currentScenario: StandardizedScenario | null = null;
        let currentStep: StandardizedStep | null = null;
        let inBackground = false;
        let inExamples = false;

        const formattedLines: string[] = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i]?.trim() ?? '';

            if (!line || line.startsWith('#')) {
                continue;
            }

            if (line.startsWith('Feature:')) {
                featureName = line.replace('Feature:', '').trim();
                formattedLines.push(`Feature: ${featureName}\n`);
            } else if (line.startsWith('Background:')) {
                inBackground = true;
                inExamples = false;
                formattedLines.push('  Background:');
            } else if (line.startsWith('Scenario:') || line.startsWith('Scenario Outline:')) {
                inBackground = false;
                inExamples = false;

                if (currentScenario) {
                    scenarios.push(currentScenario);
                }

                const isOutline = line.startsWith('Scenario Outline:');
                const title = line.replace(/Scenario( Outline)?:/, '').trim();

                currentScenario = {
                    title,
                    isOutline,
                    steps: [],
                    examples: isOutline ? [] : undefined
                };

                formattedLines.push(`\n  ${isOutline ? 'Scenario Outline' : 'Scenario'}: ${title}`);
            } else if (line.startsWith('Examples:')) {
                inExamples = true;
                formattedLines.push('    Examples:');
            } else if (this.isStepLine(line)) {
                inExamples = false;
                const step = this.parseStepLine(line);

                if (inBackground) {
                    backgroundSteps.push(step);
                } else if (currentScenario) {
                    currentScenario.steps.push(step);
                }

                currentStep = step;
                formattedLines.push(`    ${step.keyword} ${step.rawText}`);
            } else if (line.startsWith('|')) {
                if (inExamples && currentScenario && currentScenario.examples) {
                    currentScenario.examples.push(line);
                    formattedLines.push(`      ${line}`);
                } else if (currentStep) {
                    if (!currentStep.tableData) {
                        currentStep.tableData = [];
                    }
                    currentStep.tableData.push(line);
                    formattedLines.push(`      ${line}`);
                }
            }
        }

        if (currentScenario) {
            scenarios.push(currentScenario);
        }

        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const outputPath = path.join(outputDir, fileName);
        const standardizedGherkin = formattedLines.join('\n') + '\n';
        fs.writeFileSync(outputPath, standardizedGherkin, 'utf-8');

        return {
            featureName,
            backgroundSteps,
            scenarios,
            standardizedGherkin,
            outputPath
        };
    }

    private static isStepLine(line: string): boolean {
        return /^(Given|When|Then|And|But)\s+/.test(line);
    }

    private static parseStepLine(line: string): StandardizedStep {
        const match = line.match(/^(Given|When|Then|And|But)\s+(.*)$/);
        if (!match || !match[1] || !match[2]) {
            throw new Error(`Invalid Gherkin step line: ${line}`);
        }

        const keyword = match[1] as 'Given' | 'When' | 'Then' | 'And' | 'But';
        const rawText = match[2].trim();
        const pattern = rawText.replace(/"([^"]*)"/g, '{string}');

        return {
            keyword,
            rawText,
            pattern
        };
    }
}