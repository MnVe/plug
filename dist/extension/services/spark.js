"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.callSparkAssistant = callSparkAssistant;
const crypto_1 = require("crypto");
const ws_1 = __importDefault(require("ws"));
const HTTP_ENDPOINT = 'https://spark-api-open.xf-yun.com/v1/chat/completions';
const DOMAIN_ALIASES = {
    general: 'generalv3',
    generalv3: 'generalv3',
    'generalv3.5': 'generalv3.5',
    lite: 'lite',
    'max-32k': 'max-32k',
    'pro-128k': 'pro-128k',
    '4.0ultra': '4.0Ultra',
    kjwx: 'kjwx'
};
const WS_ENDPOINTS = {
    '4.0Ultra': { host: 'spark-api.xf-yun.com', path: '/v4.0/chat' },
    'generalv3.5': { host: 'spark-api.xf-yun.com', path: '/v3.5/chat' },
    'max-32k': { host: 'spark-api.xf-yun.com', path: '/chat/max-32k' },
    'pro-128k': { host: 'spark-api.xf-yun.com', path: '/chat/pro-128k' },
    generalv3: { host: 'spark-api.xf-yun.com', path: '/v3.1/chat' },
    lite: { host: 'spark-api.xf-yun.com', path: '/v1.1/chat' },
    kjwx: { host: 'spark-openapi-n.cn-huabei-1.xf-yun.com', path: '/v1.1/chat_kjwx' }
};
const formatSparkError = (code, message) => {
    const fallback = `星火错误：${code ?? 'unknown'} ${message ?? ''}`.trim();
    if (!code) {
        return fallback;
    }
    if (code === 10003) {
        return `星火错误：${code} 请求参数错误，请检查 AppId/ApiKey/ApiSecret 与 Domain。`;
    }
    if (code === 10005) {
        const hint = message && /assistant info|data not found|10404/i.test(message)
            ? '星火助手不存在或无权限，请检查 AssistantId 是否正确、已发布并绑定到 AppId。'
            : '星火参数错误，请检查 AppId/ApiKey/ApiSecret 及模型参数。';
        return `星火错误：${code} ${hint}`;
    }
    if (code === 10016 || code === 11200) {
        return `星火错误：${code} 未开通相关权限或授权不足，请在控制台检查应用授权。`;
    }
    if (code === 10110) {
        return `星火错误：${code} 服务繁忙，请稍后再试。`;
    }
    return fallback;
};
const normalizeDomain = (value) => {
    const key = value.trim().toLowerCase();
    return DOMAIN_ALIASES[key] ?? '';
};
const resolveSparkParams = (settings) => {
    const domainInput = settings.sparkDomain || 'generalv3.5';
    const domain = normalizeDomain(domainInput);
    if (!domain) {
        throw new Error('星火 Domain 无效，请使用 generalv3.5 / generalv3 / lite 等有效值');
    }
    const temperature = Number(settings.sparkTemperature);
    if (!Number.isFinite(temperature) || temperature < 0 || temperature > 1) {
        throw new Error('星火 Temperature 需要在 0-1 之间（例如 0.5）');
    }
    const topK = Number(settings.sparkTopK);
    if (!Number.isFinite(topK) || !Number.isInteger(topK) || topK < 1 || topK > 6) {
        throw new Error('星火 TopK 需要在 1-6 的整数范围内');
    }
    const maxTokens = Number(settings.sparkMaxTokens);
    if (!Number.isFinite(maxTokens) ||
        !Number.isInteger(maxTokens) ||
        maxTokens < 1 ||
        maxTokens > 4096) {
        throw new Error('星火 Max Tokens 需要在 1-4096 的整数范围内');
    }
    return {
        domain,
        temperature,
        topK,
        maxTokens
    };
};
const resolveWsEndpoint = (domain) => {
    const endpoint = WS_ENDPOINTS[domain];
    if (!endpoint) {
        throw new Error('当前 Domain 未匹配到 WebSocket 接口地址');
    }
    return endpoint;
};
const buildWsUrl = (settings, domain) => {
    const endpoint = resolveWsEndpoint(domain);
    const date = new Date().toUTCString();
    const signatureOrigin = `host: ${endpoint.host}\ndate: ${date}\nGET ${endpoint.path} HTTP/1.1`;
    const signature = (0, crypto_1.createHmac)('sha256', settings.sparkApiSecret)
        .update(signatureOrigin)
        .digest('base64');
    const authorizationOrigin = `api_key="${settings.sparkApiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;
    const authorization = Buffer.from(authorizationOrigin).toString('base64');
    const url = new URL(`wss://${endpoint.host}${endpoint.path}`);
    url.searchParams.set('authorization', authorization);
    url.searchParams.set('date', date);
    url.searchParams.set('host', endpoint.host);
    return url.toString();
};
const buildPayload = (settings, content) => {
    const params = resolveSparkParams(settings);
    return {
        header: {
            app_id: settings.sparkAppId.trim(),
            uid: 'workflow-box'
        },
        parameter: {
            chat: {
                domain: params.domain,
                temperature: params.temperature,
                top_k: params.topK,
                max_tokens: params.maxTokens
            }
        },
        payload: {
            message: {
                text: [
                    {
                        role: 'user',
                        content
                    }
                ]
            }
        }
    };
};
const callSparkHttp = async (settings, content) => {
    const apiPassword = settings.sparkApiKey.trim();
    if (!apiPassword) {
        throw new Error('请先在设置中填写星火 APIPassword');
    }
    const params = resolveSparkParams(settings);
    const payload = {
        model: params.domain,
        messages: [
            {
                role: 'user',
                content
            }
        ],
        temperature: params.temperature,
        top_k: params.topK,
        max_tokens: params.maxTokens,
        stream: false
    };
    const response = await fetch(HTTP_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiPassword}`
        },
        body: JSON.stringify(payload)
    });
    if (!response.ok) {
        const text = await response.text();
        throw new Error(`星火请求失败：${response.status} ${text}`.trim());
    }
    const data = (await response.json());
    if (typeof data.code === 'number' && data.code !== 0) {
        throw new Error(`星火错误：${data.code} ${data.message ?? ''}`.trim());
    }
    if (data.error?.message) {
        throw new Error(`星火错误：${data.error.message}`);
    }
    const text = data.choices?.[0]?.message?.content ?? '';
    if (!text.trim()) {
        throw new Error('星火未返回内容');
    }
    return text.trim();
};
const callSparkWebSocket = async (settings, content) => {
    const appId = settings.sparkAppId.trim();
    const apiKey = settings.sparkApiKey.trim();
    const apiSecret = settings.sparkApiSecret.trim();
    if (!appId || !apiKey || !apiSecret) {
        throw new Error('请先在设置中填写星火 AppId / ApiKey / ApiSecret');
    }
    if (appId.length > 8) {
        throw new Error('星火 AppId 长度不能超过 8 位');
    }
    const params = resolveSparkParams(settings);
    const wsUrl = buildWsUrl(settings, params.domain);
    return new Promise((resolve, reject) => {
        const ws = new ws_1.default(wsUrl);
        let result = '';
        let settled = false;
        const idleTimeoutMs = 45000;
        let timeout;
        const resetTimeout = () => {
            if (timeout) {
                clearTimeout(timeout);
            }
            timeout = setTimeout(() => {
                ws.terminate();
                if (settled) {
                    return;
                }
                settled = true;
                reject(new Error('星火请求超时'));
            }, idleTimeoutMs);
        };
        const settleResolve = (value) => {
            if (settled) {
                return;
            }
            settled = true;
            if (timeout) {
                clearTimeout(timeout);
            }
            resolve(value);
        };
        const settleReject = (message) => {
            if (settled) {
                return;
            }
            settled = true;
            if (timeout) {
                clearTimeout(timeout);
            }
            reject(new Error(message));
        };
        ws.on('open', () => {
            resetTimeout();
            ws.send(JSON.stringify(buildPayload(settings, content)));
        });
        ws.on('message', (data) => {
            resetTimeout();
            try {
                const message = JSON.parse(data.toString());
                if (message.header?.code && message.header.code !== 0) {
                    ws.close();
                    settleReject(formatSparkError(message.header.code, message.header.message));
                    return;
                }
                const chunk = message.payload?.choices?.text?.[0]?.content ?? '';
                result += chunk;
                const statusValue = message.header?.status ?? message.payload?.choices?.status;
                const status = typeof statusValue === 'number' ? statusValue : Number(statusValue ?? NaN);
                if (status === 2) {
                    ws.close();
                    settleResolve(result.trim());
                }
            }
            catch (error) {
                ws.close();
                settleReject('星火响应解析失败');
            }
        });
        ws.on('error', (error) => {
            settleReject(`星火连接失败：${error.message}`);
        });
        ws.on('close', () => {
            if (!settled) {
                if (result.trim()) {
                    settleResolve(result.trim());
                    return;
                }
                settleReject('星火连接已关闭，未收到完整响应');
            }
        });
    });
};
async function callSparkAssistant(settings, content) {
    const mode = settings.sparkMode || 'websocket';
    if (mode === 'http') {
        return callSparkHttp(settings, content);
    }
    return callSparkWebSocket(settings, content);
}
//# sourceMappingURL=spark.js.map