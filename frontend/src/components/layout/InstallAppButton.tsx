import * as React from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isWebkit = /WebKit/.test(ua);
  const isCriOsOrFxIos = /CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isWebkit && !isCriOsOrFxIos;
}

export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = React.useState(false);
  const [installed, setInstalled] = React.useState(() => isStandaloneMode());

  const iosDevice = React.useMemo(() => isIosSafari(), []);

  React.useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowInstructions(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (installed) {
    return null;
  }

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    setShowInstructions((prev) => !prev);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {showInstructions && (
        <div className="absolute bottom-full mb-3 right-0 w-64 rounded-xl bg-[#111113] border border-border shadow-2xl p-3.5 text-xs text-foreground-secondary">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="font-semibold text-foreground">Install StockLens</span>
            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Close install instructions"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {iosDevice ? (
            <p className="leading-relaxed">
              Tap <Share className="inline w-3.5 h-3.5 text-violet-400 mx-0.5" aria-hidden="true" />{' '}
              <span className="text-foreground font-medium">Share</span> and choose{' '}
              <span className="text-foreground font-medium">Add to Home Screen</span>.
            </p>
          ) : (
            <p className="leading-relaxed">
              Open your browser&apos;s address bar install icon or menu (<span className="text-foreground font-medium">⋮</span>) and choose{' '}
              <span className="text-foreground font-medium">Install StockLens</span>.
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface hover:bg-surface/80 border border-violet-500/40 hover:border-violet-400 text-foreground text-sm font-semibold shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Download className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
        Install App
      </button>
    </div>
  );
}
