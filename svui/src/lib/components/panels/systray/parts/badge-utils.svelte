<script lang="ts" module>
  import type { MessageType, MessageSource } from "$lib/types/syslog.types";

  // Get color for type badge with proper color coding
  export function getTypeBadgeVariant(type: string) {
    switch (type) {
      case 'info': return 'default';
      case 'warning': return 'outline';
      case 'error': return 'destructive';
      case 'success': return 'secondary';
      default: return 'secondary';
    }
  }

  // Get color classes for message type badges in popover
  export function getTypeColorClasses(type: string) {
    switch (type) {
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'error': return 'bg-red-100 text-red-800 border-red-300';
      case 'success': return 'bg-green-100 text-green-800 border-green-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  }

  // Get color for source badge
  export function getSourceBadgeVariant(source: string) {
    switch (source) {
      case 'system': return 'default';
      case 'api': return 'outline';
      case 'controller': return 'destructive';
      case 'ui': return 'secondary';
      case 'pyscript': return 'secondary';
      case '3dsim': return 'default';
      default: return 'secondary';
    }
  }

  // Get message classes for different types
  export function getMessageClasses(type: string) {
    switch (type) {
      case 'error': return 'border-red-200 bg-red-50';
      case 'warning': return 'border-yellow-200 bg-yellow-50';
      case 'info': return 'border-blue-200 bg-blue-50';
      case 'success': return 'border-green-200 bg-green-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  }
</script>
