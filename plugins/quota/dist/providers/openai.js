/**
 * OpenAI (Plus/Pro) provider wrapper.
 */
import { sanitizeDisplayText } from "../lib/display-sanitize.js";
import { DEFAULT_OPENAI_AUTH_CACHE_MAX_AGE_MS, hasOpenAIOAuthCached, queryOpenAIQuotas, resolveOpenAIOAuth, } from "../lib/openai.js";
import { readAuthFileCached } from "../lib/opencode-auth.js";
import { isCanonicalProviderAvailable } from "../lib/provider-availability.js";
import { modelProviderIncludesAny } from "../lib/provider-model-matching.js";
import { attemptedResult, groupedPercentWindowEntries, mapNullableProviderResult, statusDetailsFromRecord, withStatusDetails, } from "./result-helpers.js";
export const openaiProvider = {
    id: "openai",
    async isAvailable(ctx) {
        if (await hasOpenAIOAuthCached({ maxAgeMs: DEFAULT_OPENAI_AUTH_CACHE_MAX_AGE_MS })) {
            return true;
        }
        // Best-effort: if provider lookup errors, preserve current permissive fallback.
        const availableByProviderId = await isCanonicalProviderAvailable({
            ctx,
            providerId: "openai",
            fallbackOnError: true,
        });
        if (availableByProviderId) {
            return true;
        }
        return false;
    },
    matchesCurrentModel(model) {
        return modelProviderIncludesAny(model, ["openai", "chatgpt", "codex"]);
    },
    async fetch(ctx) {
        const auth = resolveOpenAIOAuth(await readAuthFileCached({ maxAgeMs: 5_000 }));
        const results = await queryOpenAIQuotas({ requestTimeoutMs: ctx.config?.requestTimeoutMs });
        const entries = [];
        const errors = [];
        for (const result of results) {
            if (!result.success) {
                errors.push({ label: result.email ? `OpenAI (${result.email})` : "OpenAI", message: result.error });
                continue;
            }
            entries.push(...groupedPercentWindowEntries({
                group: result.label,
                accounting: {
                    resultType: "rate_limit",
                    acquisitionMethod: "remote_api",
                    ownership: "maintained",
                    authority: "provider_reported",
                    sourceId: result.email,
                },
                windows: [
                    { window: result.windows.hourly, suffix: "5h", label: "5h:" },
                    { window: result.windows.weekly, suffix: "Weekly", label: "Weekly:" },
                    { window: result.windows.monthly, suffix: "Monthly", label: "Monthly:" },
                    { window: result.windows.codeReview, suffix: "Code Review", label: "Code Review:" },
                ],
            }));
        }
        const providerResult = attemptedResult(entries, errors);
        const configured = auth.state === "configured";
        const expiresAt = configured ? auth.expiresAt : undefined;
        return withStatusDetails(providerResult, statusDetailsFromRecord({
            auth_configured: configured ? "true" : "false",
            auth_source: configured ? auth.sourceKey : "(none)",
            token_status: !configured
                ? "(none)"
                : expiresAt && expiresAt < Date.now()
                    ? "expired"
                    : "valid",
            token_expires_at: expiresAt ? new Date(expiresAt).toISOString() : "(none)",
            account_email: configured && auth.email ? sanitizeDisplayText(auth.email) : "(none)",
            account_id: configured && auth.accountId ? sanitizeDisplayText(auth.accountId) : "(none)",
        }));
    },
};
//# sourceMappingURL=openai.js.map
