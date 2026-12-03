
npm init -y


npm install -D @playwright/test playwright-bdd  ts-morph ts-node @types/node
npm install -D typescript@~5.9.0
so that : typescript-eslint supported range 4.8.4 – 6.0.x

npm install -D eslint prettier typescript-eslint

npm install -D tsx
npx ts-node --esm src/ast-indexer/run-indexer.ts





Auto-Test-Framework/
└── src/
    ├── ast-indexer/            # [Stage 2 Engine] ts-morph AST step & POM catalog
    │   ├── indexer.ts
    │   └── rules.config.ts
    ├── perception/             # [Stage 3 Engine] Playwright live DOM interrogator
    │   ├── element-evaluator.ts
    │   └── perception-engine.ts
    ├── synthesizer/            # [Stage 4 Engine] Multi-pass code generator
    │   ├── pom-synthesizer.ts
    │   └── step-synthesizer.ts
    └── orchestrator/           # Pipeline Orchestration & Stage Handlers
        ├── feature-standardizer.ts  # [Stage 1] Feature syntax normalizer
        ├── intent-resolver.ts      # [Stage 2] LLM semantic match & alias matrix
        ├── pipeline-types.ts       # Shared data schemas between stages
        └── atep-runner.ts          # Master CLI / Orchestrator entry point





        npm install express cors ws
        npm install -D @types/express @types/cors @types/ws


        npx tsx server.ts [sepeate cmd]

        npm create vite@latest ui -- --template react-ts [in seperate CMD]

        cd ui
npm install
npm install lucide-react clsx tailwind-merge
 npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p

npm install dotenv

npx tsx server.ts // npx tsx watch server.ts

cd ui
npm run dev
http://localhost:3001/
http://localhost:5173/


npm install openai



