<script lang="ts">
  import '../app.css';
  import AppShell from '$lib/shell/AppShell.svelte';

  let { children } = $props();
</script>

{@render children?.()}

<svelte:head>
  <meta name="description" content="Project Delta — an offline-first spatial learning operating system for serious aspirants." />
</svelte:head>

<AppShell />
