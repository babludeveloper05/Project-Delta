<script lang="ts">
  // Project Delta — LivePage
  // Ported from React/Next.js to Svelte 5 runes.

  import { LIVE_SESSIONS, fmtTime, fmtDate, type LiveSession } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import Avatar from '$lib/components/ui/Avatar.svelte';
  import {
    Radio,
    Users,
    Clock,
    Bell,
    BellRing,
    CalendarDays,
    History,
    ArrowRight,
    PlayCircle,
    Send,
    Info
  } from '@lucide/svelte';

  interface ChatMsg {
    name: string;
    text: string;
    color: string;
  }

  // Initial mock chat roster (seed for the local chat panel). Real-time
  // backend is NOT connected — this is frontend-only demo content.
  const MOCK_CHAT: ChatMsg[] = [
    { name: 'Aarav Mehta', text: 'Sir, can you redo that derivation?', color: 'oklch(0.72 0 35)' },
    { name: 'Diya Sharma', text: 'The torque equation is so clean 🤯', color: 'oklch(0.78 0 200)' },
    { name: 'Arjun Nair', text: 'Rolling without slipping — finally clicked!', color: 'oklch(0.7 0 280)' },
    { name: 'Saanvi Reddy', text: 'Could you solve Q4 from the 2023 paper?', color: 'oklch(0.78 0 300)' },
    { name: 'Vihaan Kapoor', text: 'Quick: solid sphere vs hollow sphere acceleration?', color: 'oklch(0.78 0 160)' },
    { name: 'Ishaan Gupta', text: '5/7 vs 3/5 right? sphere one', color: 'oklch(0.78 0 25)' },
    { name: 'Ananya Iyer', text: 'Yes! 5/7 for solid, 3/5 for hollow 🎯', color: 'oklch(0.78 0 90)' },
    { name: 'Kabir Singh', text: 'Can we do a top precession example next?', color: 'oklch(0.7 0 140)' }
  ];

  // Shared class list for dynamic-color chips (the Svelte Badge only exposes
  // `variant`, not a per-instance `color` prop, so we hand-render the chip
  // with the exact same classes + inline-style background/color as the
  // original React `Badge`).
  const badgeClass =
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider';

  // Static splits of the live schedule (computed once at component init —
  // matches the original's useMemo with empty deps).
  const liveNow: LiveSession | null =
    LIVE_SESSIONS.find((s) => s.status === 'live') ?? null;
  const upcoming: LiveSession[] = LIVE_SESSIONS.filter((s) => s.status === 'upcoming');
  const replays: LiveSession[] = LIVE_SESSIONS.filter((s) => s.status === 'replay');

  // Per-upcoming-session reminder toggles (local UI state).
  let reminders = $state<Record<string, boolean>>({});
  function toggleReminder(id: string) {
    reminders[id] = !reminders[id];
  }

  // Chat — local mock. No realtime backend is connected; "sending" a message
  // just echoes it back into the local list as if the server had received it.
  let chatMessages = $state<ChatMsg[]>([...MOCK_CHAT]);
  let chatInput = $state('');
  let chatScrollEl = $state<HTMLDivElement | null>(null);

  function sendMessage(e: Event) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    chatMessages.push({ name: 'You', text, color: 'oklch(0.78 0 65)' });
    chatInput = '';
    // Auto-scroll to the new message after the DOM updates.
    queueMicrotask(scrollChatToBottom);
  }

  function scrollChatToBottom() {
    if (chatScrollEl) chatScrollEl.scrollTop = chatScrollEl.scrollHeight;
  }

  function viewersLabel(n?: number): string {
    return n ? n.toLocaleString() : '—';
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header + On air badge -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Live" subtitle="Real-time sessions with Delta faculty">
      {#snippet icon()}
        <Radio class="size-5" />
      {/snippet}
      {#snippet right()}
        {#if liveNow}
          <span
            class={badgeClass}
            style="background: {tint('oklch(0.65 0 25)', 0.13)}; color: oklch(0.65 0 25);"
          >
            <span class="relative flex size-1.5">
              <span class="absolute inline-flex size-full rounded-full bg-neutral-500 delta-live-dot"></span>
              <span class="relative inline-flex size-1.5 rounded-full bg-neutral-500"></span>
            </span>
            On air
          </span>
        {/if}
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Live hero (mock player + chat sidebar) -->
  {#if liveNow}
    {@const color = liveNow.color}
    <div class="mb-5" in:enter={{ delay: 0.05 }}>
      <!-- Plain glass div (not GlassCard) so we can apply a subject-tinted
           border via inline style — matches the SyllabusPage Focus-card
           precedent. The original React passed style={{ borderColor:
           tint(color, 0.33) }} to GlassCard; the Svelte GlassCard doesn't
           expose a style prop. (Also: the original's oklch(...)+"55" hex-alpha
           was invalid CSS — this port uses the alpha-injector so the border
           actually renders as intended.) -->
      <div
        class="glass rounded-2xl p-5 delta-component-enter relative overflow-hidden"
        style="border-color: {tint(color, 0.33)};"
      >
        <!-- Top-right radial accent -->
        <div
          class="absolute -right-16 -top-16 size-48 rounded-full opacity-25 pointer-events-none"
          style="background: radial-gradient(circle, {color}, transparent 70%);"
        ></div>

        <div class="relative">
          <!-- Header: LIVE pill + viewers + subject chip -->
          <div class="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-neutral-500/15 text-neutral-500 px-3 py-1.5 text-xs font-semibold">
                <span class="relative flex size-2">
                  <span class="absolute inline-flex size-full rounded-full bg-neutral-500 delta-live-dot"></span>
                  <span class="relative inline-flex size-2 rounded-full bg-neutral-500"></span>
                </span>
                LIVE
              </span>
              <span class="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Users class="size-3.5" />
                {viewersLabel(liveNow.viewers)} watching
              </span>
            </div>
            <span
              class={badgeClass}
              style="background: {tint(color, 0.13)}; color: {color};"
            >{liveNow.subject}</span>
          </div>

          <!-- Player + chat grid -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <!-- Player + meta — 2/3 -->
            <div class="lg:col-span-2">
              <div class="text-xl font-bold text-foreground leading-tight mb-1">
                {liveNow.title}
              </div>
              <div class="text-xs text-muted-foreground mb-3">
                with {liveNow.instructor} · {liveNow.duration} min session
              </div>

              <!-- 16:9 mock player (static placeholder, no real stream) -->
              <div
                class="relative w-full rounded-xl overflow-hidden border border-border"
                style="aspect-ratio: 16 / 9; background: linear-gradient(135deg, {color}, oklch(0.3 0 60));"
              >
                <div class="absolute inset-0 bg-black/35"></div>
                <div class="absolute inset-0 grid place-items-center">
                  <button
                    type="button"
                    class="grid place-items-center size-16 rounded-full bg-white/20 backdrop-blur-md border border-white/40 text-white transition-transform hover:scale-110 delta-focusable"
                    aria-label="Join live session"
                  >
                    <PlayCircle class="size-9" />
                  </button>
                </div>
                <div class="absolute top-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-sm px-2 py-1 text-[10px] font-semibold text-white">
                  <span class="relative flex size-1.5">
                    <span class="absolute inline-flex size-full rounded-full bg-neutral-500 delta-live-dot"></span>
                    <span class="relative inline-flex size-1.5 rounded-full bg-neutral-500"></span>
                  </span>
                  Live now
                </div>
              </div>

              <div class="mt-3">
                <PrimaryButton>
                  <Radio class="size-4" /> Join live
                </PrimaryButton>
              </div>
            </div>

            <!-- Chat sidebar — 1/3 -->
            <div class="lg:col-span-1">
              <div class="rounded-xl border border-border bg-black/20 flex flex-col h-full min-h-[280px]">
                <!-- Chat header -->
                <div class="flex items-center justify-between px-3 py-2 border-b border-border/60">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[11px] font-semibold text-foreground">Live chat</span>
                    <!-- Demo-mode badge: the chat is a local mock, no realtime
                         backend is connected. Kept local (rather than flipping
                         delta.demoMode globally) because no backend call is
                         actually being attempted/failing here — the chat is
                         intentionally frontend-only. -->
                    <span
                      class="inline-flex items-center gap-1 rounded-md bg-warning/15 text-warning px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                      title="Realtime backend not connected — chat is a local demo"
                    >
                      <Info class="size-2.5" />
                      Demo
                    </span>
                  </div>
                  <span class="text-[10px] text-muted-foreground">
                    {viewersLabel(liveNow.viewers)} here
                  </span>
                </div>

                <!-- Messages -->
                <div
                  bind:this={chatScrollEl}
                  class="flex-1 max-h-64 overflow-y-auto scroll-thin p-2.5 space-y-2.5"
                >
                  {#each chatMessages as m, i (i)}
                    <div class="flex items-start gap-2">
                      <Avatar name={m.name} size={24} color={m.color} />
                      <div class="min-w-0 flex-1">
                        <div class="text-[11px] font-semibold text-foreground truncate">
                          {m.name}
                        </div>
                        <div class="text-xs text-muted-foreground leading-snug break-words">
                          {m.text}
                        </div>
                      </div>
                    </div>
                  {/each}
                </div>

                <!-- Input -->
                <form class="px-2.5 py-2 border-t border-border/60" onsubmit={sendMessage}>
                  <div class="flex items-center gap-1.5">
                    <input
                      type="text"
                      bind:value={chatInput}
                      placeholder="Say something…"
                      maxlength={240}
                      aria-label="Send a chat message"
                      class="flex-1 min-w-0 rounded-lg bg-white/5 border border-border px-2.5 py-1.5 text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 delta-focusable"
                    />
                    <button
                      type="submit"
                      class="grid place-items-center size-8 shrink-0 rounded-lg bg-primary text-primary-foreground transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:pointer-events-none delta-focusable"
                      disabled={!chatInput.trim()}
                      aria-label="Send"
                    >
                      <Send class="size-3.5" />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}

  <!-- Upcoming + Recently streamed -->
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
    <!-- Upcoming — 2/3 width -->
    <div class="lg:col-span-2" in:enter={{ delay: 0.1 }}>
      <GlassCard class="p-5 delta-component-enter h-full" hover={false}>
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <CalendarDays class="size-4 text-primary" />
            <span class="text-sm font-semibold">Upcoming</span>
          </div>
          <span class="text-[11px] text-muted-foreground">
            {upcoming.length} sessions scheduled
          </span>
        </div>

        {#if upcoming.length === 0}
          <div class="text-sm text-muted-foreground py-6 text-center">
            No upcoming sessions. Check back soon.
          </div>
        {:else}
          <div class="space-y-2.5 max-h-[600px] overflow-y-auto scroll-thin pr-1">
            {#each upcoming as s, i (s.id)}
              {@const ucolor = s.color}
              <div
                class="flex items-center gap-3 rounded-xl border border-border/60 bg-white/3 p-3 hover:bg-white/5 transition-colors"
                in:enter={{ delay: 0.15 + Math.min(i, 6) * 0.04 }}
              >
                <!-- Time block -->
                <div
                  class="flex flex-col items-center justify-center shrink-0 w-16 rounded-lg py-1.5 px-2"
                  style="background: {tint(ucolor, 0.13)};"
                >
                  <div class="text-sm font-bold" style="color: {ucolor};">
                    {fmtTime(s.startsAt)}
                  </div>
                  <div class="text-[9px] text-muted-foreground mt-0.5">
                    {fmtDate(s.startsAt).split(',')[0]}
                  </div>
                </div>

                <!-- Title + meta -->
                <div class="min-w-0 flex-1">
                  <div class="text-sm font-semibold text-foreground truncate">
                    {s.title}
                  </div>
                  <div class="flex items-center gap-2 mt-1 flex-wrap">
                    <span
                      class={badgeClass}
                      style="background: {tint(ucolor, 0.13)}; color: {ucolor};"
                    >{s.subject}</span>
                    <span class="text-[11px] text-muted-foreground truncate">
                      {s.instructor}
                    </span>
                    <span class="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock class="size-3" />
                      {s.duration} min
                    </span>
                  </div>
                </div>

                <!-- Remind toggle -->
                <GhostButton
                  active={!!reminders[s.id]}
                  onclick={() => toggleReminder(s.id)}
                  class="shrink-0"
                >
                  {#if reminders[s.id]}
                    <BellRing class="size-3.5" /> On
                  {:else}
                    <Bell class="size-3.5" /> Remind
                  {/if}
                </GhostButton>
              </div>
            {/each}
          </div>
        {/if}
      </GlassCard>
    </div>

    <!-- Recently streamed — 1/3 width -->
    <div class="lg:col-span-1" in:enter={{ delay: 0.15 }}>
      <GlassCard class="p-5 delta-component-enter h-full" hover={false}>
        <div class="flex items-center gap-2 mb-3">
          <History class="size-4 text-primary" />
          <span class="text-sm font-semibold">Recently streamed</span>
        </div>

        {#if replays.length === 0}
          <div class="text-sm text-muted-foreground py-6 text-center">
            No replays available.
          </div>
        {:else}
          <div class="space-y-2.5">
            {#each replays as r, i (r.id)}
              {@const rcolor = r.color}
              <div
                class="rounded-xl border border-border/60 bg-white/3 p-3 hover:bg-white/5 transition-colors"
                in:enter={{ delay: 0.2 + Math.min(i, 6) * 0.04 }}
              >
                <div class="flex items-center gap-2 mb-1">
                  <span
                    class={badgeClass}
                    style="background: {tint(rcolor, 0.13)}; color: {rcolor};"
                  >{r.subject}</span>
                  <span class="text-[10px] text-muted-foreground">
                    {fmtDate(r.startsAt)} · {r.duration} min
                  </span>
                </div>
                <div class="text-sm font-semibold text-foreground leading-snug line-clamp-2 mb-2">
                  {r.title}
                </div>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline delta-focusable"
                >
                  <PlayCircle class="size-3.5" /> Watch replay
                  <ArrowRight class="size-3" />
                </button>
              </div>
            {/each}
          </div>
        {/if}
      </GlassCard>
    </div>
  </div>
</div>
