<script lang="ts">
  let { handle, url }: { handle: string; url: string } = $props();
  let dialog: HTMLDialogElement;
  let address: HTMLInputElement;
  let opened = $state(false);
  let feedback = $state('');
  let previewFailed = $state(false);
  let preparingShare = $state(false);
  let sharing = $state(false);
  let shareData = $state.raw<ShareData>();
  let path = $derived('/u/' + handle + '/qr');
  let vectorPath = $derived(path + '?format=svg');
  let filename = $derived('portfolio-' + handle + '-qr');
  const caption = 'Scan to view my portfolio.';

  async function open() {
    feedback = '';
    previewFailed = false;
    opened = true;
    dialog.showModal();

    if (shareData || typeof navigator.share !== 'function') return;
    shareData = { title: 'My portfolio QR code', text: caption, url };
    if (typeof navigator.canShare !== 'function') return;

    preparingShare = true;
    try {
      const response = await fetch(path);
      if (!response.ok) return;
      const file = new File([await response.blob()], filename + '.png', { type: 'image/png' });
      const files = [file];
      const withImage = { ...shareData, files };
      if (navigator.canShare(withImage)) shareData = withImage;
    } catch {
      // Keep link sharing available if the image cannot be loaded.
    } finally {
      preparingShare = false;
    }
  }

  async function share() {
    if (!shareData) return;
    sharing = true;
    feedback = '';
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'AbortError') {
        feedback = 'Device sharing is unavailable. You can download the QR code or copy the link.';
      }
    } finally {
      sharing = false;
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      feedback = 'Link copied.';
    } catch {
      address.select();
      feedback = 'Select and copy the address.';
    }
  }
</script>

<button type="button" class="button secondary" aria-haspopup="dialog" onclick={open}>QR code</button>
<dialog bind:this={dialog} class="share-dialog" aria-label="Portfolio QR code" onclose={() => { opened = false; }}>
  <form method="dialog" class="share-close"><button class="public-share-button" aria-label="Close QR code">×</button></form>
  <h2>Portfolio QR code</h2>
  {#if opened}
    {#if previewFailed}
      <p role="status">The QR preview could not load.</p>
    {:else}
      <img src={vectorPath} alt="QR code for your published portfolio" width="240" height="240" onerror={() => { previewFailed = true; }} />
    {/if}
  {/if}
  <p class="caption">{caption}</p>
  <div class="share-copy">
    <input bind:this={address} readonly value={url} aria-label="Published portfolio URL" />
    <button type="button" class="button secondary" onclick={copy}>Copy link</button>
  </div>
  <div class="qr-actions">
    <a class="button primary" href={path} download={filename + '.png'}>Download PNG</a>
    <a class="button secondary" href={vectorPath} download={filename + '.svg'}>Download SVG</a>
    {#if shareData}
      <button type="button" class="button secondary" onclick={share} disabled={preparingShare || sharing}>{preparingShare ? 'Preparing QR code…' : shareData.files ? 'Share QR code' : 'Share link'}</button>
    {/if}
  </div>
  {#if feedback}<p class="share-feedback" role="status">{feedback}</p>{/if}
</dialog>

<style>
  img { display: block; width: min(100%, 15rem); height: auto; aspect-ratio: 1; margin: 1rem auto 0; }
  .caption { margin: .75rem 0 1rem; text-align: center; }
  .qr-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1rem; }
</style>
