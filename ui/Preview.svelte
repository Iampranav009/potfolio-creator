<script lang="ts">
  import { availabilityLabels, avatarUrl, isBlockActive, profileAppearance, videoPlayerUrl, type Draft } from '../lib/profile';
  import { inquiryFields } from '../lib/inquiry-fields';
  import { onMount } from 'svelte';
  import LinkIcon from './LinkIcon.svelte';
  let { draft, demoBanner = '', hideBranding = false }: { draft: Draft; demoBanner?: string; hideBranding?: boolean } = $props();
  let appearance = $derived(profileAppearance(draft));
  let style = $derived(Object.entries(appearance.style).map(([name, value]) => name + ':' + value).join(';'));
  let now = $state(Date.now());
  onMount(() => {
    const timer = setInterval(() => { now = Date.now(); }, 1000);
    return () => clearInterval(timer);
  });
  let visible = $derived(draft.links.filter(link => isBlockActive(link, now)));
  let banner = $derived(demoBanner || avatarUrl(draft.banner ?? null));
</script>

<div class="profile preview-public-profile" class:hero-profile={draft.header === 'hero'} data-content-layout={draft.contentLayout} {style}>
  <header class="public-profile-bar" class:unbranded={hideBranding} aria-hidden="true">
    <span class="public-share-button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/></svg></span>
    <span class="public-share-button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg></span>
  </header>
  {#if banner}<img class="profile-banner" src={banner} alt="" />{/if}
  {#if draft.avatar}<img class="profile-avatar" src={avatarUrl(draft.avatar)} alt="" />
  {:else}<div class="profile-avatar initials">{appearance.initials}</div>{/if}
  <h2>{draft.name || 'Your name'}</h2>
  {#if draft.availability}<span class="profile-availability">{availabilityLabels[draft.availability]}</span>{/if}
  {#if draft.bio}<p>{draft.bio}</p>{/if}
  {#if draft.socials.some(social => social.label)}
    <div class="profile-socials">{#each draft.socials as social}{#if social.label}<span>{#if social.image}<img class="profile-social-image" src={avatarUrl(social.image)} alt="" />{/if}{social.label}</span>{/if}{/each}</div>
  {/if}
  <div class="profile-links">
    {#each visible as link (link.id)}
      {#if link.kind === 'heading'}
        <h3 class="profile-section-heading">{link.title || 'Section heading'}</h3>
      {:else if link.kind === 'text'}
        <section class="profile-content-block"><h3>{link.title || 'Text block'}</h3><p>{link.description}</p></section>
      {:else if link.kind === 'testimonial'}
        <figure class="profile-content-block profile-testimonial"><blockquote>{link.description || 'Client quote'}</blockquote><figcaption>{link.title || 'Client name'}</figcaption></figure>
      {:else if link.kind === 'video'}
        {@const player = videoPlayerUrl(link.url)}
        <section class="profile-content-block"><h3>{link.title || 'Video'}</h3>{#if player}<iframe class="profile-video" src={player} title={link.title || 'Video'} loading="lazy" allowfullscreen></iframe>{:else}<p>Add a YouTube or Vimeo URL.</p>{/if}</section>
      {:else if link.kind === 'image'}
        <figure class="profile-content-block">{#if link.image}<img src={avatarUrl(link.image)} alt={link.imageAlt ?? ''} />{/if}<figcaption>{link.title || 'Image'}</figcaption></figure>
      {:else}
      <div class="public-link-row profile-link" class:featured={link.id === draft.featured}>
        {#if link.kind === 'whatsapp'}<LinkIcon id="whatsapp" color={link.iconColor} />
        {:else if link.icon}<LinkIcon id={link.icon} color={link.iconColor} />{/if}
        <span class="profile-link-title">{#if link.image}<img class="profile-thumbnail" src={avatarUrl(link.image)} alt={link.imageAlt ?? ''} />{/if}{link.title || 'New link'}{#if (link.kind === 'project' || link.kind === 'service') && link.description}<small class="profile-project-description">{link.description}</small>{/if}{#if link.kind === 'service' && link.priceLabel}<small class="profile-project-description">{link.priceLabel}</small>{/if}</span>
        <svg class="profile-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg>
        <span class="preview-link-share" aria-hidden="true">•••</span>
      </div>
      {/if}
    {/each}
  </div>
  {#if draft.enquiriesEnabled}<div class="inquiry">
    <strong>{draft.inquiryTitle || 'Send an enquiry'}</strong>
    {#each inquiryFields(draft) as field}
      {#if field.type === 'checkboxes'}
        <fieldset class="inquiry-choices"><legend>{field.label}{field.required ? ' *' : ''}</legend>
          {#each field.options ?? [] as option}<label class="inquiry-choice"><input type="checkbox" disabled />{option}</label>{/each}
        </fieldset>
      {:else}<label>{field.label}{field.required ? ' *' : ''}
        {#if field.type === 'dropdown'}<select disabled><option>Choose an option</option>{#each field.options ?? [] as option}<option>{option}</option>{/each}</select>
        {:else if field.type === 'textarea'}<textarea disabled rows="3"></textarea>
        {:else}<input disabled />{/if}
      </label>{/if}
    {/each}
    <span class="profile-link">{draft.inquirySubmitLabel || 'Submit enquiry'}</span>
  </div>{/if}
  {#if draft.subscribersEnabled}<p><span class="profile-link">Sign up for email updates</span></p>{/if}
  <footer class="public-profile-footer">
    <nav aria-label="Preview profile information"><span>Cookie preferences</span><span>Report page</span><span>Privacy</span>{#if !hideBranding}<span>Explore</span>{/if}<span>About this account</span>{#if !hideBranding}<span>More from Foliolynk</span>{/if}</nav>
    {#if !hideBranding}<p class="agency-credit"><span>Developed by</span><a class="agency-brand" href="https://sarvana-nine.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Developed by Sarvana — visit Sarvana">
      <img src="https://sarvana-nine.vercel.app/Sarvana_Brand_Assets/01_Wordmark/sarvana-wordmark-white.svg" alt="Sarvana" />
    </a></p>{/if}
  </footer>
</div>
