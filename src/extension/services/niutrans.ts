import { createHash } from 'crypto';
import { WorkflowSettings } from './settings';

const ENDPOINT = 'https://api.niutrans.com/v2/text/translate';

type TranslateResult = {
  tgtText: string;
  from?: string;
  to?: string;
};

const toFormBody = (params: Record<string, string>): string => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    search.append(key, value);
  });
  return search.toString();
};

const buildAuthStr = (params: Record<string, string>, apiKey: string): string => {
  const entries: Record<string, string> = { ...params, apikey: apiKey };
  const keys = Object.keys(entries).sort();
  const paramString = keys.map((key) => `${key}=${entries[key]}`).join('&');
  return createHash('md5').update(paramString, 'utf8').digest('hex');
};

export async function translateText(
  settings: WorkflowSettings,
  from: string,
  to: string,
  text: string
): Promise<TranslateResult> {
  if (!settings.niutransAppId || !settings.niutransApiKey) {
    throw new Error('请先在设置中填写小牛翻译 AppId 与 ApiKey');
  }

  const timestamp = Date.now().toString();
  const params: Record<string, string> = {
    from,
    to,
    appId: settings.niutransAppId,
    srcText: text,
    timestamp
  };

  const authStr = buildAuthStr(params, settings.niutransApiKey);
  const body = toFormBody({ ...params, authStr });

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });

  if (!response.ok) {
    throw new Error(`小牛翻译请求失败：${response.status}`);
  }

  const data = (await response.json()) as {
    tgtText?: string;
    from?: string;
    to?: string;
    errorCode?: string;
    errorMsg?: string;
  };

  if (data.errorCode && data.errorCode !== '0') {
    throw new Error(`小牛翻译错误：${data.errorCode} ${data.errorMsg ?? ''}`.trim());
  }

  return {
    tgtText: data.tgtText ?? '',
    from: data.from,
    to: data.to
  };
}
