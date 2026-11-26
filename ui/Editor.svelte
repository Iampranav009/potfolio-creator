<script lang="ts">
  import { Tabs, Switch } from 'bits-ui';
  import { onDestroy, untrack } from 'svelte';
  import { contrast, themes, type Draft, type EditorState } from '../lib/profile';
  import Preview from './Preview.svelte';

  let { initial, site, demo = false }: { initial: EditorState; site: string; demo?: boolean } = $props();
  let draft = $state<Draft>(untrack(() => structuredClone(initial.draft)));
  let tab = $state('Content');
  let mode = $state('edit');
  let revision = $state(untrack(() => initial.revision));
  let publishedRevision = $state(untrack(() => initial.published_revision));
  let dirty = $state(false);
  let pending = $state(false);
  let publishing = $state(false);
  let uploading = $state(false);
  let conflict = $state(false);
  let error = $state('');
  let notice = $state('');
  let suggestion = $state('');
  let timer: ReturnType<typeof setTimeout>;
  let inFlight: Promise<boolean> | null = null;
  const tabs = ['Content', 'Header', 'Design', 'Enhance'];
  let shareUrl = $derived(site + '/u/' + initial.handle);
  const colors = [['background', 'Background'], ['text', 'Text'], ['button', 'Button'], ['buttonText', 'Button text']] as const;
  let status = $derived(pending || (dirty && !error) ? 'Saving…' : error && dirty ? 'Save failed' : publishedRevision === revision ? 'Published' : 'Unpublished changes');
  let preview = $derived(suggestion === 'cta' ? { ...draft, featured: draft.links.find(link => link.visible)?.id ?? null }
    : suggestion === 'contrast' ? { ...draft, design: { ...draft.design, text: readable(draft.design.background), buttonText: readable(draft.design.button) } }
    : suggestion === 'bio' ? { ...draft, bio: draft.bio.slice(0, 137).trimEnd() + '…' } : draft);

  onDestroy(() => {
    clearTimeout(timer);
    if (!demo && dirty && !error && !conflict) void flush();
  });

  function readable(background: string) {
    return contrast(background, '#111111') >= contrast(background, '#ffffff') ? '#111111' : '#ffffff';
  }

  async function call(action: string, body: unknown) {
    const form = body instanceof FormData;
    const response = await fetch('/api/creator/' + action, {
      method: 'POST', headers: form ? undefined : { 'Content-Type': 'application/json' },
      body: form ? body : JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 409) conflict = true;
      throw new Error(result.message || 'Something went wrong. Try again.');
    }
    return result;
  }

  function changed() {
    dirty = true;
    notice = '';
    suggestion = '';
    if (conflict) return;
    error = '';
    clearTimeout(timer);
    timer = setTimeout(() => { void save(); }, 450);
  }

  function save(): Promise<boolean> {
    if (conflict) return Promise.resolve(false);
    if (inFlight) return inFlight;
    if (!dirty) return Promise.resolve(true);
    if (demo) { dirty = false; revision += 1; return Promise.resolve(true); }
    dirty = false;
    pending = true;
    error = '';
    const document = $state.snapshot(draft);
    inFlight = (async () => {
      try {
        revision = (await call('save', { revision, draft: document })).revision;
        return true;
      } catch (reason) {
        error = (reason as Error).message;
        dirty = true;
        return false;
      } finally {
        pending = false;
        inFlight = null;
        if (dirty && !error) {
          clearTimeout(timer);
          timer = setTimeout(() => { void save(); }, 450);
        }
      }
    })();
    return inFlight;
  }

  async function flush() {
    clearTimeout(timer);
    do { if (!await save()) return false; } while (dirty);
    return true;
  }

  async function publish() {
    publishing = true;
    error = '';
    notice = '';
    try {
      if (!await flush()) return;
      const result = await call('publish', { revision });
      publishedRevision = result.revision;
      notice = 'Your page is live.';
    } catch (reason) { error = (reason as Error).message; }
    finally { publishing = false; }
  }

  async function useLatest(keepLocal: boolean) {
    try {
      const response = await fetch('/api/creator/state', { cache: 'no-store' });
      const { page } = await response.json();
      if (!response.ok || !page) throw new Error('Could not load the latest draft.');
      if (!keepLocal) draft = page.draft;
      revision = page.revision;
      publishedRevision = page.published_revision;
      conflict = false;
      error = '';
      dirty = keepLocal;
      if (keepLocal) await save();
    } catch (reason) { error = (reason as Error).message; }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(shareUrl); notice = 'Link copied.'; }
    catch { error = 'Clipboard unavailable. You can select and copy the address.'; }
  }

  function applySuggestion() {
    draft = $state.snapshot(preview);
    changed();
  }

  function move(index: number, delta: number) {
    const links = [...draft.links];
    const [item] = links.splice(index, 1);
    links.splice(index + delta, 0, item);
    draft.links = links;
    changed();
  }

  async function upload(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    uploading = true;
    error = '';
    try {
      const form = new FormData();
      form.set('avatar', file);
      draft.avatar = (await call('avatar', form)).path;
      changed();
    } catch (reason) { error = (reason as Error).message; }
    finally { uploading = false; input.value = ''; }
  }
