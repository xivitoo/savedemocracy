import React, { useState } from 'react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-xl rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-2xl max-h-[90dvh] overflow-y-auto tactical-scroll">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-3">
          <h2 className="text-base font-semibold text-neutral-950 dark:text-neutral-100">
            Exportar, Importar JSON y Paquete Comunitario
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de guardado"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-950 dark:hover:text-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Community Real-Names Pack (No Logos) */}
        <section className="mt-4 rounded-xl border border-amber-300/80 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-neutral-950 dark:text-neutral-100 inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>Paquete de la Comunidad: Nombres y Partidos Reales (Sin Logos)</span>
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                Por defecto el juego utiliza nombres satíricos ficticios (como <em>Donald Trompeta</em>). Si lo deseas, puedes activar el paquete de nombres reales aportado por la comunidad (exclusivamente texto, sin logotipos oficiales).
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-white/80 dark:bg-neutral-900/70 p-2.5 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong>Aviso de exención:</strong> Este paquete ha sido creado por la comunidad.{' '}
              <strong>Esta web y Save Democracy by XivIoT no se hacen cargo</strong> ni avalan el uso, exactitud o interpretación de los nombres reales incluidos.
            </p>
          </div>

          {communityPack ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Activo: {communityPack.packName}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCommunityTemplate}
                  className="min-h-[44px] px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onDisableCommunityPack}
                  className="min-h-[44px] px-3.5 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar nombres ficticios</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2 text-[11px] text-neutral-800 dark:text-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedCommunityDisclaimer}
                  onChange={(e) => setAcceptedCommunityDisclaimer(e.target.checked)}
                  className="mt-0.5 rounded border-neutral-400"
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
                  className="min-h-[44px] px-4 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold disabled:opacity-40 hover:opacity-90"
                >
                  Activar nombres reales (Comunidad)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCommunityTemplate}
                  className="min-h-[44px] px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar plantilla JSON</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {gameState && (
          <section className="mt-5 space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-4">
            <h3 className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
              Exportar campaña actual (Día {gameState.day} · {gameState.countryName})
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="min-h-[44px] px-4 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
              >
                <Download className="w-4 h-4" />
                <span>Descargar .json</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[44px] px-4 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado' : 'Copiar JSON'}</span>
              </button>
            </div>
          </section>
        )}

        <section className="mt-5 space-y-3 border-t border-neutral-200 dark:border-neutral-800 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
              Importar partida guardada o paquete JSON comunitario
            </h3>
            <label className="min-h-[44px] px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-2 cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800">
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
            className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 p-3 font-mono text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
          />
          {errorMsg && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {successMsg}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleConfirmImport}
              className="min-h-[44px] px-5 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold disabled:opacity-40 hover:opacity-90"
            >
              Cargar JSON
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
