"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSettings = getSettings;
exports.updateSettings = updateSettings;
exports.getSettingsSummary = getSettingsSummary;
const vscode = __importStar(require("vscode"));
const CONFIG_SECTION = 'workflowBox';
function getSettings() {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
    return {
        niutransAppId: config.get('niutrans.appId', ''),
        niutransApiKey: config.get('niutrans.apiKey', ''),
        niutransDefaultFrom: config.get('niutrans.defaultFrom', 'zh'),
        niutransDefaultTo: config.get('niutrans.defaultTo', 'en'),
        sparkMode: config.get('spark.mode', 'websocket'),
        sparkAppId: config.get('spark.appId', ''),
        sparkApiKey: config.get('spark.apiKey', ''),
        sparkApiSecret: config.get('spark.apiSecret', ''),
        sparkAssistantId: config.get('spark.assistantId', ''),
        sparkDomain: config.get('spark.domain', 'generalv3.5'),
        sparkTemperature: config.get('spark.temperature', 0.5),
        sparkTopK: config.get('spark.topK', 4),
        sparkMaxTokens: config.get('spark.maxTokens', 2048)
    };
}
async function updateSettings(updates) {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
    const entries = [
        ['niutransAppId', 'niutrans.appId'],
        ['niutransApiKey', 'niutrans.apiKey'],
        ['niutransDefaultFrom', 'niutrans.defaultFrom'],
        ['niutransDefaultTo', 'niutrans.defaultTo'],
        ['sparkMode', 'spark.mode'],
        ['sparkAppId', 'spark.appId'],
        ['sparkApiKey', 'spark.apiKey'],
        ['sparkApiSecret', 'spark.apiSecret'],
        ['sparkAssistantId', 'spark.assistantId'],
        ['sparkDomain', 'spark.domain'],
        ['sparkTemperature', 'spark.temperature'],
        ['sparkTopK', 'spark.topK'],
        ['sparkMaxTokens', 'spark.maxTokens']
    ];
    for (const [key, configKey] of entries) {
        if (updates[key] !== undefined) {
            await config.update(configKey, updates[key], vscode.ConfigurationTarget.Global);
        }
    }
    return getSettings();
}
function getSettingsSummary(settings) {
    const sparkReady = settings.sparkMode === 'http'
        ? Boolean(settings.sparkApiKey)
        : Boolean(settings.sparkAppId && settings.sparkApiKey && settings.sparkApiSecret);
    return {
        niutransConfigured: Boolean(settings.niutransAppId && settings.niutransApiKey),
        sparkConfigured: sparkReady
    };
}
//# sourceMappingURL=settings.js.map