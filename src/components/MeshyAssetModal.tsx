import { useState } from 'react';
import { Check, Copy, Layers, Sparkles, X } from 'lucide-react';
import { meshyAssetCatalog } from '../data/meshyAssetCatalog';
import { translations } from '../i18n/translations';
import { useLandingStore } from '../store/useLandingStore';

export function MeshyAssetModal() {
  const language = useLandingStore((s) => s.language);
  const showAssetGuide = useLandingStore((s) => s.showAssetGuide);
  const setShowAssetGuide = useLandingStore((s) => s.setShowAssetGuide);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!showAssetGuide) return null;

  const t = translations[language].assetModal;

  const handleCopy = (id: string, prompt: string) => {
    navigator.clipboard?.writeText(prompt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={() => setShowAssetGuide(false)}>
      <div className="asset-modal" onClick={(e) => e.stopPropagation()}>
        <div className="asset-modal-header">
          <div>
            <div className="asset-modal-badge">
              <Sparkles size={14} />
              <span>Meshy Pro · .GLB Pipeline</span>
            </div>
            <h2>{t.title}</h2>
            <p>{t.subtitle}</p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={() => setShowAssetGuide(false)}
            aria-label={t.close}
          >
            <X size={18} />
          </button>
        </div>

        <div className="asset-style-tip">{t.tip}</div>

        <div className="asset-grid">
          {meshyAssetCatalog.map((item) => (
            <div key={item.id} className="asset-card">
              <div className="asset-card-top">
                <span className={`zone-pill zone-${item.zone.toLowerCase().replace(' ', '-')}`}>
                  {item.zone}
                </span>
                <span className="poly-pill">
                  <Layers size={12} />
                  {item.polyBudget}
                  {item.rigged ? ' · Rigged' : ''}
                </span>
              </div>
              <h3>{item.name[language]}</h3>
              <code className="asset-filename">public/models/{item.fileName}</code>
              <p className="asset-note">{item.visualNote[language]}</p>
              <div className="prompt-box">
                <span>{item.meshyPrompt}</span>
                <button
                  type="button"
                  className="copy-prompt-btn"
                  onClick={() => handleCopy(item.id, item.meshyPrompt)}
                  title="Copy Meshy prompt"
                >
                  {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
