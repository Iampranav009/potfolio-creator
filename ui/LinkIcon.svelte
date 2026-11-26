<script lang="ts">
  import { linkIcon } from '../lib/link-icons';
  import type { Draft } from '../lib/profile';
  type Link = Draft['links'][number];
  let { id, color }: { id: NonNullable<Link['icon']>; color?: Link['iconColor'] } = $props();
  let icon = $derived(linkIcon(id, color));
</script>

<svg class="profile-link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill={icon.fill} /></svg>
