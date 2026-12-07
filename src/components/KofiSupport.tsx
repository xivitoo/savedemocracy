import React from 'react';
import { X } from 'lucide-react';

export const KOFI_URL = 'https://ko-fi.com/U1D02BMLEE';

export const KofiCupIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4 shrink-0',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.782 3.468-.963 1.904.82 1.832 3.011.723 4.311zm6.173.478c-.928.116-1.682.028-1.682.028V7.284h1.77s1.971.551 1.971 2.638c0 1.913-.985 2.667-2.059 3.015z" />
  </svg>
);

export const KofiFooterButton: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => (
  <a
    href={KOFI_URL}
    target="_blank"
    rel="noopener noreferrer"
    className={`inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 min-h-[44px] ${
      compact ? 'px-3 text-xs' : 'px-4 text-sm'
    }`}
    aria-label="Apoyar el proyecto con una Donación en Ko-fi"
  >
    <KofiCupIcon className="w-4 h-4 shrink-0" />
    <span>Donación</span>
  </a>
);

interface KofiFloatingToastProps {
  visible: boolean;
  onDismiss: () => void;
}

export const KofiFloatingToast: React.FC<KofiFloatingToastProps> = ({
  visible,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Apoya el desarrollo de Save Democracy by XivIoT"
      className="fixed bottom-4 right-4 z-50 w-[min(360px,calc(100vw-2rem))] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-neutral-950 dark:text-neutral-100">
            ¿Disfrutando de Save Democracy?
          </p>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Proyecto independiente y sin anuncios de XivIoT. Tu apoyo ayuda a mantener nuevos escenarios y eventos.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso de donación"
          className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
        >
          Ahora no
        </button>
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onDismiss}
          className="min-h-[44px] px-4 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <KofiCupIcon className="w-4 h-4" />
          <span>Donación</span>
        </a>
      </div>
    </aside>
  );
};
