import type { IProduct, IProductSpec, ProductType } from '@/types/product.types';

export interface ProductFormValues {
    productType: ProductType;
    name: string;
    description: string;
    price: number | string;
    category: string;
    brand: string;
    stock: number | string;
    processor: string;
    ram: string;
    storage: string;
    screenSize: number | string;
    specs: IProductSpec[];
}

export const ACCESSORY_SPEC_PRESETS: Record<string, IProductSpec[]> = {
    Mouse: [
        { label: 'Connectivity', value: '' },
        { label: 'Max DPI', value: '' },
        { label: 'Battery Life', value: '' },
    ],
    Keyboard: [
        { label: 'Switch Type', value: '' },
        { label: 'Layout', value: '' },
        { label: 'Connectivity', value: '' },
    ],
    'Charger / Hub': [
        { label: 'Output / Ports', value: '' },
        { label: 'Compatibility', value: '' },
        { label: 'Cable Length', value: '' },
    ],
    'Bag / Sleeve': [
        { label: 'Max Laptop Size', value: '' },
        { label: 'Material', value: '' },
        { label: 'Water Resistant', value: '' },
    ],
};

const extractRelationId = (
    rel: string | { _id: string } | null | undefined
): string => {
    if (!rel) return '';
    return typeof rel === 'object' ? rel._id : rel;
};

export const getDefaultProductFormValues = (
    initialData?: IProduct
): ProductFormValues => {
    if (!initialData) {
        return {
            productType: 'laptop',
            name: '',
            description: '',
            price: '',
            category: '',
            brand: '',
            stock: '',
            processor: '',
            ram: '',
            storage: '',
            screenSize: '',
            specs: [],
        };
    }

    const initialType: ProductType = initialData.productType || 'laptop';

    return {
        productType: initialType,
        name: initialData.name,
        description: initialData.description,
        price: initialData.price,
        category: extractRelationId(initialData.category),
        brand: extractRelationId(initialData.brand),
        stock: initialData.stock,
        processor: initialData.processor || '',
        ram: initialData.ram || '',
        storage: initialData.storage || '',
        screenSize: initialData.screenSize ?? '',
        specs:
            initialData.specs && initialData.specs.length > 0
                ? initialData.specs
                : initialType === 'accessory'
                    ? [{ label: '', value: '' }]
                    : [],
    };
};

export const buildProductFormData = (
    data: ProductFormValues,
    newImages: File[],
    imagesToDelete: string[]
): FormData => {
    const formData = new FormData();

    formData.append('productType', data.productType);
    formData.append('name', data.name.trim());
    formData.append('description', data.description.trim());
    formData.append('price', String(data.price));
    formData.append('stock', String(data.stock));
    formData.append('category', data.category);
    formData.append('brand', data.brand);

    if (data.productType === 'laptop') {
        formData.append('processor', data.processor.trim());
        formData.append('ram', data.ram.trim());
        formData.append('storage', data.storage.trim());
        formData.append('screenSize', String(data.screenSize));
    }

    const cleanedSpecs = (data.specs || [])
        .map((item) => ({
            label: item.label.trim(),
            value: item.value.trim(),
        }))
        .filter((item) => item.label && item.value);

    formData.append('specs', JSON.stringify(cleanedSpecs));

    newImages.forEach((image) => {
        formData.append('images', image);
    });

    imagesToDelete.forEach((id) => {
        formData.append('imagesToDelete', id);
    });

    return formData;
};