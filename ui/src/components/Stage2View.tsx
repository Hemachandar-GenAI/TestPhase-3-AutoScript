import React, { useState } from 'react';
import { GitCompare, CheckCircle, AlertTriangle, PlusCircle, Save } from 'lucide-react';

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

interface Props {
    report: Stage2AnalysisReport | null;
    loading: boolean;
    onRunAnalysis: () => void;
    onConfirmResolutions: (resolutions: StepSemanticResolution[]) => void;
}

export const Stage2View: React.FC<Props> = ({ report, loading, onRunAnalysis, onConfirmResolutions }) => {
    const [resolutions, setResolutions] = useState<StepSemanticResolution[]>(report?.resolutions || []);

    React.useEffect(() => {
        if (report?.resolutions) {
            setResolutions(report.resolutions);
        }
    }, [report]);

    const handleActionChange = (stepId: string, action: ResolutionAction) => {
        setResolutions(prev =>
            prev.map(r => (r.stepId === stepId ? { ...r, selectedAction: action } : r))
        );
    };

    const handleCandidateChange = (stepId: string, candidateId: string) => {
        setResolutions(prev =>
            prev.map(r => (r.stepId === stepId ? { ...r, selectedCandidateId: candidateId } : r))
        );
    };

    return (
        <div className="flex flex-col gap-6 h-full overflow-hidden">
            {/* Header Controls */}
            <div className="flex items-center justify-between bg-panel border border-border p-4 rounded-xl flex-shrink-0">
                <div>
                    <h2 className="text-sm font-bold flex items-center gap-2">
                        <GitCompare className="w-5 h-5 text-blue-400" />
                        Stage 2: Semantic Reusability Matrix
                    </h2>
                    <p className="text-xs text-slate-400">
                        LLM-driven intent classification (`gpt-4o-mini`) against AST catalog
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={onRunAnalysis}
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all"
                    >
                        {loading ? 'Analyzing...' : 'Run Stage 2 Analysis'}
                    </button>
                    {resolutions.length > 0 && (
                        <button
                            onClick={() => onConfirmResolutions(resolutions)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
                        >
                            <Save className="w-4 h-4" />
                            Confirm Mappings & Proceed to Stage 3
                        </button>
                    )}
                </div>
            </div>

            {report && (
                <>
                    {/* Metric Badges */}
                    <div className="grid grid-cols-4 gap-4 flex-shrink-0">
                        <div className="bg-panel border border-border p-3 rounded-lg flex items-center gap-3">
                            <CheckCircle className="w-6 h-6 text-slate-400" />
                            <div>
                                <p className="text-xs text-slate-400">Unique Steps Evaluated</p>
                                <p className="text-lg font-bold text-white">
                                    {report.uniqueStepsEvaluated}{' '}
                                    <span className="text-xs text-slate-500 font-normal">({report.totalRawSteps} raw)</span>
                                </p>
                            </div>
                        </div>
                        <div className="bg-panel border border-border p-3 rounded-lg flex items-center gap-3">
                            <CheckCircle className="w-6 h-6 text-blue-400" />
                            <div>
                                <p className="text-xs text-slate-400">Exact Matches</p>
                                <p className="text-lg font-bold text-blue-400">{report.exactMatchesCount}</p>
                            </div>
                        </div>
                        <div className="bg-panel border border-border p-3 rounded-lg flex items-center gap-3">
                            <AlertTriangle className="w-6 h-6 text-amber-400" />
                            <div>
                                <p className="text-xs text-slate-400">Semantic / Aliased</p>
                                <p className="text-lg font-bold text-amber-400">{report.semanticMatchesCount}</p>
                            </div>
                        </div>
                        <div className="bg-panel border border-border p-3 rounded-lg flex items-center gap-3">
                            <PlusCircle className="w-6 h-6 text-indigo-400" />
                            <div>
                                <p className="text-xs text-slate-400">New Steps to Generate</p>
                                <p className="text-lg font-bold text-indigo-400">{report.newStepsCount}</p>
                            </div>
                        </div>
                    </div>

                    {/* Resolutions Card List */}
                    <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                        {resolutions.map(res => {
                            const selectedCandidate =
                                res.candidates.find(c => c.candidateId === res.selectedCandidateId) || res.candidates[0];

                            return (
                                <div key={res.stepId} className="bg-panel border border-border p-4 rounded-xl flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-mono px-2 py-0.5 bg-canvas border border-border rounded text-blue-400">
                                                {res.keyword}
                                            </span>
                                            <span className="text-xs font-semibold text-slate-200">{res.rawText}</span>
                                            {res.occurrenceCount > 1 && (
                                                <span className="text-[10px] bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded-full font-mono">
                                                    Appears in {res.occurrenceCount} scenarios
                                                </span>
                                            )}
                                        </div>

                                        <span
                                            className={`text-[10px] px-2.5 py-1 rounded-full border font-medium ${res.classification === 'EXACT_MATCH'
                                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                    : res.classification === 'NEW_STEP'
                                                        ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                                                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                                }`}
                                        >
                                            {res.classification}
                                        </span>
                                    </div>

                                    {/* Candidate Selection if matches exist */}
                                    {res.candidates.length > 0 && (
                                        <div className="bg-canvas border border-border p-3 rounded-lg flex flex-col gap-2">
                                            <div className="flex items-center justify-between text-xs text-slate-400">
                                                <span>Matched Existing Step Definition:</span>
                                                {selectedCandidate && (
                                                    <span className="text-emerald-400 font-mono">
                                                        Confidence: {selectedCandidate.confidenceScore}%
                                                    </span>
                                                )}
                                            </div>

                                            {res.candidates.length > 1 ? (
                                                <select
                                                    value={res.selectedCandidateId}
                                                    onChange={e => handleCandidateChange(res.stepId, e.target.value)}
                                                    className="bg-panel border border-border text-slate-200 text-xs rounded px-2.5 py-1.5 focus:outline-none"
                                                >
                                                    {res.candidates.map(c => (
                                                        <option key={c.candidateId} value={c.candidateId}>
                                                            {c.pattern} ({c.filePath}:{c.lineNumber}) - {c.confidenceScore}%
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <div className="text-xs font-mono text-slate-300">
                                                    "{selectedCandidate?.pattern}"
                                                    <span className="text-slate-500 ml-2">
                                                        ({selectedCandidate?.filePath}:{selectedCandidate?.lineNumber})
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Strategy Choice Selector */}
                                    <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                                        <span className="text-xs text-slate-400 mr-2">Strategy:</span>
                                        {[
                                            { id: 'REUSE_EXISTING', label: '1. Reuse Existing' },
                                            { id: 'ADD_ALIAS', label: '2. Add Step Alias' },
                                            { id: 'REFACTOR_EXISTING', label: '3. Refactor Step' },
                                            { id: 'GENERATE_NEW', label: '4. Generate New' }
                                        ].map(opt => (
                                            <button
                                                key={opt.id}
                                                onClick={() => handleActionChange(res.stepId, opt.id as ResolutionAction)}
                                                className={`px-3 py-1.5 rounded text-xs font-medium border transition-all ${res.selectedAction === opt.id
                                                        ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/20'
                                                        : 'bg-canvas text-slate-400 border-border hover:text-slate-200'
                                                    }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
};