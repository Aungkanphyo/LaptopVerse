import { Button } from "@/components/ui/button";
import { Loader2, RotateCcw, Save } from "lucide-react";

interface UnsavedChangesBarProps {
    isDirty: boolean;
    isSaving: boolean;
    onDiscard: () => void;
    onSave: () => void;
}

export const UnsavedChangesBar = ({
    isDirty,
    isSaving,
    onDiscard,
    onSave,
}: UnsavedChangesBarProps) => {
    if (!isDirty) return null;

    return (
        <div className="sticky bottom-4 z-30 pt-2">
            <div className="mx-auto max-w-3xl rounded-2xl border border-slate-700/80 bg-[#0e1322]/95 backdrop-blur-xl px-4 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <span className="size-2.5 rounded-full bg-amber-400 shrink-0 animate-pulse" />
                    <div>
                        <p className="text-sm font-bold text-white">
                            You have unsaved changes
                        </p>
                        <p className="text-xs text-slate-400">
                            Save your updates to publish them to customer checkout.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isSaving}
                        onClick={onDiscard}
                        className="h-10 rounded-xl border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                        <RotateCcw className="size-4 mr-1.5" />
                        Discard
                    </Button>
                    <Button
                        type="button"
                        disabled={isSaving}
                        onClick={onSave}
                        className="h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold px-5 shadow-[0_0_15px_rgba(37,99,235,0.35)] cursor-pointer"
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="size-4 mr-2 animate-spin" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <Save className="size-4 mr-2" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
};
