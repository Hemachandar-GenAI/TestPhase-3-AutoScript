import OpenAI from 'openai';
import { StepCataloger, ASTStepCatalog } from '../ast-indexer/step-cataloger.js';
import { StandardizedStep, Stage1Response } from './stage1-standardizer.js';

export type ResolutionAction = 'REUSE_EXISTING' | 'ADD_ALIAS' | 'REFACTOR_EXISTING' | 'GENERATE_NEW';

export interface CandidateMatch {
    candidateId: string;
    pattern: string;
    filePath: string;
    lineNumber: number;
    confidenceScore: number;
    matchReasoning: string;
}

export interface StepSemanticResolution {
    stepId: string;
    keyword: 'Given' | 'When' | 'Then' | 'And' | 'But';
    rawText: string;
    occurrenceCount: number;
    classification: 'EXACT_MATCH' | 'SEMANTIC_MATCH' | 'MULTIPLE_MATCHES' | 'PARAM_EXTEND' | 'NEW_STEP';
    recommendedAction: ResolutionAction;
    selectedAction: ResolutionAction;
    candidates: CandidateMatch[];
    selectedCandidateId?: string;
}

export interface Stage2AnalysisReport {
    featureName: string;
    totalRawSteps: number;
    uniqueStepsEvaluated: number;
    exactMatchesCount: number;
    semanticMatchesCount: number;
    newStepsCount: number;
    resolutions: StepSemanticResolution[];
}

export class Stage2Reusability {
    private openai: OpenAI;
    private cataloger: StepCataloger;

    constructor() {
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        this.cataloger = new StepCataloger();
    }

    public async analyzeFeature(stage1Output: Stage1Response): Promise<Stage2AnalysisReport> {
        const catalog: ASTStepCatalog = this.cataloger.getCatalog();

        // Flatten all steps from background and scenarios
        const rawSteps: StandardizedStep[] = [
            ...stage1Output.backgroundSteps,
            ...stage1Output.scenarios.flatMap(s => s.steps)
        ];

        // Deduplicate steps by exact rawText while preserving keyword & occurrence count
        const uniqueStepsMap = new Map<string, { step: StandardizedStep; count: number }>();
        for (const step of rawSteps) {
            const key = `${step.keyword} ${step.rawText}`;
            if (uniqueStepsMap.has(key)) {
                uniqueStepsMap.get(key)!.count += 1;
            } else {
                uniqueStepsMap.set(key, { step, count: 1 });
            }
        }

        const uniqueSteps = Array.from(uniqueStepsMap.values());

        const systemPrompt = `You are an expert Test Automation Architect evaluating Gherkin step reusability for a Playwright-BDD framework.
Your job is to analyze incoming Gherkin steps against an existing codebase step catalog and output a JSON classification report.

### CRITICAL MATCHING INSTRUCTIONS:
1. High Semantic Similarity: Pay close attention to domain intent. 
   - Authentication steps like "I logged in to application" or "I am logged in" are 90%+ SEMANTIC_MATCHES to catalog steps like "I navigate to the Trane Home login page" or "I perform login".
2. Parameter Placeholders:
   - If an incoming step has specific parameters in quotes (e.g., "Home Name"), check if the catalog has a matching parameterized step (e.g., {string}).

### CLASSIFICATION CATEGORIES:
1. EXACT_MATCH (Confidence = 100):
   - Incoming step text matches an existing pattern in catalog identically or via parameter placeholder ({string}, {int}).
   - Recommended Action: "REUSE_EXISTING"

2. SEMANTIC_MATCH / MULTIPLE_MATCHES (Confidence 75 - 99):
   - Same underlying business intent/action, but different phrasing.
   - Recommended Action: "ADD_ALIAS" (or "REUSE_EXISTING")

3. PARAM_EXTEND (Confidence 60 - 74):
   - Same action pattern, but existing step uses hardcoded strings that can be refactored to {string}.
   - Recommended Action: "REFACTOR_EXISTING"

4. NEW_STEP (Confidence < 60):
   - Brand new business action or scoped component action (e.g., clicking a specific modal button).
   - Recommended Action: "GENERATE_NEW"

### OUTPUT REQUIREMENT:
Return ONLY a JSON object formatted as follows:
{
  "resolutions": [
    {
      "stepIndex": 0,
      "rawText": "...",
      "classification": "EXACT_MATCH" | "SEMANTIC_MATCH" | "MULTIPLE_MATCHES" | "PARAM_EXTEND" | "NEW_STEP",
      "recommendedAction": "REUSE_EXISTING" | "ADD_ALIAS" | "REFACTOR_EXISTING" | "GENERATE_NEW",
      "candidates": [
        {
          "candidateId": "cat-step-1",
          "confidenceScore": 95,
          "matchReasoning": "..."
        }
      ]
    }
  ]
}`;

        const userPayload = {
            incomingSteps: uniqueSteps.map((item, idx) => ({
                stepIndex: idx,
                keyword: item.step.keyword,
                text: item.step.rawText
            })),
            existingCatalog: catalog.steps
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

        const parsedResponse = JSON.parse(completion.choices[0].message.content || '{}');
        const llmResolutions = parsedResponse.resolutions || [];

        let exactCount = 0;
        let semanticCount = 0;
        let newCount = 0;

        const resolutions: StepSemanticResolution[] = uniqueSteps.map((item, idx) => {
            const llmItem = llmResolutions.find((r: any) => r.stepIndex === idx) || {};

            const candidates: CandidateMatch[] = (llmItem.candidates || []).map((c: any) => {
                const catEntry = catalog.steps.find(s => s.id === c.candidateId);
                return {
                    candidateId: c.candidateId,
                    pattern: catEntry ? catEntry.pattern : 'Unknown Pattern',
                    filePath: catEntry ? catEntry.filePath : 'Unknown File',
                    lineNumber: catEntry ? catEntry.lineNumber : 0,
                    confidenceScore: c.confidenceScore || 0,
                    matchReasoning: c.matchReasoning || 'Semantic similarity'
                };
            });

            const classification = llmItem.classification || (candidates.length > 0 ? 'SEMANTIC_MATCH' : 'NEW_STEP');
            const recommendedAction: ResolutionAction = llmItem.recommendedAction || (candidates.length > 0 ? 'ADD_ALIAS' : 'GENERATE_NEW');

            if (classification === 'EXACT_MATCH') exactCount++;
            else if (classification === 'NEW_STEP') newCount++;
            else semanticCount++;

            return {
                stepId: `step-${idx + 1}`,
                keyword: item.step.keyword,
                rawText: item.step.rawText,
                occurrenceCount: item.count,
                classification,
                recommendedAction,
                selectedAction: recommendedAction,
                candidates,
                selectedCandidateId: candidates.length > 0 ? candidates[0].candidateId : undefined
            };
        });

        return {
            featureName: stage1Output.featureName,
            totalRawSteps: rawSteps.length,
            uniqueStepsEvaluated: uniqueSteps.length,
            exactMatchesCount: exactCount,
            semanticMatchesCount: semanticCount,
            newStepsCount: newCount,
            resolutions
        };
    }
}