<script lang="ts">
  import { Tabs, Switch } from 'bits-ui';
  import { onDestroy, untrack } from 'svelte';
  import { applyPortfolioTemplate, availabilityLabels, contrast, hasDestination, gradients, linkIconIds, nameFonts, portfolioTemplates, profileBackgrounds, profileNameFont, profileSearchPreview, themes, type Draft, type EditorState } from '../lib/profile';
  import { linkIcon } from '../lib/link-icons';
  import { imageAccept } from '../lib/profile-image';
  import { prepareProfileImage } from './prepareProfileImage';
  import LinkIcon from './LinkIcon.svelte';
  import Preview from './Preview.svelte';
  import CampaignUrl from './CampaignUrl.svelte';
  import ProfileQr from './ProfileQr.svelte';

  let { initial, site, demo = false }: { initial: EditorState; site: string; demo?: boolean } = $props();
  let draft = $state<Draft>(untrack(() => structuredClone(initial.draft)));
  let lastEdit = untrack(() => structuredClone(initial.draft));
  let undoHistory = $state.raw<Draft[]>([]);
  let redoHistory = $state.raw<Draft[]>([]);
  const historyLimit = 50;
  let search = $derived(profileSearchPreview(draft));
  let activeBlocks = $derived(draft.links.filter(link => !link.archived));
  let archivedBlocks = $derived(draft.links.filter(link => link.archived));
  let tab = $state('Content');
  let mode = $state('edit');
  let revision = $state(untrack(() => initial.revision));
  let publishedRevision = $state(untrack(() => initial.published_revision));
  let dirty = $state(false);
  let pending = $state(false);
  let publishing = $state(false);
  let uploading = $state(false);
  let demoBanner = $state('');
  let conflict = $state(false);
  let error = $state('');
  let notice = $state('');
  let suggestion = $state('');
  let timer: ReturnType<typeof setTimeout>;
  let inFlight: Promise<boolean> | null = null;
  const tabs = ['Content', 'Header', 'Design', 'Enhance'];
  const tabIcons = {
    Content: 'M10 13a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7M14 11a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7',
    Header: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    Design: 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.2h2a3 3 0 0 0 3-3c0-4.7-4-8.5-9-8.5ZM7 11h.01M10 7h.01M15 7h.01M18 10h.01',
    Enhance: 'M12 2 14.4 8.6 21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2ZM19 14v6m-3-3h6',
  };
  let shareUrl = $derived(new URL('/u/' + initial.handle, site || window.location.origin).href);
  const colors = [['background', 'Background'], ['text', 'Text'], ['button', 'Button'], ['buttonText', 'Button text']] as const;
  let status = $derived(pending || (dirty && !error) ? 'Saving…' : error && dirty ? 'Save failed' : publishedRevision === revision ? 'Published' : 'Unpublished changes');
  let preview = $derived(suggestion === 'cta' ? { ...draft, featured: activeBlocks.find(link => link.visible && hasDestination(link))?.id ?? null }
    : suggestion === 'contrast' ? { ...draft, design: { ...draft.design, text: readable(...profileBackgrounds(draft.design)), buttonText: readable(draft.design.button) } }
    : suggestion === 'bio' ? { ...draft, bio: draft.bio.slice(0, 137).trimEnd() + '…' } : draft);

  onDestroy(() => {
    if (demoBanner) URL.revokeObjectURL(demoBanner);
    clearTimeout(timer);
    if (!demo && dirty && !error && !conflict) void flush();
  });

  function readable(...backgrounds: string[]) {
    const score = (color: string) => Math.min(...backgrounds.map(background => contrast(background, color)));
    return score('#111111') >= score('#ffffff') ? '#111111' : '#ffffff';
  }

  function setBackground(gradient: Draft['design']['gradient']) {
    draft.design.gradient = gradient;
    if (gradient === 'custom') {
      draft.design.customGradient ??= { from: draft.design.background, to: '#d7cff8' };
    }
    updateBackgroundText();
  }

  function updateBackgroundText() {
    const backgrounds = profileBackgrounds(draft.design);
    if (backgrounds.some(background => contrast(background, draft.design.text) < 4.5)) {
      draft.design.text = readable(...backgrounds);
    }
    changed();
  }

  async function call(action: string, body: unknown) {
    const form = body instanceof FormData;
    const response = await fetch('/api/creator/' + action, {
      method: 'POST', headers: form ? undefined : { 'Content-Type': 'application/json' },
      body: form ? body : JSON.stringify({ ...(body as Record<string, unknown>), handle: initial.handle }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 409) conflict = true;
      throw new Error(result.message || 'Something went wrong. Try again.');
    }
    return result;
  }

  function changed() {
    undoHistory = [...undoHistory.slice(1 - historyLimit), lastEdit];
    redoHistory = [];
    lastEdit = $state.snapshot(draft);
    scheduleSave();
  }

  function undo() {
    const previous = undoHistory.at(-1);
    if (!previous) return;
    undoHistory = undoHistory.slice(0, -1);
    redoHistory = [...redoHistory, lastEdit];
    replaceDraft(previous);
  }

  function redo() {
    const next = redoHistory.at(-1);
    if (!next) return;
    redoHistory = redoHistory.slice(0, -1);
    undoHistory = [...undoHistory, lastEdit];
    replaceDraft(next);
  }

  function replaceDraft(value: Draft) {
    lastEdit = value;
    draft = structuredClone(value);
    scheduleSave();
  }

  function scheduleSave() {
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
      const response = await fetch('/api/creator/state?handle=' + encodeURIComponent(initial.handle), { cache: 'no-store' });
      const { page } = await response.json();
      if (!response.ok || !page) throw new Error('Could not load the latest draft.');
      if (!keepLocal) {
        draft = page.draft;
        lastEdit = $state.snapshot(draft);
        undoHistory = [];
        redoHistory = [];
        suggestion = '';
      }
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

  function moveActive(index: number, delta: number) {
    const from = draft.links.findIndex(link => link.id === activeBlocks[index]?.id);
    const to = draft.links.findIndex(link => link.id === activeBlocks[index + delta]?.id);
    if (from >= 0 && to >= 0) move(from, to - from);
  }

  let draggedBlock = $state<string | null>(null);
  let dropTarget = $state<string | null>(null);

  function startDrag(event: DragEvent, id: string) {
    if (!event.dataTransfer) return;
    event.dataTransfer.setData('text/plain', id);
    event.dataTransfer.effectAllowed = 'move';
    draggedBlock = id;
  }

  function endDrag() {
    draggedBlock = null;
    dropTarget = null;
  }

  function allowDrop(event: DragEvent, id: string) {
    if (!draggedBlock) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    dropTarget = id === draggedBlock ? null : id;
  }

  function drop(event: DragEvent, id: string) {
    if (!draggedBlock) return;
    event.preventDefault();
    const from = draft.links.findIndex(link => link.id === draggedBlock);
    const to = draft.links.findIndex(link => link.id === id);
    endDrag();
    if (from >= 0 && to >= 0 && from !== to) move(from, to - from);
  }

  function selectLinkIcon(link: Draft['links'][number], icon: NonNullable<Draft['links'][number]['icon']>) {
    const previousDefault = link.icon ? linkIcon(link.icon).label : '';
    if (!link.title.trim() || link.title === previousDefault) link.title = linkIcon(icon).label;
    link.icon = icon;
    changed();
  }

  function removeBanner() {
    if (demoBanner) URL.revokeObjectURL(demoBanner);
    demoBanner = '';
    draft.banner = null;
    changed();
  }

  async function upload(event: Event, field: 'avatar' | 'banner' | 'shareImage' | Draft['links'][number] | Draft['socials'][number], isResume = false) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    uploading = true;
    error = '';
    try {
      if (isResume && (file.type !== 'application/pdf' || !file.size || file.size > 2097152)) {
        throw new Error('Choose a PDF up to 2 MB.');
      }
      const payload = isResume ? file : await prepareProfileImage(file);
      if (demo) {
        if (demoBanner) URL.revokeObjectURL(demoBanner);
        demoBanner = URL.createObjectURL(payload);
        return;
      }
      const form = new FormData();
      const action = isResume ? 'resume' : 'avatar';
      form.set(action, payload);
      const { path } = await call(action, form);
      if (typeof field === 'string') draft[field] = path;
      else if (isResume) (field as Draft['links'][number]).resumeFile = path;
      else field.image = path;
      changed();
    } catch (reason) { error = (reason as Error).message; }
    finally { uploading = false; input.value = ''; }
  }
</script>

{#snippet symbol(path: string)}
  <svg class="editor-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={path} /></svg>
{/snippet}

<svelte:window onbeforeunload={(event) => {
  if (!demo && (dirty || pending || publishing)) event.preventDefault();
}} />

<div class="editor-shell">
  <header class="studio-bar">
    <div><h1>Edit profile</h1><p class="editor-handle">@{initial.handle}</p></div>
    <div class="studio-actions">
      <span class="status" aria-live="polite">{demo ? 'Demo' : status}</span>
      <button type="button" class="button secondary" onclick={copy} disabled={demo || publishedRevision === null || initial.suspended}>Copy link</button>
      {#if !demo && publishedRevision !== null && !initial.suspended}
        <ProfileQr handle={initial.handle} url={shareUrl} />
      {/if}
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
        <div class="link-actions" aria-label="Draft edit history" role="group">
          <button type="button" class="button small" onclick={undo} disabled={!undoHistory.length || uploading || conflict}>Undo</button>
          <button type="button" class="button small" onclick={redo} disabled={!redoHistory.length || uploading || conflict}>Redo</button>
        </div>
        <Tabs.Root bind:value={tab} onValueChange={() => suggestion = ''}>
          <Tabs.List class="tab-list" aria-label="Page settings">
            {#each tabs as label}<Tabs.Trigger class="tab" value={label}>{@render symbol(tabIcons[label as keyof typeof tabIcons])}{label}</Tabs.Trigger>{/each}
          </Tabs.List>
          <Tabs.Content class="tab-content" value="Content">
            <div class="section-head"><div><h2>Page content</h2><p>Organize your links and projects with section headings.</p></div>
              <button type="button" class="button primary" disabled={draft.links.length >= 50} onclick={() => {
                draft.links.push({ id: crypto.randomUUID(), title: '', url: '', visible: true }); changed();
              }}>{@render symbol('M12 5v14M5 12h14')} Add link</button>
            </div>
            {#if draft.links.length === 0}<p class="empty">Add a link to your website, work, or social profile.</p>{/if}
            {#each activeBlocks as link, index (link.id)}
              <article class="link-card" class:block-drop-target={dropTarget === link.id}
                ondragover={(event) => allowDrop(event, link.id)} ondrop={(event) => drop(event, link.id)}>
                <div class="link-card-head">
                  <span class="block-drag-handle" draggable="true" aria-hidden="true"
                    ondragstart={(event) => startDrag(event, link.id)} ondragend={endDrag}>⠿</span>
                  <span class="label link-editor-label">{#if link.icon}<LinkIcon id={link.icon} color={link.iconColor} />{:else}{@render symbol(tabIcons.Content)}{/if}{link.title || 'New link'}</span>
                  <Switch.Root aria-label={'Show link ' + (index + 1)} class="switch" bind:checked={link.visible} onCheckedChange={(value) => {
                    if (!value && draft.featured === link.id) draft.featured = null;
                    changed();
                  }}><Switch.Thumb class="thumb" /></Switch.Root>
                </div>
                <label>{link.kind === 'testimonial' ? 'Attribution' : 'Title'}<input bind:value={link.title} oninput={changed} placeholder={link.kind === 'testimonial' ? 'Client name and role' : 'View my work'} maxlength="80" /></label>
                <label>Block type<select bind:value={link.kind} onchange={() => {
                  if (!hasDestination(link) && draft.featured === link.id) draft.featured = null;
                  if (link.kind === 'resume' && !link.title.trim()) link.title = 'Download résumé';
                  changed();
                }}><option value={undefined}>Link</option><option value="project">Project card</option><option value="heading">Section heading</option><option value="text">Text</option><option value="image">Image</option><option value="video">Video</option><option value="service">Service card</option><option value="whatsapp">WhatsApp enquiry</option><option value="testimonial">Testimonial</option><option value="resume">Résumé</option></select></label>
                {#if link.kind === 'testimonial'}
                  <label>Client quote<textarea bind:value={link.description} oninput={changed} maxlength="240" rows="3"></textarea></label>
                  <label>Original source URL (optional)<input type="url" bind:value={link.url} oninput={changed} maxlength="2048" /></label>
                {/if}
                {#if link.kind === 'project' || link.kind === 'text' || link.kind === 'service'}
                  <label>{link.kind === 'text' ? 'Body text' : 'Description'}<textarea bind:value={link.description} oninput={changed} maxlength="240" rows="3"></textarea></label>
                {/if}
                {#if link.kind === 'service'}<label>Price label<input bind:value={link.priceLabel} oninput={changed} maxlength="50" placeholder="From ₹5,000" /></label>{/if}
                {#if link.kind === 'video'}<label>YouTube or Vimeo URL<input type="url" bind:value={link.url} oninput={changed} placeholder="https://" maxlength="2048" /></label>{/if}
                {#if hasDestination(link) || link.kind === 'image'}
                  <label>{link.kind === 'image' ? 'Upload image' : 'Thumbnail'}<input type="file" accept={imageAccept} disabled={demo || uploading} onchange={(event) => upload(event, link)} /></label>
                  {#if demo}<p class="field-note">Sign in to upload images.</p>{/if}
                  {#if link.image}
                    <label>Image alt text<input bind:value={link.imageAlt} oninput={changed} maxlength="160" /></label>
                    <button type="button" class="button small" onclick={() => { delete link.image; changed(); }}>Remove image</button>
                  {/if}
                {/if}
                {#if link.kind === 'whatsapp'}
                  <label>WhatsApp number with country code<input type="tel" bind:value={link.whatsappNumber} oninput={changed} maxlength="32" /></label>
                  <p class="field-note">This number is public once you publish.</p>
                  <label>Prefilled message<textarea bind:value={link.whatsappMessage} oninput={changed} maxlength="300" rows="2"></textarea></label>
                {:else if hasDestination(link)}
                <label>{link.kind === 'resume' ? 'Public résumé URL' : 'URL'}<input type="url" bind:value={link.url} oninput={changed} placeholder="https://example.com" maxlength="2048" /></label>
                {#if link.kind === 'resume'}
                  <label>Upload PDF<input type="file" accept="application/pdf,.pdf" disabled={demo || uploading} onchange={(event) => upload(event, link, true)} /></label>
                  {#if link.resumeFile}
                    <p class="field-note">The uploaded PDF will be used when you publish.</p>
                    <button type="button" class="button small" onclick={() => { delete link.resumeFile; changed(); }}>Remove PDF</button>
                  {:else}
                    <p class="field-note">{demo ? 'Sign in to upload a PDF, or use a public file link.' : 'Upload a PDF up to 2 MB or use a public file link.'}</p>
                  {/if}
                {/if}
                <CampaignUrl url={link.url} update={(url) => { link.url = url; changed(); }} />
                <div class="icon-settings">
                  <div class="icon-options" role="group" aria-label={'Icon for link ' + (index + 1)}>
                    <button type="button" class="icon-option" aria-pressed={!link.icon} onclick={() => { delete link.icon; changed(); }}>None</button>
                    {#each linkIconIds as id}
                      <button type="button" class="icon-option" aria-pressed={link.icon === id} aria-label={linkIcon(id).label} title={linkIcon(id).label}
                        onclick={() => selectLinkIcon(link, id)}><LinkIcon {id} color="brand" /></button>
                    {/each}
                  </div>
                    {#if link.icon && link.icon !== 'portfolio'}<label>Icon color<select value={link.iconColor ?? 'theme'} onchange={(event) => { link.iconColor = event.currentTarget.value === 'brand' ? 'brand' : 'theme'; changed(); }}><option value="theme">Match theme</option><option value="brand">Brand color</option></select></label>{/if}
                </div>
                {/if}
                <details>
                  <summary>Visibility schedule</summary>
                  <label>Show from (UTC)<input type="datetime-local" value={link.startsAt?.slice(0, 16) ?? ''} onchange={(event) => {
                    const value = event.currentTarget.value;
                    link.startsAt = value ? value + ':00Z' : undefined;
                    changed();
                  }} /></label>
                  <label>Hide from (UTC)<input type="datetime-local" value={link.endsAt?.slice(0, 16) ?? ''} onchange={(event) => {
                    const value = event.currentTarget.value;
                    link.endsAt = value ? value + ':00Z' : undefined;
                    changed();
                  }} /></label>
                </details>
                <div class="link-actions">
                  <button type="button" class="button small" disabled={!link.visible || !hasDestination(link)} aria-pressed={draft.featured === link.id} onclick={() => {
                    draft.featured = draft.featured === link.id ? null : link.id; changed();
                  }}>{draft.featured === link.id ? '★ Featured CTA' : '☆ Feature'}</button>
                  <button type="button" class="button small" aria-label={'Move link ' + (index + 1) + ' up'} disabled={index === 0} onclick={() => moveActive(index, -1)}>↑</button>
                  <button type="button" class="button small" aria-label={'Move link ' + (index + 1) + ' down'} disabled={index === activeBlocks.length - 1} onclick={() => moveActive(index, 1)}>↓</button>
                  <button type="button" class="button small" disabled={draft.links.length >= 50} onclick={() => {
                    const copy = { ...$state.snapshot(link), id: crypto.randomUUID(), visible: false };
                    draft.links.splice(draft.links.findIndex(item => item.id === link.id) + 1, 0, copy);
                    changed();
                  }}>Duplicate</button>
                  <button type="button" class="button small" aria-label={'Archive block ' + (index + 1)} onclick={() => {
                    if (draft.featured === link.id) draft.featured = null;
                    link.archived = true;
                    changed();
                  }}>Archive</button>
                </div>
              </article>
            {/each}
            {#if archivedBlocks.length}
              <details>
                <summary>Archived blocks ({archivedBlocks.length})</summary>
                <p class="field-note">Archived blocks count toward the 50-block limit.</p>
                {#each archivedBlocks as link (link.id)}
                  <div class="link-card"><strong>{link.title || 'Untitled block'}</strong>
                    <div class="link-actions">
                      <button type="button" class="button small" onclick={() => { delete link.archived; link.visible = false; changed(); }}>Restore</button>
                      <button type="button" class="button small danger" onclick={() => {
                        if (!window.confirm('Delete this archived block from the draft?')) return;
                        draft.links = draft.links.filter(item => item.id !== link.id);
                        changed();
                      }}>Delete from draft</button>
                    </div>
                  </div>
                {/each}
              </details>
            {/if}
          </Tabs.Content>

          <Tabs.Content class="tab-content" value="Header">
            <div class="section-head"><div><h2>Profile header</h2><p>Introduce yourself at the top of your page.</p></div></div>
            <div class="link-card">
              <label>Display name<input maxlength="60" bind:value={draft.name} oninput={changed} /></label>
              <div class="font-setting">
                <span class="label" id="name-font-label">Name font</span>
                <div class="font-options" role="group" aria-labelledby="name-font-label">
                  {#each Object.entries(nameFonts) as [id, font]}
                    <button type="button" class="font-option" aria-pressed={profileNameFont(draft) === id}
                      onclick={() => { draft.nameFont = id as NonNullable<Draft['nameFont']>; changed(); }}><span style:font-family={font.family}>Aa</span>{font.label}</button>
                  {/each}
                </div>
              </div>
              <label>Availability<select bind:value={draft.availability} onchange={changed}><option value={undefined}>Hide status</option>{#each Object.entries(availabilityLabels) as [id, label]}<option value={id}>{label}</option>{/each}</select></label>
              <label>Bio<textarea maxlength="300" rows="3" bind:value={draft.bio} oninput={changed}></textarea></label>
              <details>
                <summary>Search and sharing</summary>
                <p class="field-note">Help people find you: use the public name people search for, add your role or specialty, and write a specific description. Add your LinkedIn, Instagram, GitHub, YouTube, and other public accounts using the same name—Foliolynk connects them to your profile for search engines.</p>
                <label>Search title<input maxlength="70" placeholder="Your name — role or specialty" bind:value={draft.searchTitle} oninput={changed} /></label>
                <label>Search description<textarea maxlength="160" rows="3" placeholder="Who you are, what you do, and who you help" bind:value={draft.searchDescription} oninput={changed}></textarea></label>
                <label><input type="checkbox" bind:checked={draft.noIndex} onchange={changed} /> Ask search engines to exclude my page</label>
                <p class="field-note">Anyone with the link can still open your published page. Search engines decide when and where an eligible page appears.</p>
                <div class="link-card"><strong>{search.title}</strong>{#if search.description}<p>{search.description}</p>{/if}</div>
              </details>
              <label><input type="checkbox" bind:checked={draft.subscribersEnabled} onchange={changed} /> Let visitors sign up for email updates</label>
              <label>Avatar<input type="file" accept={imageAccept} onchange={(event) => upload(event, 'avatar')} disabled={demo || uploading} /></label>
              {#if draft.avatar}<button type="button" class="button small" onclick={() => { draft.avatar = null; changed(); }}>Remove avatar</button>{/if}
              <label>Profile banner <span class="field-note">PNG, JPEG, WebP, AVIF, or GIF · Large images resize automatically</span><input type="file" accept={imageAccept} onchange={(event) => upload(event, 'banner')} disabled={uploading} /></label>
              <label>Social sharing image <span class="field-note">PNG, JPEG, WebP, AVIF, or GIF · Large images resize automatically</span><input type="file" accept={imageAccept} onchange={(event) => upload(event, 'shareImage')} disabled={demo || uploading} /></label>
              {#if draft.shareImage}
                <img class="profile-thumbnail" src={'/api/avatar?path=' + encodeURIComponent(draft.shareImage)} alt="Social sharing preview" />
                <button type="button" class="button small" onclick={() => { draft.shareImage = null; changed(); }} disabled={uploading}>Remove sharing image</button>
              {/if}
              {#if draft.banner || demoBanner}<button type="button" class="button small" onclick={removeBanner} disabled={uploading}>Remove banner</button>{/if}
              <label>Layout<select bind:value={draft.header} onchange={changed}><option value="compact">Compact</option><option value="hero">Hero</option></select></label>
            </div>
            <div class="section-head"><h3>Social links</h3><button type="button" class="button secondary" disabled={draft.socials.length >= 5} onclick={() => { draft.socials.push({ label: '', url: '' }); changed(); }}>+ Add social</button></div>
            {#each draft.socials as social, index}
              <div class="link-card">
                <label>Label<input bind:value={social.label} oninput={changed} maxlength="30" placeholder="Instagram" /></label>
                <label>URL<input bind:value={social.url} oninput={changed} maxlength="2048" type="url" placeholder="https://" /></label>
                <label>Social link image (optional)<input type="file" accept={imageAccept} disabled={demo || uploading} onchange={(event) => upload(event, social)} /></label>
                {#if social.image}<button type="button" class="button small" onclick={() => { delete social.image; changed(); }}>Remove social image</button>{/if}
                <button type="button" class="button small danger" onclick={() => { draft.socials.splice(index, 1); changed(); }}>Remove social</button>
              </div>
            {/each}
            <div class="section-head"><div><h2>Contact form</h2><p>Publish changes to show or hide the form below your links.</p></div></div>
            <div class="link-card">
              <label><input type="checkbox" bind:checked={draft.enquiriesEnabled} onchange={changed} /> Show contact form on my public profile</label>
              {#if draft.enquiriesEnabled}
                <strong>Required contact fields</strong>
                <label><input type="checkbox" checked={!draft.enquiryOptionalName} onchange={(e) => { draft.enquiryOptionalName = !e.currentTarget.checked; changed(); }} /> Name</label>
                <label><input type="checkbox" checked={!draft.enquiryOptionalEmail} onchange={(e) => { draft.enquiryOptionalEmail = !e.currentTarget.checked; changed(); }} /> Email</label>
                <label><input type="checkbox" bind:checked={draft.enquiryRequirePhone} onchange={changed} /> Phone number</label>
                <label><input type="checkbox" bind:checked={draft.enquiryEmailEnabled} onchange={changed} /> Email me when I receive an enquiry</label>
                <label><input type="checkbox" bind:checked={draft.enquiryAskBudget} onchange={changed} /> Ask for a project budget</label>
                <label><input type="checkbox" bind:checked={draft.enquiryAskService} onchange={changed} /> Ask which service the visitor needs</label>
                {#if draft.enquiryAskService}
                  <label>Service dropdown options
                    <span class="field-note">One per line, up to 30. Leave blank for a text field.</span>
                    <textarea rows="4" placeholder={'Consultation\nWeb design'} value={(draft.enquiryOptions ?? []).join('\n')}
                      onchange={(e) => {
                        draft.enquiryOptions = [...new Set(e.currentTarget.value.split('\n').map(s => s.trim()).filter(Boolean))];
                        changed();
                      }}></textarea>
                  </label>
                {/if}
              {/if}
            </div>
          </Tabs.Content>

          <Tabs.Content class="tab-content" value="Design">
            <div class="section-head"><div><h2>Page design</h2><p>Start with a theme, then make it yours.</p></div></div>
            {#if initial.plan === 'pro'}
              <label><input type="checkbox" bind:checked={draft.hideBranding} onchange={changed} /> Hide platform branding after publishing</label>
            {/if}
            <label>Content layout<select bind:value={draft.contentLayout} onchange={changed}>
              <option value={undefined}>Compact list</option><option value="wide">Full-width cards</option><option value="grid">Two-column cards</option>
            </select></label>
            <div class="link-card">
              <h3>Portfolio templates</h3>
              <p class="field-note">{draft.links.length ? 'Apply the template’s design while keeping your blocks.' : 'Apply a layout and add starter section headings.'}</p>
              <div class="link-actions">
                {#each Object.entries(portfolioTemplates) as [id, template]}
                  <button type="button" class="button secondary" disabled={'pro' in template && initial.plan !== 'pro'} onclick={() => {
                    draft = applyPortfolioTemplate($state.snapshot(draft), id as keyof typeof portfolioTemplates, () => crypto.randomUUID());
                    changed();
                  }}>{template.label}{'pro' in template ? ' · Pro' : ''}</button>
                {/each}
              </div>
            </div>
            <h3>Theme palettes</h3>
            <div class="theme-grid">
              {#each Object.entries(themes) as [name, theme]}
                <button type="button" class="theme" aria-pressed={!draft.design.gradient && draft.design.background === theme.background && draft.design.button === theme.button}
                  onclick={() => { Object.assign(draft.design, theme, { gradient: null }); changed(); }}>
                  <span style:background={theme.background} style:color={theme.text}>Aa <i style:background={theme.button}></i></span>{name}
                </button>
              {/each}
            </div>
            <div class="link-card">
              <span class="label" id="gradient-label">Background gradient</span>
              <div class="gradient-options" role="group" aria-labelledby="gradient-label">
                <button type="button" class="font-option" aria-pressed={!draft.design.gradient} onclick={() => setBackground(null)}>Solid</button>
                {#each Object.entries(gradients) as [id, gradient]}
                  <button type="button" class="font-option" aria-pressed={draft.design.gradient === id}
                    onclick={() => setBackground(id as keyof typeof gradients)}>
                    <span class="gradient-swatch" style:background={'linear-gradient(135deg,' + gradient.from + ',' + gradient.to + ')'}></span>{gradient.label}
                  </button>
                {/each}
                <button type="button" class="font-option" aria-pressed={draft.design.gradient === 'custom'} onclick={() => setBackground('custom')}>Custom gradient</button>
              </div>
              {#if draft.design.gradient === 'custom' && draft.design.customGradient}
                <div class="color-grid">
                  <label>Gradient start<input type="color" bind:value={draft.design.customGradient.from} oninput={updateBackgroundText} /></label>
                  <label>Gradient end<input type="color" bind:value={draft.design.customGradient.to} oninput={updateBackgroundText} /></label>
                </div>
              {/if}
              <div class="color-grid">
                {#each colors as [key, label]}{#if key !== 'background' || !draft.design.gradient}<label>{label}<input type="color" bind:value={draft.design[key]} oninput={changed} /></label>{/if}{/each}
              </div>
              <label>Button shape<select bind:value={draft.design.shape} onchange={changed}><option value="soft">Rounded</option><option value="pill">Pill</option><option value="square">Square</option></select></label>
              <label>Body font<select value={draft.design.font === 'serif' ? 'serif' : 'sans'} onchange={(event) => { draft.design.font = event.currentTarget.value === 'serif' ? 'serif' : 'sans'; changed(); }}><option value="sans">Manrope</option><option value="serif">Instrument Serif</option></select></label>
            </div>
          </Tabs.Content>

          <Tabs.Content class="tab-content" value="Enhance">
            <div class="section-head"><div><h2>Enhance your page</h2><p>Preview a suggestion before adding it to your draft.</p></div></div>
            {@const recommendations = [
              { id: 'cta', label: 'Feature a key link', show: !draft.featured && activeBlocks.some(link => link.visible && hasDestination(link)) },
              { id: 'contrast', label: 'Improve text contrast', show: profileBackgrounds(draft.design).some(background => contrast(background, draft.design.text) < 4.5) || contrast(draft.design.button, draft.design.buttonText) < 4.5 },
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
      <div class="preview-stage">
        <div class="preview-device">
          <div class="device-screen">
            <div class="device-status" aria-hidden="true"><span>9:41</span><i></i><svg viewBox="0 0 40 14" width="37" height="14" fill="currentColor"><path d="M1 10h2v3H1zm4-3h2v6H5zm4-3h2v9H9zm4-3h2v12h-2z"/><rect x="20" y="3" width="16" height="9" rx="2" fill="none" stroke="currentColor"/><rect x="22" y="5" width="12" height="5" rx="1"/><path d="M37 6h2v3h-2z"/></svg></div>
            <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to scroll the phone screen.) -->
            <div class="device-scroll" tabindex="0" role="region" aria-label="Phone screen"><Preview draft={preview} {demoBanner} hideBranding={initial.plan === 'pro' && !!preview.hideBranding} /></div>
            <div class="device-home" aria-hidden="true"></div>
          </div>
        </div>
      </div>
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