</script>

<svelte:window onbeforeunload={(event) => {
  if (!demo && (dirty || pending || publishing)) event.preventDefault();
}} />

<div class="editor-shell">
  <header class="studio-bar">
    <div><p class="eyebrow">My page</p><h1>Edit profile</h1></div>
    <div class="studio-actions">
      <span class="status" aria-live="polite">{demo ? 'Demo' : status}</span>
      <button type="button" class="button secondary" onclick={copy} disabled={demo || publishedRevision === null || initial.suspended}>Copy link</button>
      <button type="button" class="button primary" onclick={publish} disabled={demo || publishing || uploading || conflict || initial.suspended}>{publishing ? 'Publishing…' : 'Publish'}</button>
    </div>
  </header>

  {#if initial.suspended}<p class="banner error" role="status">This page is suspended.</p>{/if}
  {#if error}
    <div class="banner error" role="alert">{error}
      {#if conflict}
        <button type="button" onclick={() => useLatest(false)}>Load latest</button>
        <button type="button" onclick={() => useLatest(true)}>Keep my edits</button>
      {:else if dirty}<button type="button" onclick={() => save()}>Retry save</button>{/if}
    </div>
  {/if}
  {#if notice}<p class="banner" role="status">{notice}</p>{/if}

  <div class="mode-switch" aria-label="Editor view">
    <button type="button" aria-pressed={mode === 'edit'} onclick={() => mode = 'edit'}>Edit</button>
    <button type="button" aria-pressed={mode === 'preview'} onclick={() => mode = 'preview'}>Preview</button>
  </div>

  <div class="editor-grid" class:preview-mode={mode === 'preview'}>
    <section class="edit-pane" aria-label="Page settings">
      <fieldset disabled={publishing}>
        <Tabs.Root bind:value={tab} onValueChange={() => suggestion = ''}>
          <Tabs.List class="tab-list" aria-label="Page settings">
            {#each tabs as label}<Tabs.Trigger class="tab" value={label}>{label}</Tabs.Trigger>{/each}
          </Tabs.List>
          <Tabs.Content class="tab-content" value="Content">
            <div class="section-head"><div><h2>Links</h2><p>Choose where visitors can go from your page.</p></div>
              <button type="button" class="button primary" disabled={draft.links.length >= 50} onclick={() => {
                draft.links.push({ id: crypto.randomUUID(), title: '', url: '', visible: true }); changed();
              }}>+ Add link</button>
            </div>
            {#if draft.links.length === 0}<p class="empty">Add a link to your website, work, or social profile.</p>{/if}
            {#each draft.links as link, index (link.id)}
              <article class="link-card">
                <div class="link-card-head">
                  <span class="label">Link {index + 1}</span>
                  <Switch.Root aria-label={'Show link ' + (index + 1)} class="switch" bind:checked={link.visible} onCheckedChange={(value) => {
                    if (!value && draft.featured === link.id) draft.featured = null;
                    changed();
                  }}><Switch.Thumb class="thumb" /></Switch.Root>
                </div>
                <label>Title<input bind:value={link.title} oninput={changed} placeholder="View my work" maxlength="80" /></label>
                <label>URL<input type="url" bind:value={link.url} oninput={changed} placeholder="https://example.com" maxlength="2048" /></label>
                <div class="link-actions">
                  <button type="button" class="button small" disabled={!link.visible} aria-pressed={draft.featured === link.id} onclick={() => {
                    draft.featured = draft.featured === link.id ? null : link.id; changed();
                  }}>{draft.featured === link.id ? '★ Featured CTA' : '☆ Feature'}</button>
                  <button type="button" class="button small" aria-label={'Move link ' + (index + 1) + ' up'} disabled={index === 0} onclick={() => move(index, -1)}>↑</button>
                  <button type="button" class="button small" aria-label={'Move link ' + (index + 1) + ' down'} disabled={index === draft.links.length - 1} onclick={() => move(index, 1)}>↓</button>
                  <button type="button" class="button small danger" aria-label={'Remove link ' + (index + 1)} onclick={() => {
                    if (draft.featured === link.id) draft.featured = null;
                    draft.links.splice(index, 1); changed();
                  }}>Remove</button>
                </div>
              </article>
            {/each}
          </Tabs.Content>

          <Tabs.Content class="tab-content" value="Header">
            <div class="section-head"><div><h2>Profile header</h2><p>Introduce yourself at the top of your page.</p></div></div>
            <div class="link-card">
              <label>Display name<input maxlength="60" bind:value={draft.name} oninput={changed} /></label>
              <label>Bio<textarea maxlength="300" rows="3" bind:value={draft.bio} oninput={changed}></textarea></label>
              <label>Avatar<input type="file" accept="image/png,image/jpeg,image/webp" onchange={upload} disabled={demo || uploading} /></label>
              {#if draft.avatar}<button type="button" class="button small" onclick={() => { draft.avatar = null; changed(); }}>Remove avatar</button>{/if}
              <label>Layout<select bind:value={draft.header} onchange={changed}><option value="compact">Compact</option><option value="hero">Hero</option></select></label>
            </div>
            <div class="section-head"><h3>Social links</h3><button type="button" class="button secondary" disabled={draft.socials.length >= 5} onclick={() => { draft.socials.push({ label: '', url: '' }); changed(); }}>+ Add social</button></div>
            {#each draft.socials as social, index}
              <div class="link-card">
                <label>Label<input bind:value={social.label} oninput={changed} maxlength="30" placeholder="Instagram" /></label>
                <label>URL<input bind:value={social.url} oninput={changed} maxlength="2048" type="url" placeholder="https://" /></label>
                <button type="button" class="button small danger" onclick={() => { draft.socials.splice(index, 1); changed(); }}>Remove social</button>
              </div>
            {/each}
          </Tabs.Content>

          <Tabs.Content class="tab-content" value="Design">
            <div class="section-head"><div><h2>Page design</h2><p>Start with a theme, then make it yours.</p></div></div>
            <div class="theme-grid">
              {#each Object.entries(themes) as [name, theme]}
                <button type="button" class="theme" aria-pressed={draft.design.background === theme.background && draft.design.button === theme.button}
                  onclick={() => { Object.assign(draft.design, theme); changed(); }}>
                  <span style:background={theme.background} style:color={theme.text}>Aa <i style:background={theme.button}></i></span>{name}
                </button>
              {/each}
            </div>
            <div class="link-card">
              <div class="color-grid">
                {#each colors as [key, label]}<label>{label}<input type="color" bind:value={draft.design[key]} oninput={changed} /></label>{/each}
              </div>
              <label>Button shape<select bind:value={draft.design.shape} onchange={changed}><option value="soft">Rounded</option><option value="pill">Pill</option><option value="square">Square</option></select></label>
              <label>Typography<select bind:value={draft.design.font} onchange={changed}><option value="sans">Sans serif</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label>
            </div>
          </Tabs.Content>

          <Tabs.Content class="tab-content" value="Enhance">
            <div class="section-head"><div><h2>Enhance your page</h2><p>Preview a suggestion before adding it to your draft.</p></div></div>
            {@const recommendations = [
              { id: 'cta', label: 'Feature a key link', show: !draft.featured && draft.links.some(link => link.visible) },
              { id: 'contrast', label: 'Improve text contrast', show: contrast(draft.design.background, draft.design.text) < 4.5 || contrast(draft.design.button, draft.design.buttonText) < 4.5 },
              { id: 'bio', label: 'Shorten your bio', show: draft.bio.length > 140 },
            ].filter(item => item.show)}
            {#if recommendations.length === 0}<p class="empty">Your page has no suggestions right now.</p>{/if}
            {#each recommendations as item (item.id)}
              <div class="link-card">
                <h3>{item.label}</h3>
                <div class="link-actions">
                  <button type="button" class="button secondary" onclick={() => { suggestion = suggestion === item.id ? '' : item.id; if (suggestion) mode = 'preview'; }}>{suggestion === item.id ? 'Clear preview' : 'Preview change'}</button>
                  {#if suggestion === item.id}<button type="button" class="button primary" onclick={applySuggestion}>Apply</button>{/if}
                </div>
              </div>
            {/each}
          </Tabs.Content>
        </Tabs.Root>
      </fieldset>
    </section>
    <aside class="preview-pane" aria-label="Live preview">
      <div class="preview-label"><span class="preview-dot"></span>{suggestion ? 'Suggestion preview' : 'Live preview'}</div>
      <div class="phone"><div class="phone-top"></div><Preview draft={preview} /></div>
      {#if suggestion}
        <button type="button" class="button primary preview-apply" disabled={publishing} onclick={applySuggestion}>Apply suggestion</button>
      {/if}
      {#if !demo}
        {#if publishedRevision !== null && !initial.suspended}<a class="share-address" href={shareUrl} target="_blank" rel="noreferrer">{shareUrl.replace(/^https?:[/][/]/, '')} ↗</a>
        {:else}<span class="share-address">{shareUrl.replace(/^https?:[/][/]/, '')}</span>{/if}
      {/if}
    </aside>
  </div>
</div>
