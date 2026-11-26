import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RegisterPromptModalProps {
  onClose: () => void;
}

export function RegisterPromptModal({ onClose }: RegisterPromptModalProps) {
  const navigate = useNavigate();

  // Close on Escape
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-modal="true"
      role="dialog"
      aria-labelledby="register-prompt-title"
    >
      {/* Panel */}
      <div className="relative w-full max-w-sm bg-[#111113] border border-border rounded-2xl p-7 shadow-2xl">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-violet-600/15 border border-violet-600/30 mb-5 mx-auto">
          <Bookmark className="w-6 h-6 text-violet-400" />
        </div>

        {/* Copy */}
        <h2
          id="register-prompt-title"
          className="font-display font-bold text-xl text-foreground text-center mb-2"
        >
          Save to your watchlist
        </h2>
        <p className="text-sm text-muted-foreground text-center leading-relaxed mb-7">
          Create a free account to track stocks, get corporate announcements
          and build your own portfolio feed.
        </p>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              onClose();
              navigate('/signup');
            }}
          >
            Register — it's free
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-full"
            onClick={() => {
              onClose();
              navigate('/login');
            }}
          >
            Log in
          </Button>
        </div>
      </div>
    </div>
  );
}

