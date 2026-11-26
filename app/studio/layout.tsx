import { StudioNavigation } from './StudioNavigation';

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className="studio-layout"><StudioNavigation /><main className="studio-main">{children}</main></div>;
}
