import Link from 'next/link';
import { Screen } from '@/ui/Screen';
import { starter, type EditorState } from '@/lib/profile';

const draft = starter('Sam Rivera');
draft.bio = 'Designer & visual storyteller';
draft.nameFont = 'editorial';
draft.design.gradient = 'apricot';
draft.links = [
  { id: '00000000-0000-4000-8000-000000000001', title: 'Selected work', url: 'https://example.com/work', visible: true, icon: 'portfolio' },
  { id: '00000000-0000-4000-8000-000000000002', title: 'Studio notes', url: 'https://www.instagram.com/', visible: true, icon: 'instagram', iconColor: 'brand' },
];
draft.featured = draft.links[0].id;
const initial: EditorState = { handle: 'sam-rivera', draft, revision: 0, published_revision: null, plan: 'free', suspended: false };

export default function Demo() {
  return <main><nav className="app-nav"><Link className="brand" href="/">Portfolio Link</Link><Link className="button primary" href="/auth?mode=signup">Create your page</Link></nav>
    <Screen screen="editor" data={{ initial, site: '', demo: true }} /></main>;
}
