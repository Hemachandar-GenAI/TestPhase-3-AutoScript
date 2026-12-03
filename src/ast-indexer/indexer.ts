import { Project, PropertyDeclaration, MethodDeclaration } from 'ts-morph';
import { FRAMEWORK_RULES } from './rules.config.js';

export interface PageObjectMetadata {
    className: string;
    baseClass: string | null;
    locators: Array<{ name: string; type: string }>;
    methods: Array<{
        name: string;
        returnType: string;
        parameters: Array<{ name: string; type: string }>;
    }>;
}

export class ASTCodeIndexer {
    private project: Project;

    constructor() {
        this.project = new Project({
            tsConfigFilePath: 'tsconfig.json'
        });
    }

    public indexPageObject(filePath: string): PageObjectMetadata | null {
        const sourceFile = this.project.getSourceFile(filePath);
        if (!sourceFile) {
            console.error(`Source file not found: ${filePath}`);
            return null;
        }

        const classDecl = sourceFile.getClasses()[0];
        if (!classDecl) return null;

        const className = classDecl.getName() || 'UnknownClass';
        const baseClass = classDecl.getBaseClass()?.getName() || null;

        // Clean up locator type representation for prompt context optimization
        const locators = classDecl.getProperties().map((prop: PropertyDeclaration) => {
            let typeText = prop.getType().getText();
            if (typeText.includes('Locator')) {
                typeText = 'Locator';
            }
            return {
                name: prop.getName(),
                type: typeText
            };
        });

        // Extract Public Action Methods
        const methods = classDecl.getMethods().map((method: MethodDeclaration) => ({
            name: method.getName(),
            returnType: method.getReturnType().getText(),
            parameters: method.getParameters().map(param => ({
                name: param.getName(),
                type: param.getType().getText()
            }))
        }));

        return {
            className,
            baseClass,
            locators,
            methods
        };
    }

    public generateContextBlueprint(filePath: string): string {
        const metadata = this.indexPageObject(filePath);
        return JSON.stringify(
            {
                rules: FRAMEWORK_RULES,
                referenceModuleMetadata: metadata
            },
            null,
            2
        );
    }
}