type Control = (value?: string) => void | Promise<void>;

const controls = new Map<string, Control>();

export function registerVoiceAppControls(entries: Record<string, Control>): () => void {
  for (const [key, control] of Object.entries(entries)) controls.set(key, control);
  return () => {
    for (const [key, control] of Object.entries(entries)) {
      if (controls.get(key) === control) controls.delete(key);
    }
  };
}

export async function invokeVoiceAppControl(key: string, value?: string): Promise<boolean> {
  const control = controls.get(key);
  if (!control) return false;
  await control(value);
  return true;
}
