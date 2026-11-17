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
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-950/40 dark:text-yellow-200 dark:border-yellow-800';
      case 'error': return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800';
      case 'success': return 'bg-green-100 text-green-800 border-green-300 dark:bg-green-950/40 dark:text-green-200 dark:border-green-800';
      default: return 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600';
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

  export function getSourceColorClasses(source: string) {
    switch (source) {
      case 'system': return 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600';
      case 'api': return 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-200 dark:border-indigo-800';
      case 'controller': return 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/40 dark:text-orange-200 dark:border-orange-800';
      case 'ui': return 'bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-950/40 dark:text-teal-200 dark:border-teal-800';
      case 'pyscript': return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800';
      case '3dsim': return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/40 dark:text-purple-200 dark:border-purple-800';
      default: return 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600';
    }
  }

  // Get message classes for different types
  export function getMessageClasses(type: string) {
    switch (type) {
      case 'error': return 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200';
      case 'warning': return 'border-yellow-200 bg-yellow-50 text-yellow-900 dark:border-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-200';
      case 'info': return 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200';
      case 'success': return 'border-green-200 bg-green-50 text-green-900 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200';
      default: return 'border-gray-200 bg-gray-50 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200';
    }
  }
</script>
