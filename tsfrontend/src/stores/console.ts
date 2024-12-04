import { defineStore } from 'pinia'

export const useConsoleStore = defineStore('console', {
  state: () => ({
    output: ''
  }),
  actions: {
    updateOutput(content: string) {
      this.output = content
    },
    append(content: string) {
      this.output += content
    },
    clear() {
      this.output = ''
    }
  }
})
