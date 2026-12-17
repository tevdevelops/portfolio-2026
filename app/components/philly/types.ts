import type { Component } from 'vue'

export interface CardDef {
  id: string
  title: string
  component: Component
  /** Light cards need dark chrome. */
  light?: boolean
  /** Seconds the entrance animation needs before the viewer can start reading; Infinity waits for them. */
  motion: number
  /** A card people can play with: it plays for a set time, and touching it hands over control. Not shown on the recap. */
  interactive?: { seconds: number }
}
