import React, { useEffect, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';

export const PwaInstallButton: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePwaInstall();
  const [showIosModal, setShowIosModal] = useState(false);

  useEffect(() => {
    if (!showIosModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIosModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIosModal]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold hover:opacity-90 md-transition whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
          compact ? 'px-4 text-xs' : 'px-5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIosModal(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold hover:opacity-90 md-transition whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
            compact ? 'px-4 text-xs' : 'px-5 text-sm'
          }`}
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>Instalar iOS</span>
        </button>

        {showIosModal && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setShowIosModal(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] p-0 sm:p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-t-[28px] sm:rounded-[28px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-6 pb-8 sm:pb-6 shadow-2xl"
            >
              <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--md-outline-variant)] mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[var(--md-on-surface)]">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIosModal(false)}
                  aria-label="Cerrar instrucciones de instalación"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[var(--md-on-surface-variant)] list-decimal pl-5 leading-relaxed">
                <li>Pulsa el botón Compartir en la barra de Safari.</li>
                <li>Desplázate y selecciona «Añadir a pantalla de inicio».</li>
                <li>Juega offline en pantalla completa en cualquier momento.</li>
              </ol>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePwaInstall();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-24 lg:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full border border-[var(--md-warning)]/40 bg-[var(--md-warning-container)] px-4 py-2 text-xs font-semibold text-[var(--md-on-warning-container)] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Modo Offline activo · Guardado local</span>
    </div>
  );
};
