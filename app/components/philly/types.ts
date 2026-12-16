import type { Component } from 'vue'

export interface CardDef {
  id: string
  title: string
  component: Component
  /** Light cards need dark chrome. */
  light?: boolean
  /** Seconds the entrance animation needs before the viewer can start reading; Infinity waits for them. */
  motion: number
}
