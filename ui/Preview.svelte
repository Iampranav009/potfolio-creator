<script lang="ts">
  import { avatarUrl, profileAppearance, type Draft } from '../lib/profile';
  import LinkIcon from './LinkIcon.svelte';
  let { draft, demoBanner = '' }: { draft: Draft; demoBanner?: string } = $props();
  let appearance = $derived(profileAppearance(draft));
  let style = $derived(Object.entries(appearance.style).map(([name, value]) => name + ':' + value).join(';'));
  let visible = $derived(draft.links.filter(link => link.visible));
  let banner = $derived(demoBanner || avatarUrl(draft.banner ?? null));
</script>

<div class="profile" class:hero-profile={draft.header === 'hero'} {style}>
  {#if banner}<img class="profile-banner" src={banner} alt="" />{/if}
  {#if draft.avatar}<img class="profile-avatar" src={avatarUrl(draft.avatar)} alt="" />
  {:else}<div class="profile-avatar initials">{appearance.initials}</div>{/if}
  <h2>{draft.name || 'Your name'}</h2>
  {#if draft.bio}<p>{draft.bio}</p>{/if}
  {#if draft.socials.some(social => social.label)}
    <div class="profile-socials">{#each draft.socials as social}{#if social.label}<span>{social.label}</span>{/if}{/each}</div>
  {/if}
  <div class="profile-links">
    {#each visible as link (link.id)}
      <div class="profile-link" class:featured={link.id === draft.featured}>
        {#if link.icon}<LinkIcon id={link.icon} color={link.iconColor} />{/if}
        <span class="profile-link-title">{link.title || 'New link'}</span>
        <svg class="profile-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg>
      </div>
    {/each}
  </div>
</div>
