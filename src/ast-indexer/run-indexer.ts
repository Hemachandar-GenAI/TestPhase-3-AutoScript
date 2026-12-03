import { ASTCodeIndexer } from './indexer.js';

const indexer = new ASTCodeIndexer();
const result = indexer.generateContextBlueprint('src/pages/modules/LoginPage.ts');

console.log('--- AST STRUCTURAL BLUEPRINT ---');
console.log(result);