<script lang="ts">
  import type { Draft } from '../lib/profile';
  import { inquiryFields, type InquiryField } from '../lib/inquiry-fields';
  let { draft = $bindable(), changed }: { draft: Draft; changed: () => void } = $props();
  let fields = $derived(inquiryFields(draft));
  let open = $state('');
  let showConfirmation = $state(false);
  function update(id: string, patch: Partial<InquiryField>) {
    draft.inquiryFields = fields.map(f => f.id === id ? { ...f, ...patch } : f);
    changed();
  }
  function add() {
    const id = 'custom_' + crypto.randomUUID();
    draft.inquiryFields = [...fields, { id, label: 'New question', type: 'text', required: false }];
    open = id;
    changed();
  }
  function move(index: number, direction: number) {
    const next = [...fields];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    draft.inquiryFields = next;
    changed();
  }
</script>

<div class="section-head"><div><h2>Contact form</h2><p>Build the enquiry form visitors see below your links.</p></div></div>
<div class="form-builder-settings">
  <label><input type="checkbox" bind:checked={draft.enquiriesEnabled} onchange={changed} /> Show form on public portfolio</label>
  <p class="field-note">Save your settings, then publish to update the live form.</p>
  {#if draft.enquiriesEnabled}
    <label>Form heading<input maxlength="100" placeholder="Send an enquiry" bind:value={draft.inquiryTitle} oninput={changed} /></label>
    <label>Submit button text<input maxlength="60" placeholder="Submit enquiry" bind:value={draft.inquirySubmitLabel} oninput={changed} /></label>
    <div class="form-confirmation-settings">
      <label>Confirmation message
        <span class="field-note">Shown after a successful submission. Leave blank to use “Form submitted.”</span>
        <textarea rows="3" maxlength="500" placeholder="Form submitted." bind:value={draft.inquiryConfirmationMessage} oninput={changed}></textarea>
      </label>
      <button type="button" class="button secondary small" aria-expanded={showConfirmation}
        onclick={() => showConfirmation = !showConfirmation}>{showConfirmation ? 'Hide confirmation preview' : 'Preview confirmation'}</button>
      {#if showConfirmation}
        <div class="form-confirmation-preview">
          <span aria-hidden="true">✓</span>
          <p>{draft.inquiryConfirmationMessage?.trim() || 'Form submitted.'}</p>
        </div>
      {/if}
    </div>
    <label><input type="checkbox" bind:checked={draft.enquiryEmailEnabled} onchange={changed} /> Email me about new enquiries</label>
  {/if}
</div>
{#if draft.enquiriesEnabled}
  <div class="section-head"><div><h3>Form fields</h3><p>Open a field to rename it, choose its type or edit its options.</p></div></div>
  <div class="form-field-list">
    {#each fields as field, index (field.id)}
      {@const contact = ['name', 'email', 'phone'].includes(field.id)}
      <div class="form-field-card">
        <button type="button" class="form-field-toggle" aria-expanded={open === field.id}
          onclick={() => open = open === field.id ? '' : field.id}>
          <span><strong>{field.label || 'Untitled field'}</strong><small>{contact ? 'Contact field' : field.type === 'checkboxes' ? 'Checkboxes' : field.type === 'dropdown' ? 'Dropdown' : field.type === 'textarea' ? 'Long answer' : 'Short answer'} · {field.required ? 'Required' : 'Optional'}</small></span>
          <span aria-hidden="true">{open === field.id ? '−' : '+'}</span>
        </button>
        {#if open === field.id}
          <div class="form-field-body">
            <label>Field label<input value={field.label} maxlength="100" oninput={e => update(field.id, { label: e.currentTarget.value })} /></label>
            {#if contact}<p class="field-note">You can rename this field and change whether it is required. Its contact format stays the same.</p>
            {:else}
              <label>Field type<select value={field.type} onchange={e => update(field.id, { type: e.currentTarget.value as InquiryField['type'],
                options: ['dropdown', 'checkboxes'].includes(e.currentTarget.value) ? field.options?.length ? field.options : ['Option 1'] : undefined })}>
                <option value="text">Short answer</option><option value="textarea">Long answer</option>
                <option value="dropdown">Dropdown — choose one</option><option value="checkboxes">Checkboxes — choose multiple</option>
                <option value="email">Email address</option><option value="tel">Phone number</option>
              </select></label>
            {/if}
            {#if field.type === 'dropdown' || field.type === 'checkboxes'}
              <span class="label">Answer options</span>
              {#each field.options ?? [] as option, optionIndex}
                <div class="form-option-row">
                  <input aria-label={'Option ' + (optionIndex + 1) + ' for ' + field.label} value={option} maxlength="120"
                    oninput={e => update(field.id, { options: field.options!.map((v, i) => i === optionIndex ? e.currentTarget.value : v) })} />
                  <button type="button" class="button small" aria-label={'Remove option ' + (optionIndex + 1)} disabled={field.options!.length <= 1}
                    onclick={() => update(field.id, { options: field.options!.filter((_, i) => i !== optionIndex) })}>Remove</button>
                </div>
              {/each}
              <button type="button" class="button secondary small" disabled={(field.options?.length ?? 0) >= 30}
                onclick={() => update(field.id, { options: [...field.options ?? [], 'Option ' + ((field.options?.length ?? 0) + 1)] })}>Add option</button>
            {/if}
            <label><input type="checkbox" checked={field.required} onchange={e => update(field.id, { required: e.currentTarget.checked })} /> Required field</label>
            <div class="link-actions">
              <button type="button" class="button small" disabled={index === 0} onclick={() => move(index, -1)}>Move up</button>
              <button type="button" class="button small" disabled={index === fields.length - 1} onclick={() => move(index, 1)}>Move down</button>
              {#if !contact}<button type="button" class="button small danger" onclick={() => { draft.inquiryFields = fields.filter(f => f.id !== field.id); changed(); }}>Remove field</button>{/if}
            </div>
          </div>
        {/if}
      </div>
    {/each}
  </div>
  <button type="button" class="button secondary" disabled={fields.length >= 30} onclick={add}>Add field</button>
{/if}
