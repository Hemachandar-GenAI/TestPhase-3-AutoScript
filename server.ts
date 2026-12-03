import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import * as fs from 'fs';
import * as path from 'path';
import { Stage1Standardizer, Stage1Response } from './src/orchestrator/stage1-standardizer.js';
import { Stage2Reusability, Stage2AnalysisReport } from './src/orchestrator/stage2-reusability.js';
import 'dotenv/config';
import { Stage3Perception, Stage3PerceptionReport } from './src/orchestrator/stage3-perception.js';

import { Stage4Synthesis, Stage4SynthesisReport } from './src/orchestrator/stage4-synthesis.js';

let currentStage4Report: Stage4SynthesisReport | null = null;

let currentStage3Report: Stage3PerceptionReport | null = null;

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

let currentStage1Result: Stage1Response | null = null;
let currentStage2Report: Stage2AnalysisReport | null = null;

wss.on('connection', (ws: WebSocket) => {
    console.log('[ATEP SERVER] Canvas UI connected via WebSocket.');
    ws.send(JSON.stringify({ type: 'SYSTEM_STATUS', message: 'Connected to ATEP Orchestrator Server' }));
});

const broadcast = (data: object) => {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
};

// API Endpoint 1: List Raw Feature Files
app.get('/api/raw-features', (req, res) => {
    const dir = path.join(process.cwd(), 'raw-feature');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.feature'));
    res.json({ files });
});

// API Endpoint 2: Get Raw Feature Content
app.get('/api/raw-feature/:filename', (req, res) => {
    const filePath = path.join(process.cwd(), 'raw-feature', req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ content });
});

// API Endpoint 3: Execute Stage 1
app.post('/api/stage1/standardize', (req, res) => {
    try {
        const { rawContent, filename } = req.body;
        broadcast({ type: 'STAGE_PROGRESS', stage: 1, status: 'RUNNING', message: `Standardizing ${filename}...` });

        const result = Stage1Standardizer.process(rawContent, filename);
        currentStage1Result = result;

        broadcast({ type: 'STAGE_PROGRESS', stage: 1, status: 'COMPLETED', result });
        res.json({ success: true, result });
    } catch (error: any) {
        broadcast({ type: 'STAGE_PROGRESS', stage: 1, status: 'FAILED', error: error.message });
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/stage2/analyze', async (req, res) => {
    try {
        // Fallback: If memory state was reset on server restart, re-process default feature
        if (!currentStage1Result) {
            const rawPath = path.join(process.cwd(), 'raw-feature', 'edithomesetting.feature');
            if (fs.existsSync(rawPath)) {
                const rawContent = fs.readFileSync(rawPath, 'utf-8');
                currentStage1Result = Stage1Standardizer.process(rawContent, 'edithomesetting.feature');
            } else {
                return res.status(400).json({ error: 'Run Stage 1 before running Stage 2 analysis' });
            }
        }

        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'RUNNING', message: 'Analyzing step reusability via gpt-4o-mini...' });

        const stage2 = new Stage2Reusability();
        const report = await stage2.analyzeFeature(currentStage1Result);
        currentStage2Report = report;

        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'COMPLETED', report });
        res.json({ success: true, report });
    } catch (error: any) {
        console.error('[STAGE 2 ERROR]', error);
        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'FAILED', error: error.message });
        res.status(500).json({ error: error.message });
    }
});

// API Endpoint 4: Execute Stage 2 (Analyze Reusability with OpenAI gpt-4o-mini)
app.post('/api/stage2/analyze', async (req, res) => {
    try {
        if (!currentStage1Result) {
            return res.status(400).json({ error: 'Run Stage 1 before running Stage 2 analysis' });
        }

        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'RUNNING', message: 'Analyzing step reusability via gpt-4o-mini...' });

        const stage2 = new Stage2Reusability();
        const report = await stage2.analyzeFeature(currentStage1Result);
        currentStage2Report = report;

        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'COMPLETED', report });
        res.json({ success: true, report });
    } catch (error: any) {
        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'FAILED', error: error.message });
        res.status(500).json({ error: error.message });
    }
});


// API Endpoint: Execute Stage 3 Perception
app.post('/api/stage3/perceive', async (req, res) => {
    try {
        const { targetUrl } = req.body;

        if (!currentStage2Report) {
            return res.status(400).json({ error: 'Run Stage 2 and confirm resolutions before Stage 3 perception' });
        }

        broadcast({ type: 'STAGE_PROGRESS', stage: 3, status: 'RUNNING', message: 'Launching Playwright DOM perception runner...' });

        const perception = new Stage3Perception();
        const report = await perception.runPerception(
            currentStage2Report.resolutions,
            targetUrl,
            (msg) => broadcast({ type: 'STAGE_PROGRESS', stage: 3, status: 'RUNNING', message: msg })
        );

        currentStage3Report = report;

        broadcast({ type: 'STAGE_PROGRESS', stage: 3, status: 'COMPLETED', report });
        res.json({ success: true, report });
    } catch (error: any) {
        console.error('[STAGE 3 ERROR]', error);
        broadcast({ type: 'STAGE_PROGRESS', stage: 3, status: 'FAILED', error: error.message });
        res.status(500).json({ error: error.message });
    }
});

// API Endpoint: Confirm Stage 3 Blueprints
app.post('/api/stage3/confirm', (req, res) => {
    try {
        const { blueprints } = req.body;
        if (currentStage3Report) {
            currentStage3Report.blueprints = blueprints;
        }
        broadcast({ type: 'STAGE_PROGRESS', stage: 3, status: 'CONFIRMED', message: 'Stage 3 element blueprints saved. Ready for Stage 4 Synthesis.' });
        res.json({ success: true, message: 'Blueprints confirmed successfully' });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});



// API Endpoint 5: Confirm Stage 2 Choices
app.post('/api/stage2/confirm', (req, res) => {
    try {
        const { resolutions } = req.body;
        if (currentStage2Report) {
            currentStage2Report.resolutions = resolutions;
        }
        broadcast({ type: 'STAGE_PROGRESS', stage: 2, status: 'CONFIRMED', message: 'Stage 2 resolutions saved. Ready for Stage 3 Perception.' });
        res.json({ success: true, message: 'Resolutions confirmed successfully' });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});



// API Endpoint: Execute Stage 4 Code Synthesis
app.post('/api/stage4/synthesize', async (req, res) => {
    try {
        if (!currentStage1Result || !currentStage2Report || !currentStage3Report) {
            return res.status(400).json({
                error: 'Must execute Stages 1, 2, and 3 before running Stage 4 Code Synthesis'
            });
        }

        broadcast({ type: 'STAGE_PROGRESS', stage: 4, status: 'RUNNING', message: 'Synthesizing Page Object and Step Definition TypeScript artifacts...' });

        const synthesis = new Stage4Synthesis();
        const report = await synthesis.synthesizeCode(
            currentStage1Result,
            currentStage2Report.resolutions,
            currentStage3Report.blueprints
        );

        currentStage4Report = report;

        broadcast({ type: 'STAGE_PROGRESS', stage: 4, status: 'COMPLETED', report });
        res.json({ success: true, report });
    } catch (error: any) {
        console.error('[STAGE 4 ERROR]', error);
        broadcast({ type: 'STAGE_PROGRESS', stage: 4, status: 'FAILED', error: error.message });
        res.status(500).json({ error: error.message });
    }
});



server.listen(port, () => {
    console.log(`\n==================================================`);
    console.log(`  ATEP Orchestrator Server listening on http://localhost:${port}`);
    console.log(`==================================================\n`);
});