import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAppSelector } from '@/hooks/redux.hooks';

interface ExportOrdersDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const ExportOrdersDialog = ({ open, onOpenChange }: ExportOrdersDialogProps) => {
    const accessToken = useAppSelector((s) => s.auth.accessToken);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isExporting, setIsExporting] = useState(false);

    const handleExport = async () => {
        if (startDate && endDate && startDate > endDate) {
            toast.error('Start date cannot be after end date');
            return;
        }

        try {
            setIsExporting(true);
            const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
            const params = new URLSearchParams();
            if (startDate) params.set('startDate', `${startDate}T00:00:00.000Z`);
            if (endDate) params.set('endDate', `${endDate}T23:59:59.999Z`);
            const query = params.toString();
            const url = `${baseUrl}/admin/analytics/export-orders${query ? `?${query}` : ''}`;

            const headers: Record<string, string> = {};
            if (accessToken) {
                headers.authorization = `Bearer ${accessToken}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                credentials: 'include',
                headers,
            });

            if (!response.ok) {
                let errorMessage = 'Failed to export order report';
                try {
                    const data = (await response.json()) as { message?: string };
                    if (data?.message) errorMessage = data.message;
                } catch {
                    // Response wasn't JSON
                }
                throw new Error(errorMessage);
            }

            const blob = await response.blob();
            const downloadUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            const dateSuffix = new Date().toISOString().slice(0, 10);
            link.download = `order_report_${dateSuffix}.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(downloadUrl);

            toast.success('Order report exported successfully');
            onOpenChange(false);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to export order report';
            toast.error(message);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-md rounded-2xl shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                        <Download className="size-5 text-blue-400" />
                        Export Orders CSV
                    </DialogTitle>
                    <DialogDescription className="text-slate-400 text-sm">
                        Download confirmed, non-cancelled orders as a CSV file. Leave dates empty to export all orders.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                    <div className="space-y-2">
                        <Label htmlFor="export-start-date" className="text-xs font-semibold text-slate-300">
                            Start Date (optional)
                        </Label>
                        <Input
                            id="export-start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="bg-[#070913] border-slate-800 text-slate-100 scheme-dark"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="export-end-date" className="text-xs font-semibold text-slate-300">
                            End Date (optional)
                        </Label>
                        <Input
                            id="export-end-date"
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="bg-[#070913] border-slate-800 text-slate-100 scheme-dark"
                        />
                    </div>
                </div>

                <DialogFooter className="mt-2 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isExporting}
                        className="w-full sm:w-1/2 border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleExport}
                        disabled={isExporting}
                        className="w-full sm:w-1/2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl cursor-pointer"
                    >
                        {isExporting ? (
                            <>
                                <Loader2 className="mr-2 size-4 animate-spin" />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <Download className="mr-2 size-4" />
                                Download CSV
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ExportOrdersDialog;
