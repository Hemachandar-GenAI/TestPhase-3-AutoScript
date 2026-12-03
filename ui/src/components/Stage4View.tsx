import React, { useState } from 'react';
import { Code2, Check, Copy, FileCode, CheckCircle2 } from 'lucide-react';

export interface GeneratedFileArtifact {
    fileName: string;
    filePath: string;
    fileType: 'page_object' | 'step_definition';
    content: string;
}

export interface Stage4SynthesisReport {
    featureName: string;
    generatedArtifacts: GeneratedFileArtifact[];
}

interface Props {
    report: Stage4SynthesisReport | null;
    loading: boolean;
    onRunSynthesis: () => void;
}

export const Stage4View: React.FC<Props> = ({ report, loading, onRunSynthesis }) => {
    const [selectedFileIdx, setSelectedFileIdx] = useState<number>(0);
    const [copied, setCopied] = useState<boolean>(false);

    const activeArtifact = report?.generatedArtifacts[selectedFileIdx];

    const handleCopy = () => {
        if (activeArtifact?.content) {
            navigator.clipboard.writeText(activeArtifact.content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <div className="flex flex-col gap-6 h-full overflow-hidden">
            {/* Header Controls */}
            <div className="bg-panel border border-border p-4 rounded-xl flex items-center justify-between flex-shrink-0">
                <div>
                    <h2 className="text-sm font-bold flex items-center gap-2">
                        <Code2 className="w-5 h-5 text-emerald-400" />
                        Stage 4: Code Synthesis Engine
                    </h2>
                    <p className="text-xs text-slate-400">
                        Synthesize Page Object models (`src/pages/modules/`) &amp; Step Definitions (`src/steps/`)
                    </p>
                </div>
                <button
                    onClick={onRunSynthesis}
                    disabled={loading}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
                >
                    {loading ? 'Synthesizing Code...' : 'Execute Stage 4 Code Synthesis'}
                </button>
            </div>

            {/* Artifact Code Explorer */}
            {report ? (
                <div className="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
                    {/* File Selector List */}
                    <div className="col-span-4 bg-panel border border-border rounded-xl p-4 flex flex-col gap-3">
                        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Generated Artifacts</h3>
                        <div className="space-y-2">
                            {report.generatedArtifacts.map((art, idx) => (
                                <button
                                    key={art.fileName}
                                    onClick={() => setSelectedFileIdx(idx)}
                                    className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between ${selectedFileIdx === idx
                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                            : 'bg-canvas border-border text-slate-400 hover:text-slate-200'
                                        }`}
                                >
                                    <div className="flex items-center gap-2 overflow-hidden">
                                        <FileCode className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                                        <span className="text-xs font-mono truncate">{art.fileName}</span>
                                    </div>
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Code Viewer Panel */}
                    <div className="col-span-8 bg-panel border border-border rounded-xl p-4 flex flex-col gap-3 overflow-hidden">
                        {activeArtifact && (
                            <>
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <span className="text-xs font-mono text-slate-400 truncate">{activeArtifact.filePath}</span>
                                    <button
                                        onClick={handleCopy}
                                        className="bg-canvas hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded text-xs border border-border flex items-center gap-1.5"
                                    >
                                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                        {copied ? 'Copied' : 'Copy Code'}
                                    </button>
                                </div>
                                <pre className="flex-1 bg-canvas border border-border rounded-lg p-4 font-mono text-xs text-emerald-300 overflow-auto">
                                    {activeArtifact.content}
                                </pre>
                            </>
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center bg-panel border border-border rounded-xl text-slate-500 gap-2">
                    <Code2 className="w-12 h-12 stroke-[1.5]" />
                    <p className="text-xs">Click "Execute Stage 4 Code Synthesis" to generate TypeScript Page Objects and Step Definitions</p>
                </div>
            )}
        </div>
    );
};