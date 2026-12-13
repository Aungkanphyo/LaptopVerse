import { GoogleGenAI, Type, type Schema } from "@google/genai";
import Product, { ISpecItem, ProductType } from "../models/product.model";
import Brand from "../models/brand.model";
import Category from "../models/category.model";
import { AppError } from "../utils/error.utils";

const CANDIDATE_MODELS = [
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
] as const;

type QueryIntent = "laptop" | "accessory" | "both";

export interface AiRecommendedProduct {
    _id: string;
    name: string;
    price: number;
    productType: ProductType;
    imageUrl?: string;
    brandName?: string;
    categoryName?: string;
    stock: number;
}

export interface AiAdvisorResult {
    answer: string;
    recommendedProducts: AiRecommendedProduct[];
}

interface StructuredAiOutput {
    answer: string;
    recommendedProductIds: string[];
}

interface LeanCatalogProduct {
    _id: { toString(): string };
    name: string;
    description?: string;
    price: number;
    productType?: ProductType;
    processor?: string;
    ram?: string;
    storage?: string;
    screenSize?: number;
    specs?: ISpecItem[];
    ratings: number;
    stock: number;
    images?: Array<{ url: string }>;
    brand?: { name?: string } | null;
    category?: { name?: string; productType?: ProductType } | null;
}

const PRODUCT_SELECT_FIELDS =
    "name description price productType processor ram storage screenSize specs ratings brand category stock images";

const AI_ADVISOR_RESPONSE_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        answer: {
            type: Type.STRING,
            description:
                "Concise, well-structured recommendation answer in the exact same language as the user's prompt.",
        },
        recommendedProductIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
                "Exact _id strings from Current Catalog Context for each product recommended in the answer (maximum 4 unique IDs). Empty array if none apply.",
        },
    },
    required: ["answer", "recommendedProductIds"],
};

const STOP_WORDS = new Set([
    "laptop",
    "laptops",
    "accessory",
    "accessories",
    "need",
    "want",
    "show",
    "best",
    "good",
    "under",
    "below",
    "with",
    "for",
    "and",
    "the",
    "recommend",
    "suggest",
    "please",
    "buy",
    "find",
    "looking",
]);

// English intent keywords matched strictly with \b word boundaries
const ACCESSORY_EN_PATTERN =
    /\b(?:accessor(?:y|ies)|peripherals?|mouse|mice|keyboards?|hubs?|docks?|chargers?|adapters?|cables?|bags?|backpacks?|sleeves?|cases?|cool(?:ing|ers?)|stands?|headsets?|headphones?|earbuds?|speakers?|webcams?|mousepads?)\b/i;

const LAPTOP_EN_PATTERN =
    /\b(?:laptops?|macbooks?|notebooks?|ultrabooks?|thinkpads?|ideapads?|vivobooks?|zenbooks?|inspiron|xps|rog|tuf|pavilion|elitebook|victus|omen)\b/i;

const BUNDLE_EN_PATTERN =
    /\b(?:setup|setups|bundle|bundles|combo|combos|pair|compatible|together)\b/i;

// Myanmar intent keywords (Burmese text has no consistent ASCII word boundaries)
const ACCESSORY_MM_KEYWORDS = ["မောက်စ်", "ကီးဘုတ်", "အိတ်", "အားသွင်း", "နားကြပ်"];
const LAPTOP_MM_KEYWORDS = ["လက်တော့", "ကွန်ပျူတာ"];
const BUNDLE_MM_KEYWORDS = ["တွဲသုံး", "တွဲဖက်", "အစုံ"];

const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeMyanmarDigits = (value: string): string =>
    value.replace(/[၀-၉]/g, (digit) => String(digit.charCodeAt(0) - 0x1040));

const isAsciiToken = (token: string): boolean => /^[a-z0-9-]+$/i.test(token);

/**
 * Extracts maximum budget from English/Myanmar user queries.
 * - Converts Myanmar digits (၀-၉) and "သိန်း" (× 100,000 MMK).
 * - Rejects numbers attached to hardware units (inch, kg, GB, TB, Hz, W, DPI, etc.).
 */
