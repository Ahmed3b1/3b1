// "json" fields are saved as plain strings by the config panel, so parse them first.
function toObject(value: unknown): any {
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return undefined;
        try {
            return JSON.parse(trimmed);
        } catch {
            throw new Error("Headers/Body must be valid JSON");
        }
    }
    return value;
}

export async function executeHttpNode(config: any) {
    const { method = "GET", url } = config;

    if (!url) {
        throw new Error("HTTP Request node requires a URL");
    }

    try {
        const headers = toObject(config.headers) || {};
        const body = toObject(config.body);

        const response = await fetch(url, {
            method,
            headers,
            body: body !== undefined && method !== "GET" ? JSON.stringify(body) : undefined,
        });

        const responseData = await response.json().catch(() => ({ text: response.statusText }));

        return {
            status: response.status,
            data: responseData,
        };
    } catch (error: any) {
        throw new Error(`HTTP Request failed: ${error.message}`);
    }
}
