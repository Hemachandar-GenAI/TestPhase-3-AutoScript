import React, { useState } from 'react';
import { Compass, Play, Save, Globe } from 'lucide-react';

export interface ElementBlueprint {
    elementName: string;
    targetDescription: string;
    resolvedLocator: string;
    locatorPriority: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
}

export interface LocatorBlueprint {
    stepId: string;
    rawText: string;
    actionType: 'click' | 'fill' | 'select' | 'verify' | 'upload' | 'modal_action';
    componentScope: 'MainPage' | 'FeatureCodeModal' | 'GlobalNav';
    elements: ElementBlueprint[];
    ariaSnapshot?: string;
}

export interface Stage3PerceptionReport {
    featureName: string;
    targetUrl: string;
    totalNewStepsProcessed: number;
    blueprints: LocatorBlueprint[];
}

interface Props {
    report: Stage3PerceptionReport | null;
    loading: boolean;
    onRunPerception: (targetUrl: string) => void;
    onConfirmBlueprints: (blueprints: LocatorBlueprint[]) => void;
}

export const Stage3View: React.FC<Props> = ({ report, loading, onRunPerception, onConfirmBlueprints }) => {
    const [targetUrl, setTargetUrl] = useState<string>('https://www.tranehome.com/houses/3354024/edit');
    const [blueprints, setBlueprints] = useState<LocatorBlueprint[]>(report?.blueprints || []);

    React.useEffect(() => {
        if (report?.blueprints) {
            setBlueprints(report.blueprints);
        }
    }, [report]);

    const handleElementLocatorEdit = (stepId: string, elementIndex: number, newLocator: string) => {
        setBlueprints(prev =>
            prev.map(b => {
                if (b.stepId === stepId) {
                    const updatedElements = [...b.elements];
                    updatedElements[elementIndex] = { ...updatedElements[elementIndex], resolvedLocator: newLocator };
                    return { ...b, elements: updatedElements };
                }
                return b;
            })
        );
    };

    return (
        <div className="flex flex-col gap-6 h-full overflow-hidden">
            {/* Header Controls & Drawer */}
            <div className="bg-panel border border-border p-4 rounded-xl flex flex-col gap-4 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold flex items-center gap-2">
                            <Compass className="w-5 h-5 text-indigo-400" />
                            Stage 3: Autonomous Perception &amp; DOM Exploration
                        </h2>
                        <p className="text-xs text-slate-400">
                            Live Playwright DOM inspection &amp; ARIA locator extraction (`P1 -&gt; P5 Hierarchy`)
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => onRunPerception(targetUrl)}
                            disabled={loading}
                            className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all"
                        >
                            <Play className="w-4 h-4 fill-white" />
                            {loading ? 'Exploring DOM...' : 'Launch Perception Session (Headed)'}
                        </button>
                        {blueprints.length > 0 && (
                            <button
                                onClick={() => onConfirmBlueprints(blueprints)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
                            >
                                <Save className="w-4 h-4" />
                                Approve Blueprints &amp; Proceed to Stage 4
                            </button>
                        )}
                    </div>
                </div>

                {/* Environment Route Config Input */}
                <div className="flex items-center gap-3 bg-canvas border border-border p-2.5 rounded-lg">
                    <Globe className="w-4 h-4 text-slate-400 ml-1" />
                    <span className="text-xs text-slate-400 font-medium">Target Exploration Route:</span>
                    <input
                        type="text"
                        value={targetUrl}
                        onChange={e => setTargetUrl(e.target.value)}
                        className="flex-1 bg-panel border border-border text-slate-200 text-xs px-3 py-1.5 rounded focus:outline-none focus:border-indigo-500 font-mono"
                    />
                </div>
            </div>

            {/* Blueprints Card List */}
            {report && (
                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                    {blueprints.map(b => (
                        <div key={b.stepId} className="bg-panel border border-border p-4 rounded-xl flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-200">{b.rawText}</span>
                                <span className="text-[10px] px-2.5 py-1 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
                                    Scope: {b.componentScope} ({b.elements.length} element{b.elements.length > 1 ? 's' : ''})
                                </span>
                            </div>

                            {/* Render each extracted element inside compound step */}
                            <div className="space-y-2">
                                {b.elements.map((el, elemIdx) => (
                                    <div key={elemIdx} className="bg-canvas border border-border p-3 rounded-lg flex flex-col gap-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-mono text-indigo-300 font-semibold">{el.elementName}</span>
                                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                                                {el.locatorPriority} Match
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-slate-400 font-mono flex-shrink-0">Locator:</span>
                                            <input
                                                type="text"
                                                value={el.resolvedLocator}
                                                onChange={e => handleElementLocatorEdit(b.stepId, elemIdx, e.target.value)}
                                                className="flex-1 bg-panel border border-border text-emerald-400 font-mono text-xs px-2.5 py-1.5 rounded focus:outline-none focus:border-emerald-500"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};