<script lang="ts">
  import { onMount } from 'svelte';
  import { Mic, MicOff } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import { Button } from '$lib/components/ui/button';
  import { voiceCommandService, type VoiceCommandState } from '$lib/services/voice-command.service';

  let voiceState = $state<VoiceCommandState>(voiceCommandService.getState());

  onMount(() => voiceCommandService.subscribe((state) => voiceState = state));

  async function toggleVoiceCommands() {
    if (voiceState.enabled) {
      voiceCommandService.disable();
      return;
    }
    const enabled = await voiceCommandService.enable();
    if (!enabled && voiceCommandService.getState().error) {
      toast.error(voiceCommandService.getState().error ?? 'Unable to enable voice commands');
    }
  }

  function titleText(): string {
    if (voiceState.error) return voiceState.error;
    if (voiceState.pendingPrompt) return voiceState.pendingPrompt;
    if (voiceState.enabled) return voiceState.listening ? 'Voice commands on · listening' : 'Voice commands on';
    return 'Turn voice commands on';
  }
</script>

<Button
  onclick={toggleVoiceCommands}
  variant={voiceState.enabled ? 'default' : 'outline'}
  size="icon"
  title={titleText()}
  aria-label={voiceState.enabled ? 'Turn voice commands off' : 'Turn voice commands on'}
  aria-pressed={voiceState.enabled}
>
  {#if voiceState.enabled}<Mic class="h-[1.2rem] w-[1.2rem]" />{:else}<MicOff class="h-[1.2rem] w-[1.2rem]" />{/if}
  <span class="sr-only">{voiceState.enabled ? 'Voice commands on' : 'Voice commands off'}</span>
</Button>

<span class="sr-only" aria-live="polite">
  {voiceState.transcript}{#if voiceState.response} — {voiceState.response}{/if}
</span>
