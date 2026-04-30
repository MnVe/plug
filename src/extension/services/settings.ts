import * as vscode from 'vscode';

export type WorkflowSettings = {
  niutransAppId: string;
  niutransApiKey: string;
  niutransDefaultFrom: string;
  niutransDefaultTo: string;
  sparkMode: 'websocket' | 'http';
  sparkAppId: string;
  sparkApiKey: string;
  sparkApiSecret: string;
  sparkAssistantId: string;
  sparkDomain: string;
  sparkTemperature: number;
  sparkTopK: number;
  sparkMaxTokens: number;
};

export type SettingsSummary = {
  niutransConfigured: boolean;
  sparkConfigured: boolean;
};

const CONFIG_SECTION = 'workflowBox';

export function getSettings(): WorkflowSettings {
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

export async function updateSettings(
  updates: Partial<WorkflowSettings>
): Promise<WorkflowSettings> {
  const config = vscode.workspace.getConfiguration(CONFIG_SECTION);

  const entries: Array<[keyof WorkflowSettings, string]> = [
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

export function getSettingsSummary(settings: WorkflowSettings): SettingsSummary {
  const sparkReady =
    settings.sparkMode === 'http'
      ? Boolean(settings.sparkApiKey)
      : Boolean(settings.sparkAppId && settings.sparkApiKey && settings.sparkApiSecret);

  return {
    niutransConfigured: Boolean(settings.niutransAppId && settings.niutransApiKey),
    sparkConfigured: sparkReady
  };
}
