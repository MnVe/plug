declare function acquireVsCodeApi<T>(): T;

export type WebviewMessage = {
  command: string;
  payload?: Record<string, unknown>;
};

type VsCodeApi = {
  postMessage: (message: WebviewMessage) => void;
  setState: (state: unknown) => void;
  getState: () => unknown;
};

let vscodeApi: VsCodeApi | null = null;

export const getVsCodeApi = (): VsCodeApi => {
  if (!vscodeApi) {
    vscodeApi = acquireVsCodeApi<VsCodeApi>();
  }

  return vscodeApi;
};
