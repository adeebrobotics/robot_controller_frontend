import { defineStore } from 'pinia'

export const useConsoleStore = defineStore('console', {
  state: () => ({
    output: ''
  }),
  actions: {
    updateOutput(content: string) {
      this.output = content
    }
  }
})
