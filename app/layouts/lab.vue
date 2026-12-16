<script setup lang="ts">
// Experiments run full-bleed: no site header or footer. Each page links home itself.
useHead({ htmlAttrs: { class: 'lab' } })
</script>

<template>
  <div class="lab-root">
    <SkipLink />
    <main id="main">
      <slot />
    </main>
  </div>
</template>

<style>
@font-face {
  font-family: 'Anybody';
  src: url('/lab-assets/philly-wrapped/fonts/Anybody-Variable.ttf') format('truetype');
  font-weight: 100 900;
  font-stretch: 50% 150%;
  font-display: swap;
}

.lab-root {
  --pw-orange: #ff5a1f;
  --pw-cobalt: #1d3bff;
  --pw-cream: #f6f0e4;
  --pw-ink: #101010;
  --pw-display: 'Anybody', 'Space Grotesk', system-ui, sans-serif;

  min-height: 100dvh;
  background: var(--pw-ink);
  color: var(--pw-cream);
}

/* Shared type and buttons for lab pages. */
.pw-label {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.pw-display {
  --wdth: 100;
  --wght: 800;
  font-family: var(--pw-display);
  font-variation-settings: 'wdth' var(--wdth), 'wght' var(--wght);
  line-height: 0.88;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.pw-body {
  font-family: var(--font-sans);
  font-size: 18px;
  line-height: 1.35;
  max-width: 30ch;
}
.pw-num {
  font-variant-numeric: tabular-nums;
}

.pw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 16px;
  border: 2px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
}
.pw-btn-solid {
  background: var(--pw-ink);
  border-color: var(--pw-ink);
  color: var(--pw-cream);
}
.pw-btn:disabled {
  opacity: 0.6;
  cursor: progress;
}
</style>
