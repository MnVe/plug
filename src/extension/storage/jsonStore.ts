import * as fs from 'fs/promises';
import * as path from 'path';
import * as vscode from 'vscode';

export async function readJson<T>(
  context: vscode.ExtensionContext,
  fileName: string,
  defaultValue: T
): Promise<T> {
  const folder = context.globalStorageUri.fsPath;
  const filePath = path.join(folder, fileName);

  await fs.mkdir(folder, { recursive: true });

  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch (error) {
    return defaultValue;
  }
}

export async function writeJson<T>(
  context: vscode.ExtensionContext,
  fileName: string,
  value: T
): Promise<void> {
  const folder = context.globalStorageUri.fsPath;
  const filePath = path.join(folder, fileName);

  await fs.mkdir(folder, { recursive: true });
  const payload = JSON.stringify(value, null, 2);
  await fs.writeFile(filePath, payload, 'utf8');
}
