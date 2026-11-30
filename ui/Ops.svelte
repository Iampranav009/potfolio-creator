<script lang="ts">
  import { Tabs } from 'bits-ui';
  import { untrack } from 'svelte';

  type Profile = { handle: string; suspended: boolean; published: string | null };
  type User = { id: string; email: string; plan: 'free' | 'pro'; created_at: string; profiles: Profile[] };
  type Activity = { id: string; kind: string; detail: string; created_at: string; actor_id: string | null; subject_id: string | null };
  type Summary = { users: User[]; activity: Activity[] };
  let { initial }: { initial: Summary } = $props();
  let summary = $state<Summary>(untrack(() => structuredClone(initial)));
  let search = $state('');
  let plan = $state('');
  let status = $state('');
  let sort = $state('newest');
  let error = $state('');
  let busy = $state(false);
  let selected = $state<(Profile & { id: string }) | null>(null);
  let reason = $state('');
  let users = $derived(summary.users.filter(user => {
    return (!plan || user.plan === plan) &&
      (!status || (!user.profiles.length && status === 'unpublished') || user.profiles.some(profile => status === profileStatus(profile))) &&
      [user.email, ...user.profiles.map(profile => profile.handle)].some(value => value.toLowerCase().includes(search.trim().toLowerCase()));
  }).sort((a, b) => sort === 'email' ? a.email.localeCompare(b.email) : sort === 'oldest'
    ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
  let emails = $derived(new Map(summary.users.map(user => [user.id, user.email])));

  let pages = $derived(summary.users.flatMap(user => user.profiles.filter(profile => profile.published)
    .map(profile => ({ ...profile, id: user.id }))));

  function profileStatus(profile: Profile) {
    return profile.suspended ? 'suspended' : profile.published ? 'published' : 'unpublished';
  }

  async function change(user: { id: string }, action: string, value: string) {
    busy = true;
    error = '';
    try {
      const response = await fetch('/api/ops', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subject: user.id, action, value }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save the change.');
      summary = result;
      selected = null;
    } catch (cause) { error = (cause as Error).message; }
    finally { busy = false; }
  }

  async function refresh() {
    busy = true;
    error = '';
    try {
      const response = await fetch('/api/ops', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not refresh the dashboard.');
      summary = await response.json();
    } catch (cause) { error = (cause as Error).message; }
    finally { busy = false; }
  }
</script>

<div class="ops-shell">
  <header class="studio-bar">
    <div><p class="eyebrow">Platform operations</p><h1>Super admin</h1></div>
    <button class="button secondary" type="button" disabled={busy} onclick={refresh}>Refresh</button>
  </header>
  {#if error}<p class="banner error" role="alert">{error}</p>{/if}
  {#if selected}
    <form class="link-card" onsubmit={(event) => {
      event.preventDefault();
      if (selected) void change(selected, selected.suspended ? 'restore' : 'suspend', reason);
    }}>
      <h2>{selected.suspended ? 'Restore' : 'Suspend'} all profiles for @{selected.handle}’s account</h2>
      <label>Reason<textarea required maxlength="300" bind:value={reason}></textarea></label>
      <div class="link-actions">
        <button class="button primary" disabled={busy || !reason.trim()}>Confirm</button>
        <button class="button secondary" type="button" onclick={() => selected = null}>Cancel</button>
      </div>
    </form>
  {/if}

  <Tabs.Root value="users">
    <Tabs.List class="tab-list" aria-label="Platform sections">
      <Tabs.Trigger class="tab" value="users">Users</Tabs.Trigger>
      <Tabs.Trigger class="tab" value="pages">Pages</Tabs.Trigger>
      <Tabs.Trigger class="tab" value="activity">Activity</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content class="tab-content" value="users">
      <div class="ops-filters">
        <label>Search<input type="search" placeholder="Email or handle" bind:value={search} /></label>
        <label>Plan<select bind:value={plan}><option value="">All plans</option><option value="free">Free</option><option value="pro">Pro</option></select></label>
        <label>Status<select bind:value={status}><option value="">All statuses</option><option value="published">Published</option><option value="unpublished">Unpublished</option><option value="suspended">Suspended</option></select></label>
        <label>Sort<select bind:value={sort}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="email">Email</option></select></label>
      </div>
      {#each users as user (user.id)}
        <div class="ops-row">
          <div><strong>{user.email}</strong>
            {#each user.profiles as profile (profile.handle)}
              <p>@{profile.handle} · {profileStatus(profile)}</p>
            {:else}<p>No handle</p>{/each}
          </div>
          <label class="ops-plan">Plan
            <select aria-label={'Plan for ' + user.email} value={user.plan} disabled={busy} onchange={(event) => {
              const value = event.currentTarget.value; event.currentTarget.value = user.plan; void change(user, 'plan', value);
            }}><option value="free">Free</option><option value="pro">Pro</option></select>
          </label>
        </div>
      {:else}<p class="empty">No users match your filters.</p>{/each}
    </Tabs.Content>
    <Tabs.Content class="tab-content" value="pages">
      {#each pages as user (user.handle)}
        <div class="ops-row">
          <div>{#if user.suspended}<strong>@{user.handle}</strong>{:else}<a href={'/u/' + user.handle} target="_blank" rel="noreferrer">@{user.handle} ↗</a>{/if}
          <p>{user.suspended ? 'Suspended' : 'Published'}</p></div>
          <button class="button secondary" type="button" disabled={busy} onclick={() => { selected = user; reason = ''; window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{user.suspended ? 'Restore' : 'Suspend'}</button>
        </div>
      {:else}<p class="empty">No published pages yet.</p>{/each}
    </Tabs.Content>
    <Tabs.Content class="tab-content" value="activity">
      {#each summary.activity as event (event.id)}
        <div class="ops-row">
          <div><strong>{event.kind === 'report' ? 'Page report' : event.kind}</strong><p>{event.detail} · By {event.kind === 'report' ? 'Anonymous visitor' : emails.get(event.actor_id ?? '') ?? 'Unknown'}{event.subject_id && event.subject_id !== event.actor_id ? ' · ' + (emails.get(event.subject_id) ?? 'Unknown') : ''}</p></div>
          <time datetime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time>
        </div>
      {:else}<p class="empty">No activity yet.</p>{/each}
    </Tabs.Content>
  </Tabs.Root>
</div>
