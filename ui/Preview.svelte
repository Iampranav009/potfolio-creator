<script lang="ts">
  import { avatarUrl, profileAppearance, type Draft } from '../lib/profile';
  let { draft }: { draft: Draft } = $props();
  let appearance = $derived(profileAppearance(draft));
  let style = $derived(Object.entries(appearance.style).map(([name, value]) => name + ':' + value).join(';'));
  let visible = $derived(draft.links.filter(link => link.visible));
</script>

<div class="profile" class:hero-profile={draft.header === 'hero'} {style}>
  {#if draft.avatar}<img class="profile-avatar" src={avatarUrl(draft.avatar)} alt="" />
  {:else}<div class="profile-avatar initials">{appearance.initials}</div>{/if}
  <h2>{draft.name || 'Your name'}</h2>
  {#if draft.bio}<p>{draft.bio}</p>{/if}
  {#if draft.socials.some(social => social.label)}
    <div class="profile-socials">{#each draft.socials as social}{#if social.label}<span>{social.label}</span>{/if}{/each}</div>
  {/if}
  <div class="profile-links">
    {#each visible as link (link.id)}
      <div class="profile-link" class:featured={link.id === draft.featured}><span>{link.title || 'New link'}</span><span aria-hidden="true">↗</span></div>
    {/each}
  </div>
</div>
