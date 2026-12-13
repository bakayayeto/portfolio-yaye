import { useCallback, useState } from 'react';
import { EntryGate } from './components/EntryGate';
import { Header, type InfoModalTab, type ViewMode } from './components/Header';
import { Marquee } from './components/Marquee';
import { PerspectiveDotField } from './components/PerspectiveDotField';
import { SpiralGallery } from './components/SpiralGallery';
import { ListView } from './components/ListView';
import { ProjectDetailDrawer } from './components/ProjectDetailDrawer';
import { AboutContactModal } from './components/AboutContactModal';
import { soundEngine } from './audio/spiralSoundEngine';
import type { ProjectItem } from './data/projects';

export default function App() {
  const [hasEntered, setHasEntered] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('spiral');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [activeModal, setActiveModal] = useState<InfoModalTab>(null);

  const handleSelectProject = useCallback((project: ProjectItem) => {
    void soundEngine.resume();
    soundEngine.playSelectSwell();
    setActiveModal(null);
    setSelectedProject(project);
  }, []);

  const handleResetWorks = useCallback(() => {
    setSelectedProject(null);
    setActiveModal(null);
  }, []);

  const isAnyOverlayOpen = Boolean(selectedProject || activeModal);

  return (
    <div className="relative min-h-screen w-full bg-[#0a0a0a] text-[#fafafa] font-sans">
      {/* Inverted Light Curtain Entry Gate */}
      {!hasEntered && <EntryGate onEntered={() => setHasEntered(true)} />}

      {/* Fixed Editorial Header & Continuous GSAP Marquee */}
      <Header
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        activeModal={activeModal}
        onOpenModal={(tab) => {
          if (tab) setSelectedProject(null);
          setActiveModal(tab);
        }}
        onResetWorks={handleResetWorks}
      />
      <Marquee />

      {/* Deep 3D Perspective Dot Tunnel Background (shared behind Spiral & List views) */}
      <PerspectiveDotField />

      {/* Main Stage: 3D Audio-Reactive Spiral vs Editorial List */}
      <main className="relative z-10 w-full">
        {viewMode === 'spiral' ? (
          <SpiralGallery
            onSelectProject={handleSelectProject}
            isModalOpen={isAnyOverlayOpen}
          />
        ) : (
          <ListView onSelectProject={handleSelectProject} />
        )}
      </main>

      {/* Case Study Slide-Over Drawer */}
      <ProjectDetailDrawer
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onSelectProject={handleSelectProject}
      />

      {/* About / Contact Editorial Overlay */}
      <AboutContactModal
        activeTab={activeModal}
        onChangeTab={setActiveModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
