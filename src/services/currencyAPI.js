

const FRANKFURTER_BASE_URL = "https://api.frankfurter.app";


const FIXED_MAD_RATES = {
    USD: 0.099, 
    EUR: 0.092, 
    GBP: 0.079, 
    CAD: 0.14, 
    AED: 0.36, 
    MAD: 1,
};


export const fetchExchangeRate = async (baseCurrency = "USD", targetCurrency = "MAD") => {
    try {
        
        if (!baseCurrency || !targetCurrency) {
            console.warn("[CurrencyAPI] Missing currency parameters, using defaults");
            baseCurrency = "USD";
            targetCurrency = "MAD";
        }

        const base = baseCurrency.toUpperCase();
        const target = targetCurrency.toUpperCase();

        
        if (base === target) {
            console.log("[CurrencyAPI] Same currency, returning 1:1 rate");
            return 1;
        }

        
        if (base === "MAD") {
            const rate = FIXED_MAD_RATES[target];
            if (rate) {
                console.log(`[CurrencyAPI] Using fixed rate: 1 MAD = ${rate} ${target}`);
                return rate;
            }
        }

        
        if (target === "MAD") {
            const madRate = FIXED_MAD_RATES[base];
            if (madRate) {
                const rate = 1 / madRate;
                console.log(`[CurrencyAPI] Using fixed rate: 1 ${base} = ${rate} MAD`);
                return rate;
            }
        }

        
        const url = `${FRANKFURTER_BASE_URL}/latest?from=${base}&to=${target}`;

        console.log("[CurrencyAPI] Fetching rate from:", url);

        
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error("Request timeout after 10s")), 10000);
        });

        
        const fetchPromise = fetch(url);
        const response = await Promise.race([fetchPromise, timeoutPromise]);

        console.log("[CurrencyAPI] Response status:", response.status);

        
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        
        const data = await response.json();
        console.log("[CurrencyAPI] Response data:", JSON.stringify(data));

        
        const rate = data.rates?.[target];

        if (rate === undefined || rate === null) {
            throw new Error(`Rate not found for ${target}`);
        }

        console.log(`[CurrencyAPI] ${base} to ${target} rate:`, rate);

        return parseFloat(rate);
    } catch (error) {
        
        console.error("[CurrencyAPI] Error fetching exchange rate:", error.message || error);

        
        if (error.message?.includes("Network request failed")) {
            console.error("[CurrencyAPI] Network error - check device/emulator internet connection");
        }

        
        const base = baseCurrency?.toUpperCase();
        const target = targetCurrency?.toUpperCase();

        if (base === "MAD" && FIXED_MAD_RATES[target]) {
            console.log(`[CurrencyAPI] Fallback to fixed rate: 1 MAD = ${FIXED_MAD_RATES[target]} ${target}`);
            return FIXED_MAD_RATES[target];
        }

        
        console.warn("[CurrencyAPI] Falling back to 1:1 exchange rate");
        return 1;
    }
};


export const getAvailableCurrencies = async () => {
    try {
        const url = `${FRANKFURTER_BASE_URL}/currencies`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const currencies = await response.json();

        console.log("[CurrencyAPI] Available currencies:", Object.keys(currencies).length);

        return currencies;
    } catch (error) {
        console.error("[CurrencyAPI] Error fetching currencies:", error.message);

        
        return {
            USD: "United States Dollar",
            EUR: "Euro",
            GBP: "British Pound",
            MAD: "Moroccan Dirham",
        };
    }
};

export default {
    fetchExchangeRate,
    getAvailableCurrencies,
};
