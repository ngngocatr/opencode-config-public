const STATUS_URL = "https://api.xpiki.com/api/public/key-status";
const DEFAULT_MODEL_PREFERENCE = ["gpt-5.6-luna", "gpt-6-sol", "gpt-6-luna", "gpt-6-astra"];

function apiKey() {
    return process.env.KIROBOT_GPT_API_KEY?.trim() || process.env.KIROBOT_CLAUDE_API_KEY?.trim() || "";
}

function finiteNumber(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function compactNumber(value) {
    return new Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);
}

function selectConversionModel(models) {
    if (!Array.isArray(models))
        return null;
    const preferred = process.env.KIROBOT_QUOTA_MODEL?.trim();
    const preferences = preferred ? [preferred, ...DEFAULT_MODEL_PREFERENCE] : DEFAULT_MODEL_PREFERENCE;
    for (const slug of preferences) {
        const found = models.find((model) => model?.slug === slug && finiteNumber(model?.input_price_per_1m) > 0);
        if (found)
            return found;
    }
    return models.find((model) => finiteNumber(model?.input_price_per_1m) > 0) ?? null;
}

function creditsToTokens(credits, pricePerMillion) {
    return (credits / pricePerMillion) * 1_000_000;
}

async function fetchStatus(key, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(STATUS_URL, {
            method: "POST",
            redirect: "manual",
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${key}`,
                Accept: "application/json",
            },
        });
        if (!response.ok)
            return { success: false, error: `HTTP ${response.status}` };
        const body = await response.json();
        if (!body || body.code !== 0 || !body.data)
            return { success: false, error: "Invalid Kiro quota response" };
        return { success: true, data: body.data };
    }
    catch (error) {
        if (controller.signal.aborted || error?.name === "AbortError")
            return { success: false, error: "Kiro quota request timed out" };
        return { success: false, error: "Failed to read Kiro quota data" };
    }
    finally {
        clearTimeout(timer);
    }
}

export const kirobotProvider = {
    id: "kirobot",
    async isAvailable() {
        return apiKey().length > 0;
    },
    matchesCurrentModel(model, context) {
        const providerID = context?.currentProviderID;
        return providerID === "kirobot_gpt" || providerID === "kirobot_claude" || model.startsWith("kirobot_gpt/") || model.startsWith("kirobot_claude/");
    },
    async fetch(ctx) {
        const key = apiKey();
        if (!key)
            return { attempted: false, entries: [], errors: [] };
        const result = await fetchStatus(key, ctx.config.requestTimeoutMs ?? 5000);
        if (!result.success) {
            return {
                attempted: true,
                entries: [],
                errors: [{ label: "KiroBot", message: result.error }],
            };
        }
        const data = result.data;
        const used = finiteNumber(data.quota_used);
        const limit = finiteNumber(data.quota_limit);
        const remaining = finiteNumber(data.remaining);
        const model = selectConversionModel(data.conversion?.models);
        if (used === null || limit === null || limit <= 0 || !model) {
            return { attempted: true, entries: [], errors: [] };
        }
        const price = finiteNumber(model.input_price_per_1m);
        if (price === null || price <= 0)
            return { attempted: true, entries: [], errors: [] };
        const usedTokens = creditsToTokens(used, price);
        const totalTokens = creditsToTokens(limit, price);
        const remainingCredits = remaining ?? Math.max(0, limit - used);
        const percentRemaining = Math.max(0, Math.min(100, (remainingCredits / limit) * 100));
        if (percentRemaining <= 0) {
            return { attempted: true, entries: [], errors: [] };
        }
        return {
            attempted: true,
            presentation: {
                singleWindowDisplayName: "KiroBot",
                singleWindowShowRight: true,
            },
            entries: [
                {
                    accounting: {
                        resultType: "quota",
                        acquisitionMethod: "remote_api",
                        ownership: "user_configured",
                        authority: "provider_reported",
                    },
                    kind: "percent",
                    name: "KiroBot token quota",
                    group: "KiroBot",
                    label: `${model.display_name || model.slug}:`,
                    right: `${compactNumber(usedTokens)}/${compactNumber(totalTokens)} tokens`,
                    percentRemaining,
                },
            ],
            errors: [],
        };
    },
};
