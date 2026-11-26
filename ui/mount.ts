import { mount, unmount } from 'svelte';
import Editor from './Editor.svelte';
import Ops from './Ops.svelte';

export function mountScreen(node: HTMLElement, screen: 'editor' | 'ops', props: Record<string, unknown>) {
  const component = screen === 'editor' ? mount(Editor, { target: node, props: props as never })
    : mount(Ops, { target: node, props: props as never });
  return () => { void unmount(component); };
}
