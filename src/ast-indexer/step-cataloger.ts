import { Project, StringLiteral, CallExpression } from 'ts-morph';
import * as path from 'path';

export interface RegisteredStep {
    id: string;
    keyword: 'Given' | 'When' | 'Then';
    pattern: string;
    filePath: string;
    lineNumber: number;
    isParameterized: boolean;
}

export interface ASTStepCatalog {
    steps: RegisteredStep[];
    totalPagesIndexed: number;
    totalStepsIndexed: number;
}

export class StepCataloger {
    private project: Project;

    constructor() {
        this.project = new Project({
            tsConfigFilePath: 'tsconfig.json'
        });
    }

    public getCatalog(): ASTStepCatalog {
        const stepFiles = this.project.getSourceFiles('src/steps/**/*.steps.ts');
        const steps: RegisteredStep[] = [];

        let stepCounter = 1;

        for (const sourceFile of stepFiles) {
            const relativePath = path.relative(process.cwd(), sourceFile.getFilePath()).replace(/\\/g, '/');

            sourceFile.forEachDescendant(node => {
                if (node.getKindName() === 'CallExpression') {
                    const callExpr = node as CallExpression;
                    const expressionText = callExpr.getExpression().getText();

                    if (/^(Given|When|Then)$/.test(expressionText)) {
                        const keyword = expressionText as 'Given' | 'When' | 'Then';
                        const args = callExpr.getArguments();

                        if (args.length > 0 && args[0].getKindName() === 'StringLiteral') {
                            const stringArg = args[0] as StringLiteral;
                            const pattern = stringArg.getLiteralValue();
                            const lineNumber = sourceFile.getLineAndColumnAtPos(node.getStart()).line;

                            steps.push({
                                id: `cat-step-${stepCounter++}`,
                                keyword,
                                pattern,
                                filePath: relativePath,
                                lineNumber,
                                isParameterized: /{string}|{int}|{float}/.test(pattern)
                            });
                        }
                    }
                }
            });
        }

        return {
            steps,
            totalPagesIndexed: stepFiles.length,
            totalStepsIndexed: steps.length
        };
    }
}