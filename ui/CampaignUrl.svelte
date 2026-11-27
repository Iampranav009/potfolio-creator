<script lang="ts">
  import { campaignDestination, campaignFields, taggedCampaignUrl } from '../lib/campaign-url';

  let { url, update }: { url: string; update: (url: string) => void } = $props();
  let destination = $derived(campaignDestination(url));
  let error = $state('');
</script>

<details>
  <summary>Campaign tracking (UTM)</summary>
  {#if destination}
    <p class="field-note">These tags are added to the destination URL.</p>
    {#each campaignFields as [field, label] (field)}
      <label>{label}<input value={destination.searchParams.get(field) ?? ''} maxlength="120" onchange={(event) => {
        const next = taggedCampaignUrl(url, field, event.currentTarget.value);
        if (next) { error = ''; update(next); }
        else {
          event.currentTarget.value = destination?.searchParams.get(field) ?? '';
          error = 'The destination would exceed the URL length limit.';
        }
      }} /></label>
    {/each}
    {#if error}<p role="alert">{error}</p>{/if}
  {:else}
    <p class="field-note">Enter a valid destination URL to add campaign tags.</p>
  {/if}
</details>
