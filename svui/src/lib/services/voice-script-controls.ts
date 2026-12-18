type ScriptControl = () => void | Promise<void>;

let runScript: ScriptControl | null = null;
let stopScript: ScriptControl | null = null;

export function registerVoiceScriptControls(run: ScriptControl, stop: ScriptControl): () => void {
  runScript = run;
  stopScript = stop;
  return () => {
    if (runScript === run) runScript = null;
    if (stopScript === stop) stopScript = null;
  };
}

export async function runOpenedScript(): Promise<void> {
  if (!runScript) throw new Error('The script editor is not available.');
  await runScript();
}

export function stopOpenedScript(): void {
  stopScript?.();
}
