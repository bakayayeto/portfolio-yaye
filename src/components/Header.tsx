import { useEffect, useState } from 'react';
import { soundEngine } from '../audio/spiralSoundEngine';

export type ViewMode = 'spiral' | 'list';
export type InfoModalTab = 'about' | 'contact' | null;

interface HeaderProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  activeModal: InfoModalTab;
  onOpenModal: (tab: InfoModalTab) => void;
  onResetWorks: () => void;
}

export function Header({
  viewMode,
  onChangeViewMode,
  activeModal,
  onOpenModal,
  onResetWorks,
}: HeaderProps) {
  const [isSoundOn, setIsSoundOn] = useState(soundEngine.getSoundEnabled());

  useEffect(() => {
    setIsSoundOn(soundEngine.getSoundEnabled());
    return soundEngine.subscribe(setIsSoundOn);
  }, []);

  const handleModeSwitch = (mode: ViewMode) => {
    void soundEngine.resume();
    if (mode !== viewMode) {
      soundEngine.playDetentTick(1.1);
      onChangeViewMode(mode);
    }
    if (activeModal) {
      onOpenModal(null);
    }
  };

  const handleWorksClick = () => {
    void soundEngine.resume();
    soundEngine.playHoverBlip();
    onResetWorks();
  };

  const handleNavModal = (tab: 'about' | 'contact') => {
    void soundEngine.resume();
    soundEngine.playHoverBlip();
    onOpenModal(activeModal === tab ? null : tab);
  };

  const handleToggleSound = () => {
    soundEngine.toggleSound();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-16 border-b border-[rgba(250,250,250,0.2)] bg-[#0a0a0a]/85 backdrop-blur-md">
      <div className="mx-auto flex h-full w-full items-center justify-between px-4 sm:px-6 md:px-8">
        {/* Left: Brand Mark */}
        <button
          type="button"
          onClick={handleWorksClick}
          onMouseEnter={() => soundEngine.playHoverBlip()}
          className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] lowercase text-[#fafafa] hover:text-[#21ffc0] transition-colors cursor-pointer"
        >
          <span className="h-2 w-2 rounded-full bg-[#21ffc0]" />
          <span>cs portfolio • 2026</span>
        </button>

        {/* Center: Pill View Toggle (spiral / list) */}
        <div
          className="flex items-center rounded-full border border-[rgba(250,250,250,0.2)] bg-[#171717] p-1"
          role="tablist"
          aria-label="Gallery view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'spiral'}
            onClick={() => handleModeSwitch('spiral')}
            onMouseEnter={() => soundEngine.playHoverBlip()}
            className={`rounded-full px-4 py-1 text-[13px] font-medium lowercase transition-all duration-200 cursor-pointer ${
              viewMode === 'spiral'
                ? 'bg-[#21ffc0] text-[#0a0a0a] shadow-[0_0_16px_rgba(33,255,192,0.28)]'
                : 'text-[#fafafa]/70 hover:text-[#fafafa]'
            }`}
          >
            spiral
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            onClick={() => handleModeSwitch('list')}
            onMouseEnter={() => soundEngine.playHoverBlip()}
            className={`rounded-full px-4 py-1 text-[13px] font-medium lowercase transition-all duration-200 cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#21ffc0] text-[#0a0a0a] shadow-[0_0_16px_rgba(33,255,192,0.28)]'
                : 'text-[#fafafa]/70 hover:text-[#fafafa]'
            }`}
          >
            list
          </button>
        </div>

        {/* Right: Navigation + Live Sound Equalizer Toggle */}
        <div className="flex items-center gap-4 md:gap-6">
          <nav className="hidden sm:flex items-center gap-5 text-[14px] lowercase">
            <button
              type="button"
              onClick={handleWorksClick}
              onMouseEnter={() => soundEngine.playHoverBlip()}
              className={`transition-colors cursor-pointer ${
                activeModal === null
                  ? 'text-[#21ffc0]'
                  : 'text-[#fafafa]/75 hover:text-[#fafafa]'
              }`}
            >
              works
            </button>
            <button
              type="button"
              onClick={() => handleNavModal('about')}
              onMouseEnter={() => soundEngine.playHoverBlip()}
              className={`transition-colors cursor-pointer ${
                activeModal === 'about'
                  ? 'text-[#21ffc0]'
                  : 'text-[#fafafa]/75 hover:text-[#fafafa]'
              }`}
            >
              about
            </button>
            <button
              type="button"
              onClick={() => handleNavModal('contact')}
              onMouseEnter={() => soundEngine.playHoverBlip()}
              className={`transition-colors cursor-pointer ${
                activeModal === 'contact'
                  ? 'text-[#21ffc0]'
                  : 'text-[#fafafa]/75 hover:text-[#fafafa]'
              }`}
            >
              contact
            </button>
          </nav>

          {/* Compact Mobile About/Contact triggers */}
          <div className="flex sm:hidden items-center gap-3 text-[13px] lowercase">
            <button
              type="button"
              onClick={() => handleNavModal('about')}
              className={activeModal === 'about' ? 'text-[#21ffc0]' : 'text-[#fafafa]/80'}
            >
              about
            </button>
            <button
              type="button"
              onClick={() => handleNavModal('contact')}
              className={activeModal === 'contact' ? 'text-[#21ffc0]' : 'text-[#fafafa]/80'}
            >
              contact
            </button>
          </div>

          {/* Live Equalizer Sound Button */}
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={isSoundOn ? 'Mute audio synthesis' : 'Enable audio synthesis'}
            title={isSoundOn ? 'Sound on — click to mute' : 'Sound muted — click to enable'}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium lowercase transition-colors cursor-pointer ${
              isSoundOn
                ? 'border-[#21ffc0]/50 bg-[#21ffc0]/10 text-[#21ffc0]'
                : 'border-[rgba(250,250,250,0.2)] bg-[#171717] text-[#fafafa]/60 hover:text-[#fafafa]'
            }`}
          >
            <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
              <span
                className={`w-[2px] rounded-full transition-all ${
                  isSoundOn ? 'h-3.5 bg-[#21ffc0] eq-bar-1' : 'h-1 bg-[#fafafa]/40'
                }`}
              />
              <span
                className={`w-[2px] rounded-full transition-all ${
                  isSoundOn ? 'h-3.5 bg-[#21ffc0] eq-bar-2' : 'h-1 bg-[#fafafa]/40'
                }`}
              />
              <span
                className={`w-[2px] rounded-full transition-all ${
                  isSoundOn ? 'h-3.5 bg-[#21ffc0] eq-bar-3' : 'h-1 bg-[#fafafa]/40'
                }`}
              />
            </span>
            <span className="hidden md:inline">{isSoundOn ? 'sound' : 'muted'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
