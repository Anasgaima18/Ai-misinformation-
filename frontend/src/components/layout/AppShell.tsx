import { ReactNode } from 'react';
import Aurora from '../reactbits/Aurora';
import { Scene3D, ParticleField } from '../Three';

type AppShellProps = {
  children: ReactNode;
};

export default function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-canvas relative min-h-screen overflow-hidden bg-white text-foreground">
      <div className="pointer-events-none absolute inset-0 z-0 opacity-[0.25]">
        <Aurora
          colorStops={['#3B82F6', '#60A5FA', '#F97316']}
          amplitude={1.0}
          blend={0.5}
          speed={0.8}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 z-0 opacity-[0.12]">
        <Scene3D camera={{ position: [0, 0, 8], fov: 75 }}>
          <ParticleField count={1200} size={0.03} color="#3B82F6" speed={0.15} />
        </Scene3D>
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

