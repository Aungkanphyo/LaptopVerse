import { useEffect, useState } from "react";

/**
 * Delays updating a rapidly changing value (e.g., search input) until typing pauses.
 */
export const useDebounce = <T>(value: T, delayMs = 300): T => {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delayMs);

        return () => clearTimeout(timer);
    }, [value, delayMs]);

    return debouncedValue;
};
