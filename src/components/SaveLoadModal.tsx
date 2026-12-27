import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RotateCcw,
  ShieldAlert,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { OFFICIAL_COMMUNITY_REAL_NAMES_PACK } from '../data/communityRealNames';
import { exportGameStateJson } from '../engine/storage';
import { CommunityNamePack, GameState } from '../types/game';

interface SaveLoadModalProps {
  isOpen: boolean;
  gameState: GameState | null;
  communityPack: CommunityNamePack | null;
  onClose: () => void;
  onImport: (rawJson: string) => {
    ok: boolean;
    kind?: 'save' | 'community';
    error?: string;
  };
  onActivateCommunityPack: () => void;
  onDisableCommunityPack: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  isOpen,
  gameState,
  communityPack,
  onClose,
  onImport,
  onActivateCommunityPack,
  onDisableCommunityPack,
}) => {
  const [importText, setImportText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [acceptedCommunityDisclaimer, setAcceptedCommunityDisclaimer] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const jsonPayload = gameState ? exportGameStateJson(gameState) : '';

  const handleDownload = () => {
    if (!jsonPayload || !gameState) return;
    const blob = new Blob([jsonPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `save-democracy-${gameState.countryId}-dia-${gameState.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCommunityTemplate = () => {
    const payload = JSON.stringify(OFFICIAL_COMMUNITY_REAL_NAMES_PACK, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'save-democracy-community-real-names.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    if (!jsonPayload) return;
    try {
      await navigator.clipboard.writeText(jsonPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg('No se pudo copiar al portapapeles en este navegador.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setImportText(content);
      setErrorMsg(null);
      setSuccessMsg(null);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const result = onImport(importText.trim());
    if (!result.ok) {
      setErrorMsg(result.error ?? 'Error al importar JSON.');
      return;
    }
    setImportText('');
    if (result.kind === 'community') {
      setSuccessMsg(
        'Paquete comunitario cargado correctamente (sin logotipos). Puedes seguir editando o cerrar.'
      );
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] p-0 sm:p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-t-[28px] sm:rounded-[28px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-6 pb-8 sm:pb-6 shadow-2xl max-h-[90dvh] overflow-y-auto native-scroll"
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--md-outline-variant)] mx-auto mb-3" />

        <div className="flex items-center justify-between gap-3 border-b border-[var(--md-outline-variant)]/60 pb-3">
          <h2 id="save-modal-title" className="text-base font-bold text-[var(--md-on-surface)]">
            JSON y Paquete Comunitario
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de guardado"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Community Real-Names Pack (No Logos) */}
        <section className="mt-4 rounded-[24px] border border-[var(--md-warning)]/35 bg-[var(--md-warning-container)]/60 p-4 space-y-3">
          <div>
            <h3 className="text-xs font-bold text-[var(--md-on-warning-container)] inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 shrink-0" />
              <span>Paquete de la Comunidad: Nombres Reales (Sin Logos)</span>
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--md-on-warning-container)]/90">
              Por defecto el juego utiliza nombres satíricos ficticios (como <em>Donald Trompeta</em>). Si lo deseas, puedes activar el paquete aportado por la comunidad (exclusivamente texto, sin logotipos oficiales).
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--md-surface-container-lowest)]/85 p-3 text-[11px] leading-relaxed text-[var(--md-on-surface-variant)] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--md-warning)] shrink-0 mt-0.5" />
            <p>
              <strong className="text-[var(--md-on-surface)]">Aviso de exención:</strong> Este paquete ha sido creado por la comunidad.{' '}
              <strong className="text-[var(--md-on-surface)]">Esta web y Save Democracy by XivIoT no se hacen cargo</strong> ni avalan el uso, exactitud o interpretación de los nombres reales incluidos.
            </p>
          </div>

          {communityPack ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs font-bold text-[var(--md-success)]">
                Activo: {communityPack.packName}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCommunityTemplate}
                  className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] bg-[var(--md-surface-container-lowest)] text-xs font-medium text-[var(--md-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--md-surface-container-high)] md-transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onDisableCommunityPack}
                  className="min-h-[44px] px-4 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 md-transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar ficticios</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2 text-[11px] text-[var(--md-on-warning-container)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedCommunityDisclaimer}
                  onChange={(e) => setAcceptedCommunityDisclaimer(e.target.checked)}
                  className="mt-0.5 accent-[var(--md-tertiary)]"
                />
                <span>
                  Entiendo que es un paquete creado por la comunidad sin logotipos y que la web no se hace responsable de su contenido.
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!acceptedCommunityDisclaimer}
                  onClick={() => {
                    onActivateCommunityPack();
                    setSuccessMsg('Nombres reales de la comunidad activados (sin logotipos).');
                  }}
                  className="min-h-[44px] px-4 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-semibold disabled:opacity-40 hover:opacity-90 md-transition"
                >
                  Activar nombres reales
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCommunityTemplate}
                  className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] bg-[var(--md-surface-container-lowest)] text-xs font-medium text-[var(--md-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--md-surface-container-high)] md-transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Plantilla JSON</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {gameState && (
          <section className="mt-5 space-y-2.5 border-t border-[var(--md-outline-variant)]/60 pt-4">
            <h3 className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
              Exportar campaña actual (Día {gameState.day} · {gameState.countryName})
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="min-h-[44px] px-4 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 md-transition"
              >
                <Download className="w-4 h-4" />
                <span>Descargar .json</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] text-xs font-medium text-[var(--md-on-surface)] inline-flex items-center gap-2 hover:bg-[var(--md-surface-container-high)] md-transition"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado' : 'Copiar JSON'}</span>
              </button>
            </div>
          </section>
        )}

        <section className="mt-5 space-y-3 border-t border-[var(--md-outline-variant)]/60 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
              Importar partida o paquete comunitario
            </h3>
            <label className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] text-xs font-medium text-[var(--md-on-surface)] inline-flex items-center gap-2 cursor-pointer hover:bg-[var(--md-surface-container-high)] md-transition">
              <Upload className="w-3.5 h-3.5" />
              <span>Subir archivo</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={5}
            placeholder="Pega aquí el JSON de una partida exportada o un paquete sd_community_pack..."
            className="w-full rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-lowest)] p-3.5 font-mono text-xs text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
          />
          {errorMsg && (
            <p className="text-xs font-medium text-[var(--md-error)]">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p className="text-xs font-medium text-[var(--md-success)]">
              {successMsg}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleConfirmImport}
              className="min-h-[44px] px-6 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-bold disabled:opacity-40 hover:opacity-90 md-transition"
            >
              Cargar JSON
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
