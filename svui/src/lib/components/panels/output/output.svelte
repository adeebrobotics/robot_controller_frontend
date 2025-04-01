<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
</script>

<div class="bg-muted/50 relative flex flex-col rounded-xl">
  <Badge variant="outline" class="absolute right-3 top-3">Output</Badge>
  <div class="flex-1 overflow-auto">
    <!-- Output content will go here -->
    <div class="text-muted-foreground text-center mt-20">
      <p>Robot controller output will appear here</p>
    </div>
  </div>
</div>