const extractMaxPriceFromQuery = (query: string): number | null => {
    const normalized = normalizeMyanmarDigits(query).replace(/,/g, "");

    // 1. Myanmar "သိန်း" (1 သိန်း = 100,000 MMK) e.g. "15 သိန်း", "15.5 သိန်း", "သိန်း 20"
    const lakhBeforeMatch = normalized.match(/(?<![.\d])(\d+(?:\.\d+)?)\s*သိန်း/);
    if (lakhBeforeMatch?.[1]) {
        const amount = Math.round(parseFloat(lakhBeforeMatch[1]) * 100_000);
        return Number.isFinite(amount) && amount > 0 ? amount : null;
    }

    const lakhAfterMatch = normalized.match(/သိန်း\s*(\d+(?:\.\d+)?)(?![.\d])/);
    if (lakhAfterMatch?.[1]) {
        const amount = Math.round(parseFloat(lakhAfterMatch[1]) * 100_000);
        return Number.isFinite(amount) && amount > 0 ? amount : null;
    }

    // 2. Reject numbers followed by non-currency hardware units (inch, kg, gb, w, hz, dpi, etc.)
    const hardwareUnitGuard =
        `(?![.\\d])(?!(?:\\s*-?\\s*(?:inch(?:es)?|kg|g|lbs?|gb|tb|mb|ghz|mhz|hz|wh|w|mah|dpi|mm|cm|fps|nits|cores?|gen|th|nd|rd|st)\\b|in\\b|\\s*"))`;

    // Matches: "$1200", "under 1200", "below 2500000", "budget 1500", "<= 1000"
    const prefixPriceRegex = new RegExp(
        `(?:(?:\\b(?:under|below|max|budget)\\b|<=)\\s*\\$?|\\$)\\s*(\\d+(?:\\.\\d+)?)${hardwareUnitGuard}`,
        "i"
    );

    // Matches: "1200$", "1200 USD", "2500000 MMK", "50000 ks", "50000 ကျပ်", "1500000 အောက်"
    const suffixPriceRegex = new RegExp(
        `(?<![.\\d])(\\d+(?:\\.\\d+)?)${hardwareUnitGuard}\\s*(?:\\$|\\b(?:usd|dollars?|mmk|ks|kyats?)\\b|ကျပ်|အောက်)`,
        "i"
    );

    const rawPrice =
        normalized.match(prefixPriceRegex)?.[1] ||
        normalized.match(suffixPriceRegex)?.[1];

    if (!rawPrice) return null;

    const parsed = Math.round(parseFloat(rawPrice));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const detectQueryIntent = (query: string): QueryIntent => {
    const hasAccessory =
        ACCESSORY_EN_PATTERN.test(query) ||
        ACCESSORY_MM_KEYWORDS.some((kw) => query.includes(kw));

    const hasLaptop =
        LAPTOP_EN_PATTERN.test(query) ||
        LAPTOP_MM_KEYWORDS.some((kw) => query.includes(kw));

    const hasBundle =
        BUNDLE_EN_PATTERN.test(query) ||
        BUNDLE_MM_KEYWORDS.some((kw) => query.includes(kw));

    if (hasAccessory && (hasLaptop || hasBundle)) return "both";
    if (hasAccessory) return "accessory";
    if (hasLaptop && !hasBundle) return "laptop";
    return "both";
};

const buildProductTypeCondition = (type: ProductType): Record<string, any> => {
    if (type === "laptop") {
        return {
            $or: [{ productType: "laptop" }, { productType: { $exists: false } }],
        };
    }
    return { productType: "accessory" };
};

const fetchProducts = async (
    filter: Record<string, any>,
    limit: number
): Promise<LeanCatalogProduct[]> => {
    return (await Product.find(filter)
        .select(PRODUCT_SELECT_FIELDS)
        .populate("brand", "name")
        .populate("category", "name productType")
        .sort({ ratings: -1, price: 1 })
        .limit(limit)
        .lean()) as unknown as LeanCatalogProduct[];
};

const dedupeProducts = (items: LeanCatalogProduct[]): LeanCatalogProduct[] => {
    const seen = new Set<string>();
    return items.filter((item) => {
        const id = item._id.toString();
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });
};

// Lightweight RAG: Retrieve in-stock laptops & accessories matching intent, brand, category, and specs
const retrieveRelevantProducts = async (
    userQuery: string,
    intent: QueryIntent
): Promise<LeanCatalogProduct[]> => {
    try {
        const maxPrice = extractMaxPriceFromQuery(userQuery);

        const rawTokens = normalizeMyanmarDigits(userQuery)
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s-]/gu, " ")
            .split(/\s+/)
            .filter(
                (word) =>
                    word.length > 2 &&
                    !STOP_WORDS.has(word) &&
                    !/^\d+$/.test(word)
            );

        const uniqueKeywords = Array.from(new Set(rawTokens)).slice(0, 6);

        let keywordOrClause: Record<string, any> | null = null;
        if (uniqueKeywords.length > 0) {
            const patternParts = uniqueKeywords.map((kw) => {
                const escaped = escapeRegex(kw);
                // Enforce word boundaries for English tokens while allowing basic plural forms
                return isAsciiToken(kw) ? `\\b${escaped}(?:e?s)?\\b` : escaped;
            });

            const combinedRegex = new RegExp(patternParts.join("|"), "i");

            const [matchingBrands, matchingCategories] = await Promise.all([
                Brand.find({ name: combinedRegex }).select("_id").lean(),
                Category.find({ name: combinedRegex }).select("_id").lean(),
            ]);

            const brandIds = matchingBrands.map((b) => b._id);
            const categoryIds = matchingCategories.map((c) => c._id);

            const searchOr: Record<string, any>[] = [
                { name: combinedRegex },
                { description: combinedRegex },
                { processor: combinedRegex },
                { ram: combinedRegex },
                { storage: combinedRegex },
                { "specs.label": combinedRegex },
                { "specs.value": combinedRegex },
            ];

            if (brandIds.length > 0) {
                searchOr.push({ brand: { $in: brandIds } });
            }
            if (categoryIds.length > 0) {
                searchOr.push({ category: { $in: categoryIds } });
            }

            keywordOrClause = { $or: searchOr };
        }

        const buildQuery = (
            type?: ProductType,
            includeKeywords = true
        ): Record<string, any> => {
            const andClauses: Record<string, any>[] = [{ stock: { $gt: 0 } }];

            if (type) {
                andClauses.push(buildProductTypeCondition(type));
            }
            if (maxPrice) {
                andClauses.push({ price: { $lte: maxPrice } });
            }
            if (includeKeywords && keywordOrClause) {
                andClauses.push(keywordOrClause);
            }

            return { $and: andClauses };
        };

        if (intent === "laptop" || intent === "accessory") {
            let matched = await fetchProducts(buildQuery(intent, true), 8);
            if (matched.length === 0) {
                matched = await fetchProducts(buildQuery(intent, false), 8);
            }
            if (matched.length === 0) {
                matched = await fetchProducts(
                    { $and: [{ stock: { $gt: 0 } }, buildProductTypeCondition(intent)] },
                    8
                );
            }
            return matched;
        }

        // Intent === "both": fetch balanced laptops and accessories for bundle/setup queries
        const [matchedLaptops, matchedAccessories] = await Promise.all([
            fetchProducts(buildQuery("laptop", true), 6),
            fetchProducts(buildQuery("accessory", true), 6),
        ]);

        let laptops = matchedLaptops;
        let accessories = matchedAccessories;

        if (laptops.length === 0 && accessories.length === 0) {
            [laptops, accessories] = await Promise.all([
                fetchProducts(
                    { $and: [{ stock: { $gt: 0 } }, buildProductTypeCondition("laptop")] },
                    5
                ),
                fetchProducts(
                    { $and: [{ stock: { $gt: 0 } }, buildProductTypeCondition("accessory")] },
                    5
                ),
            ]);
        } else {
            if (laptops.length === 0) {
                laptops = await fetchProducts(
                    { $and: [{ stock: { $gt: 0 } }, buildProductTypeCondition("laptop")] },
                    3
                );
            }
            if (accessories.length === 0) {
                accessories = await fetchProducts(
                    { $and: [{ stock: { $gt: 0 } }, buildProductTypeCondition("accessory")] },
                    4
                );
            }
        }

        return dedupeProducts([...laptops, ...accessories]);
    } catch (dbError) {
        console.error("Database query error during RAG retrieval:", dbError);
        return await fetchProducts({ stock: { $gt: 0 } }, 10);
    }
};

