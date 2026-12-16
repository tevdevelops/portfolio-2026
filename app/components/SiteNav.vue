<script setup lang="ts">
const links = [
  { label: 'work', to: '/#work' },
  { label: 'lab', to: '/lab' },
  { label: 'about', to: '/about' },
  { label: 'writing', to: '/writing' },
]
</script>

<template>
  <!-- Tighter below 380px so five links and the theme toggle fit beside the mark on small phones. -->
  <nav aria-label="Primary" class="flex items-center gap-2 font-mono text-[11px] whitespace-nowrap uppercase min-[380px]:gap-3 min-[380px]:text-xs sm:gap-5">
    <NuxtLink v-for="l in links" :key="l.label" :to="l.to" class="text-muted hover:text-accent" active-class="text-ink">
      {{ l.label }}
    </NuxtLink>
    <a href="/tevin-rivera-resume.pdf" target="_blank" rel="noopener" class="text-muted hover:text-accent">
      resume<span class="hidden sm:inline" aria-hidden="true"> ↓</span><span class="sr-only"> (opens in a new tab)</span>
    </a>
    <ThemeToggle />
  </nav>
</template>
