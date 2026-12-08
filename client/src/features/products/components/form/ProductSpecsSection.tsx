import React from 'react';
import {
    useFieldArray,
    type Control,
    type FieldErrors,
    type UseFormRegister,
} from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { ACCESSORY_SPEC_PRESETS, type ProductFormValues } from './productForm.helpers';

interface ProductSpecsSectionProps {
    control: Control<ProductFormValues>;
    register: UseFormRegister<ProductFormValues>;
    errors: FieldErrors<ProductFormValues>;
    isLaptop: boolean;
}

export const ProductSpecsSection: React.FC<ProductSpecsSectionProps> = ({
    control,
    register,
    errors,
    isLaptop,
}) => {
    const { fields: specFields, append, remove, replace } = useFieldArray({
        control,
        name: 'specs',
    });

    return (
        <Card className="bg-slate-900/80 border border-slate-800 shadow-sm p-6 space-y-5">
            <div>
                <h3 className="text-lg font-bold text-white tracking-tight">
                    {isLaptop ? 'Laptop Specifications' : 'Accessory Specifications'}
                </h3>
                <p className="text-sm text-slate-400">
                    {isLaptop
                        ? 'Core hardware specifications.'
                        : 'Add key highlights like connectivity, wattage, or compatibility.'}
                </p>
            </div>

            {isLaptop ? (
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="processor" className="text-sm font-semibold text-slate-300">
                            Processor
                        </Label>
                        <Input
                            id="processor"
                            {...register('processor', {
                                required: isLaptop ? 'Processor is required' : false,
                            })}
                            placeholder="M3 Pro, 11-core CPU"
                            className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                        />
                        {errors.processor && (
                            <p className="text-xs text-rose-400">{errors.processor.message}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="ram" className="text-sm font-semibold text-slate-300">
                                RAM
                            </Label>
                            <Input
                                id="ram"
                                {...register('ram', {
                                    required: isLaptop ? 'RAM is required' : false,
                                })}
                                placeholder="18GB"
                                className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                            />
                            {errors.ram && (
                                <p className="text-xs text-rose-400">{errors.ram.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="storage" className="text-sm font-semibold text-slate-300">
                                Storage
                            </Label>
                            <Input
                                id="storage"
                                {...register('storage', {
                                    required: isLaptop ? 'Storage is required' : false,
                                })}
                                placeholder="512GB SSD"
                                className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                            />
                            {errors.storage && (
                                <p className="text-xs text-rose-400">{errors.storage.message}</p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="screenSize" className="text-sm font-semibold text-slate-300">
                            Screen Size (inches)
                        </Label>
                        <Input
                            id="screenSize"
                            type="number"
                            step="0.1"
                            {...register('screenSize', {
                                required: isLaptop ? 'Screen size is required' : false,
                                min: { value: 1, message: 'Must be greater than 0' },
                            })}
                            placeholder="14.2"
                            className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                        />
                        {errors.screenSize && (
                            <p className="text-xs text-rose-400">{errors.screenSize.message}</p>
                        )}
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Quick Preset Buttons */}
                    <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Quick Presets
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {Object.entries(ACCESSORY_SPEC_PRESETS).map(([presetName, presetRows]) => (
                                <button
                                    key={presetName}
                                    type="button"
                                    onClick={() => replace(presetRows)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-purple-500/20 border border-slate-700 hover:border-purple-500/40 text-[11px] font-medium text-slate-300 hover:text-purple-200 transition-colors cursor-pointer"
                                >
                                    + {presetName}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Dynamic Key-Value Spec Rows */}
                    <div className="space-y-2.5">
                        {specFields.map((field, index) => (
                            <div key={field.id} className="flex items-center gap-2">
                                <Input
                                    {...register(`specs.${index}.label`)}
                                    placeholder="Label (e.g. DPI)"
                                    className="h-9 text-xs rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500"
                                />
                                <Input
                                    {...register(`specs.${index}.value`)}
                                    placeholder="Value (e.g. 8000)"
                                    className="h-9 text-xs rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => remove(index)}
                                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                                    title="Remove spec"
                                >
                                    <Trash2 className="size-4" />
                                </button>
                            </div>
                        ))}
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => append({ label: '', value: '' })}
                        className="w-full rounded-xl border-dashed border-slate-700 bg-slate-800/40 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                        <Plus className="size-3.5 mr-1.5" />
                        Add Specification Row
                    </Button>
                </div>
            )}
        </Card>
    );
};