const formatSpecsForContext = (p: LeanCatalogProduct): string => {
    const type: ProductType = p.productType || "laptop";
    const extraSpecs = (p.specs || [])
        .filter((s) => s.label?.trim() && s.value?.trim())
        .map((s) => `${s.label}: ${s.value}`);

    if (type === "laptop") {
        const coreSpecs = [
            p.processor ? `CPU: ${p.processor}` : null,
            p.ram ? `RAM: ${p.ram}` : null,
            p.storage ? `Storage: ${p.storage}` : null,
            p.screenSize ? `Display: ${p.screenSize}"` : null,
            ...extraSpecs,
        ].filter(Boolean);

        return (
            coreSpecs.join(", ") ||
            p.description?.slice(0, 140) ||
            "Standard specifications"
        );
    }

    if (extraSpecs.length > 0) {
        return extraSpecs.join(", ");
    }

    return p.description?.slice(0, 140) || "Tech accessory";
};

const parseStructuredAiResponse = (rawText: string): StructuredAiOutput | null => {
    try {
        const parsed = JSON.parse(rawText) as {
            answer?: unknown;
            recommendedProductIds?: unknown;
        };

        if (typeof parsed?.answer !== "string" || parsed.answer.trim().length === 0) {
            return null;
        }

        const recommendedProductIds = Array.isArray(parsed.recommendedProductIds)
            ? parsed.recommendedProductIds.filter(
                (id): id is string => typeof id === "string" && id.trim().length > 0
            )
            : [];

        return {
            answer: parsed.answer.trim(),
            recommendedProductIds,
        };
    } catch {
        return null;
    }
};

