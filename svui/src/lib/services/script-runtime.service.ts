import { pyodideWorkerService } from './pyodideWorker.service';

export interface ScriptFile {
  url?: string;
  path: string;
  content?: string;
}

export interface ScriptRuntimeSnapshot {
  code: string;
  fileName: string;
  files: ScriptFile[];
  isRunning: boolean;
}

export type ScriptRuntimeListener = (snapshot: ScriptRuntimeSnapshot) => void;

export interface ScriptRunResult {
  success: boolean;
  error?: string;
  result?: unknown;
}

/** Keeps the editor's current script available to commands originating outside the editor. */
class ScriptRuntimeService {
  private snapshot: ScriptRuntimeSnapshot = { code: '', fileName: '', files: [], isRunning: false };
  private readonly listeners = new Set<ScriptRuntimeListener>();

  private emit(): void {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  getSnapshot(): ScriptRuntimeSnapshot {
    return {
      ...this.snapshot,
      files: this.snapshot.files.map((file) => ({ ...file }))
    };
  }

  subscribe(listener: ScriptRuntimeListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  registerScript(code: string, fileName: string, files: ScriptFile[]): void {
    this.snapshot = {
      ...this.snapshot,
      code,
      fileName,
      files: files.map((file) => ({ ...file }))
    };
    this.emit();
  }

  async runCurrentScript(): Promise<ScriptRunResult> {
    const { code, fileName, files } = this.snapshot;
    if (!fileName.trim()) return { success: false, error: 'No Python script is open in the editor.' };
    if (!code.trim()) return { success: false, error: `${fileName} is empty.` };
    if (this.snapshot.isRunning) return { success: false, error: 'A Python script is already running.' };

    this.snapshot = { ...this.snapshot, isRunning: true };
    this.emit();
    try {
      const result = await pyodideWorkerService.asyncRun(code, {}, files);
      if (result.error) return { success: false, error: result.error };
      return { success: true, result: result.result };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    } finally {
      this.snapshot = { ...this.snapshot, isRunning: false };
      this.emit();
    }
  }

  stop(): void {
    pyodideWorkerService.terminate();
    if (this.snapshot.isRunning) {
      this.snapshot = { ...this.snapshot, isRunning: false };
      this.emit();
    }
  }
}

export const scriptRuntimeService = new ScriptRuntimeService();
