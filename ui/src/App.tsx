import React, { useState, useEffect } from 'react';
import { FileText, RefreshCw, Layers, ShieldCheck, Cpu } from 'lucide-react';
import { Stage2View } from './components/Stage2View';
import type { Stage2AnalysisReport, StepSemanticResolution } from './components/Stage2View';
import { Stage3View } from './components/Stage3View';
import type { Stage3PerceptionReport, LocatorBlueprint } from './components/Stage3View';
import { Stage4View } from './components/Stage4View';
import type { Stage4SynthesisReport } from './components/Stage4View';

interface Stage1Result {
    featureName: string;
    backgroundSteps: any[];
    scenarios: any[];
    standardizedGherkin: string;
    outputPath: string;
}

export default function App() {
    const [rawFiles, setRawFiles] = useState<string[]>([]);
    const [selectedFile, setSelectedFile] = useState<string>('');
    const [rawContent, setRawContent] = useState<string>('');
    const [stage1Result, setStage1Result] = useState<Stage1Result | null>(null);
    const [stage2Report, setStage2Report] = useState<Stage2AnalysisReport | null>(null);
    const [stage3Report, setStage3Report] = useState<Stage3PerceptionReport | null>(null);
    const [stage4Report, setStage4Report] = useState<Stage4SynthesisReport | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [activeStage, setActiveStage] = useState<number>(1);
    const [logs, setLogs] = useState<string[]>(['[ATEP UI] Dashboard initialized. Connected to orchestrator.']);

    useEffect(() => {
        fetchRawFiles();
        const ws = new WebSocket('ws://localhost:3001');
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.message) {
                setLogs(prev => [...prev, `[WS] ${data.message}`]);
            }
        };
        return () => ws.close();
    }, []);

    const fetchRawFiles = async () => {
        try {
            const res = await fetch('http://localhost:3001/api/raw-features');
            const data = await res.json();
            setRawFiles(data.files || []);
            if (data.files && data.files.length > 0) {
                handleFileSelect(data.files[0]);
            }
        } catch (err) {
            console.error('Failed to fetch raw files:', err);
        }
    };

    const handleFileSelect = async (filename: string) => {
        setSelectedFile(filename);
        try {
            const res = await fetch(`http://localhost:3001/api/raw-feature/${filename}`);
            const data = await res.json();
            setRawContent(data.content || '');
        } catch (err) {
            console.error('Failed to load file content:', err);
        }
    };

    const runStage1 = async () => {
        setLoading(true);
        setLogs(prev => [...prev, `[STAGE 1] Running standardization on ${selectedFile}...`]);
        try {
            const res = await fetch('http://localhost:3001/api/stage1/standardize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rawContent, filename: selectedFile })
            });
            const data = await res.json();
            if (data.success) {
                setStage1Result(data.result);
                setLogs(prev => [...prev, `[STAGE 1 SUCCESS] Saved to ${data.result.outputPath}`]);
                setActiveStage(2);
            }
        } catch (err: any) {
            setLogs(prev => [...prev, `[STAGE 1 ERROR] ${err.message}`]);
        } finally {
            setLoading(false);
        }
    };

    const runStage2Analysis = async () => {
        setLoading(true);
        setLogs(prev => [...prev, '[STAGE 2] Running LLM reusability analysis via gpt-4o-mini...']);
        try {
            const res = await fetch('http://localhost:3001/api/stage2/analyze', { method: 'POST' });
            const data = await res.json();
            if (data.success) {
                setStage2Report(data.report);
                setLogs(prev => [...prev, `[STAGE 2 SUCCESS] Evaluated ${data.report.uniqueStepsEvaluated} unique steps.`]);
            }
        } catch (err: any) {
            setLogs(prev => [...prev, `[STAGE 2 ERROR] ${err.message}`]);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmStage2 = async (resolutions: StepSemanticResolution[]) => {
        try {
            const res = await fetch('http://localhost:3001/api/stage2/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resolutions })
            });
            const data = await res.json();
            if (data.success) {
                setLogs(prev => [...prev, '[STAGE 2 CONFIRMED] Saved choices. Ready for Stage 3 Perception.']);
                setActiveStage(3);
            }
        } catch (err: any) {
            setLogs(prev => [...prev, `[STAGE 2 CONFIRM ERROR] ${err.message}`]);
        }
    };

    const runStage3Perception = async (targetUrl: string) => {
        setLoading(true);
        setLogs(prev => [...prev, '[STAGE 3] Launching Playwright DOM perception session...']);
        try {
            const res = await fetch('http://localhost:3001/api/stage3/perceive', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targetUrl })
            });
            const data = await res.json();
            if (data.success) {
                setStage3Report(data.report);
                setLogs(prev => [...prev, `[STAGE 3 SUCCESS] Extracted ${data.report.blueprints.length} locator blueprints.`]);
            }
        } catch (err: any) {
            setLogs(prev => [...prev, `[STAGE 3 ERROR] ${err.message}`]);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmStage3 = async (blueprints: LocatorBlueprint[]) => {
        try {
            const res = await fetch('http://localhost:3001/api/stage3/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blueprints })
            });
            const data = await res.json();
            if (data.success) {
                setLogs(prev => [...prev, '[STAGE 3 CONFIRMED] Saved locator blueprints. Ready for Stage 4 Synthesis.']);
                setActiveStage(4);
            }
        } catch (err: any) {
            setLogs(prev => [...prev, `[STAGE 3 CONFIRM ERROR] ${err.message}`]);
        }
    };

    const runStage4Synthesis = async () => {
        setLoading(true);
        setLogs(prev => [...prev, '[STAGE 4] Synthesizing Page Object and Step Definition TypeScript artifacts...']);
        try {
            const res = await fetch('http://localhost:3001/api/stage4/synthesize', { method: 'POST' });
            const data = await res.json();
            if (data.success) {
                setStage4Report(data.report);
                setLogs(prev => [...prev, `[STAGE 4 SUCCESS] Generated ${data.report.generatedArtifacts.length} TypeScript code artifacts.`]);
            }
        } catch (err: any) {
            setLogs(prev => [...prev, `[STAGE 4 ERROR] ${err.message}`]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-screen bg-canvas text-slate-100 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="border-b border-border bg-panel/50 px-6 py-4 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-3">
                    <Cpu className="w-7 h-7 text-blue-500" />
                    <div>
                        <h1 className="text-lg font-bold tracking-wide">ATEP Orchestrator Canvas</h1>
                        <p className="text-xs text-slate-400">Autonomous Test Engineering Platform</p>
                    </div>
                </div>

                {/* Pipeline Stage Tabs */}
                <div className="flex items-center gap-2">
                    {[
                        { id: 1, label: '1. Standardizer' },
                        { id: 2, label: '2. Reusability' },
                        { id: 3, label: '3. Perception' },
                        { id: 4, label: '4. Synthesis' },
                        { id: 5, label: '5. Self-Healing' },
                    ].map(s => (
                        <button
                            key={s.id}
                            onClick={() => setActiveStage(s.id)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeStage === s.id
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                                    : 'bg-panel border border-border text-slate-400 hover:text-slate-200'
                                }`}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            </header>

            {/* Main Stage View Switcher */}
            <div className="flex-1 p-6 overflow-hidden flex flex-col">
                {activeStage === 1 && (
                    <div className="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
                        <div className="col-span-5 bg-panel border border-border rounded-xl p-5 flex flex-col gap-4">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div className="flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-blue-400" />
                                    <h2 className="font-semibold text-sm">Raw Feature Input</h2>
                                </div>
                                <button onClick={fetchRawFiles} className="text-slate-400 hover:text-white p-1">
                                    <RefreshCw className="w-4 h-4" />
                                </button>
                            </div>

                            <select
                                value={selectedFile}
                                onChange={(e) => handleFileSelect(e.target.value)}
                                className="w-full bg-canvas border border-border rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                            >
                                {rawFiles.map(f => (
                                    <option key={f} value={f}>{f}</option>
                                ))}
                            </select>

                            <textarea
                                value={rawContent}
                                onChange={(e) => setRawContent(e.target.value)}
                                className="flex-1 bg-canvas border border-border rounded-lg p-3 font-mono text-xs text-slate-300 focus:outline-none focus:border-blue-500 resize-none"
                                placeholder="Paste or edit raw Gherkin feature here..."
                            />

                            <button
                                onClick={runStage1}
                                disabled={loading || !rawContent}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                            >
                                Execute Stage 1: Standardize &amp; Proceed to Stage 2
                            </button>
                        </div>

                        <div className="col-span-7 flex flex-col gap-6">
                            <div className="flex-1 bg-panel border border-border rounded-xl p-5 flex flex-col gap-3">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck className="w-5 h-5 text-emerald-400" />
                                        <h2 className="font-semibold text-sm">Standardized Output Artifact (`features/`)</h2>
                                    </div>
                                </div>

                                {stage1Result ? (
                                    <pre className="flex-1 bg-canvas border border-border rounded-lg p-3 font-mono text-xs text-emerald-300 overflow-auto">
                                        {stage1Result.standardizedGherkin}
                                    </pre>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-2">
                                        <Layers className="w-10 h-10 stroke-[1.5]" />
                                        <p className="text-xs">Run Stage 1 to preview standardized Gherkin artifact</p>
                                    </div>
                                )}
                            </div>

                            <div className="h-36 bg-panel border border-border rounded-xl p-4 flex flex-col gap-2">
                                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Live System Logs</h3>
                                <div className="flex-1 bg-canvas border border-border rounded-lg p-3 font-mono text-[11px] text-slate-300 overflow-y-auto space-y-1">
                                    {logs.map((log, idx) => (
                                        <div key={idx} className="text-slate-400">{log}</div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeStage === 2 && (
                    <Stage2View
                        report={stage2Report}
                        loading={loading}
                        onRunAnalysis={runStage2Analysis}
                        onConfirmResolutions={handleConfirmStage2}
                    />
                )}

                {activeStage === 3 && (
                    <div className="flex-1 overflow-hidden">
                        <Stage3View
                            report={stage3Report}
                            loading={loading}
                            onRunPerception={runStage3Perception}
                            onConfirmBlueprints={handleConfirmStage3}
                        />
                    </div>
                )}

                {activeStage === 4 && (
                    <div className="flex-1 overflow-hidden">
                        <Stage4View
                            report={stage4Report}
                            loading={loading}
                            onRunSynthesis={runStage4Synthesis}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}