const mapIdsToRecommendedProducts = (
    productIds: string[],
    catalog: LeanCatalogProduct[]
): AiRecommendedProduct[] => {
    const catalogById = new Map(catalog.map((p) => [p._id.toString(), p]));
    const uniqueIds = Array.from(new Set(productIds));

    const results: AiRecommendedProduct[] = [];
    for (const id of uniqueIds) {
        const product = catalogById.get(id);
        if (!product) continue;

        results.push({
            _id: product._id.toString(),
            name: product.name,
            price: product.price,
            productType: (product.productType || "laptop") as ProductType,
            imageUrl: product.images?.[0]?.url,
            brandName: product.brand?.name,
            categoryName: product.category?.name,
            stock: product.stock,
        });

        if (results.length >= 4) break;
    }

    return results;
};

export const askAiAdvisorService = async (
    userPrompt: string
): Promise<AiAdvisorResult> => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === "") {
        throw new AppError("Gemini API key is not configured on the server.", 500);
    }

    const intent = detectQueryIntent(userPrompt);
    const relevantProducts = await retrieveRelevantProducts(userPrompt, intent);

    if (!relevantProducts || relevantProducts.length === 0) {
        return {
            answer: "Currently, we do not have any in-stock laptops or accessories matching your specific criteria. Please check back later or try adjusting your requirements!",
            recommendedProducts: [],
        };
    }

    const catalogContext = relevantProducts.map((p) => {
        const type: ProductType = p.productType || "laptop";
        return {
            _id: p._id.toString(),
            type,
            name: p.name,
            brand: p.brand?.name || "Generic",
            category:
                p.category?.name || (type === "accessory" ? "Accessory" : "Laptop"),
            price: p.price.toLocaleString(),
            specs: formatSpecsForContext(p),
            rating: `${p.ratings || 0} / 5`,
            inStock: p.stock,
        };
    });

    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `
You are the official AI Tech Advisor for "LaptopVerse", an e-commerce store selling both Laptops and Tech Accessories (mice, keyboards, chargers, USB-C hubs, bags, headsets, etc.).
Your goal is to recommend the best in-stock laptops, accessories, or laptop + accessory setups from our catalog.

Strict Rules:
1. ONLY recommend products provided in the Current Catalog Context below. Never invent or hallucinate products, _id values, prices, or specs.
2. Return valid JSON matching the required schema:
   - "answer": Your helpful response in the EXACT same language as the user's prompt (natural, clear Myanmar if the user writes in Myanmar; English if in English). Highlight the product name, category/type, key specs, price, and why it fits.
   - "recommendedProductIds": An array of exact "_id" values (up to 4) from Current Catalog Context corresponding ONLY to the products you recommended in "answer".
3. Match what the user asked for:
   - If they ask for a laptop, recommend the best matching laptop(s).
   - If they ask for an accessory (mouse, keyboard, hub, charger, bag, etc.), recommend the best matching accessory item(s).
   - If they ask for a setup/bundle or compatible accessories for a laptop, pair the best laptop and/or relevant accessories from the catalog.
4. If no exact match exists in the catalog, clearly explain and suggest the closest available in-stock alternative.

Current Catalog Context:
${JSON.stringify(catalogContext, null, 2)}
`;

    let lastError: unknown = null;

    for (const modelName of CANDIDATE_MODELS) {
        try {
            const response = await ai.models.generateContent({
                model: modelName,
                contents: userPrompt,
                config: {
                    systemInstruction,
                    temperature: 0.3,
                    maxOutputTokens: 2048,
                    responseMimeType: "application/json",
                    responseSchema: AI_ADVISOR_RESPONSE_SCHEMA,
                },
            });

            const rawText = response.text;
            if (!rawText) continue;

            const structured = parseStructuredAiResponse(rawText);
            if (!structured) {
                console.warn(
                    `[Gemini Structured Output] Model '${modelName}' returned malformed JSON, trying next candidate.`
                );
                continue;
            }

            const recommendedProducts = mapIdsToRecommendedProducts(
                structured.recommendedProductIds,
                relevantProducts
            );

            return {
                answer: structured.answer,
                recommendedProducts,
            };
        } catch (error: any) {
            console.warn(
                `[Gemini Model Fallback] Model '${modelName}' failed, trying next candidate. Error:`,
                error?.message || error
            );
            lastError = error;
        }
    }

    console.error("All Gemini API model candidates failed:", lastError);

    throw new AppError(
        "AI service is temporarily unavailable. Please try again shortly.",
        502
    );
};