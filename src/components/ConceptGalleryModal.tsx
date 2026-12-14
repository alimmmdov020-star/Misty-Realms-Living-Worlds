import { useState } from 'react';
import { Download, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import {
  CONCEPT_CATEGORIES,
  ConceptCategory,
  ConceptImageItem,
  conceptImageVault,
  filterConceptImages,
  getConceptCategoryCounts,
} from '../data/conceptImageVault';
import { useLandingStore } from '../store/useLandingStore';

export function ConceptGalleryModal() {
  const language = useLandingStore((s) => s.language);
  const showConceptImages = useLandingStore((s) => s.showConceptImages);
  const setShowConceptImages = useLandingStore((s) => s.setShowConceptImages);

  const [activeCategory, setActiveCategory] = useState<ConceptCategory>('all');
  const [previewItem, setPreviewItem] = useState<ConceptImageItem | null>(null);

  if (!showConceptImages) return null;

  const isAz = language === 'az';
  const counts = getConceptCategoryCounts(conceptImageVault);
  const visibleItems = filterConceptImages(conceptImageVault, activeCategory);

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        setPreviewItem(null);
        setShowConceptImages(false);
      }}
    >
      <div
        className="asset-modal concept-gallery-modal"
        role="dialog"
        aria-modal="true"
        aria-label={isAz ? '3D Üçün Konsept Şəkillər' : '3D Concept Images Vault'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="asset-modal-header">
          <div>
            <div className="asset-modal-badge">
              <ImageIcon size={14} />
              <span>{isAz ? '3D Konsept Deposu · Image-to-3D' : '3D Concept Vault · Image-to-3D'}</span>
            </div>
            <h2>{isAz ? '3D-yə Çevriləcək Şəkillər' : '3D Reference Images'}</h2>
            <p>
              {isAz
                ? 'Hazırladığın bütün konsept şəkilləri burada toplanır — 3D-yə çevirəndə istədiyini böyüdüb baxa və ya bir kliklə yükləyib götürə bilərsən.'
                : 'All your prepared concept images live here—inspect them full-size or download one by one when converting to 3D .GLB.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={() => {
              setPreviewItem(null);
              setShowConceptImages(false);
            }}
            aria-label={isAz ? 'Şəkilləri Bağla' : 'Close 3D Images'}
          >
            <X size={18} />
          </button>
        </div>

        <div className="concept-filter-bar" role="tablist" aria-label={isAz ? 'Şəkil Kateqoriyaları' : 'Image Categories'}>
          {CONCEPT_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`concept-filter-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                <span>{cat.label[language]}</span>
                <span className="concept-filter-count">{counts[cat.id]}</span>
              </button>
            );
          })}
        </div>

        {visibleItems.length === 0 ? (
          <div className="concept-empty-state">
            <ImageIcon size={28} />
            <strong>
              {isAz
                ? 'Bu bölmədə hələ şəkil yoxdur'
                : 'No concept images in this category yet'}
            </strong>
            <p>
              {isAz
                ? 'Hazırladığın yeni şəkilləri söhbətə at — dərhal bu bölməyə əlavə edim.'
                : 'Send your next prepared images in chat and they will be added right here.'}
            </p>
          </div>
        ) : (
          <div className="concept-grid">
            {visibleItems.map((item) => (
              <article key={item.id} className="concept-card">
                <button
                  type="button"
                  className="concept-thumb-stage"
                  onClick={() => setPreviewItem(item)}
                  aria-label={
                    isAz
                      ? `${item.title.az} şəklini böyüt`
                      : `Inspect ${item.title.en}`
                  }
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title[language]}
                    className="concept-thumb-img"
                    referrerPolicy="no-referrer"
                  />
                  <span className="concept-zoom-badge">
                    <Maximize2 size={13} />
                  </span>
                </button>

                <div className="concept-card-body">
                  <div className="asset-card-top">
                    <span className="zone-pill">
                      {CONCEPT_CATEGORIES.find((c) => c.id === item.category)?.label[language]}
                    </span>
                    <span className="concept-status-pill">
                      {item.status === 'glb-ready'
                        ? isAz
                          ? '.GLB Hazır'
                          : '.GLB Ready'
                        : isAz
                        ? '3D Gözləyir'
                        : 'Ready for 3D'}
                    </span>
                  </div>

                  <h3>{item.title[language]}</h3>
                  <p className="asset-note">{item.note[language]}</p>

                  <div className="concept-card-footer">
                    <code className="asset-filename" title={item.targetGlb}>
                      {item.targetGlb}
                    </code>
                    <a
                      href={item.imageUrl}
                      download={item.fileName}
                      className="concept-download-btn"
                    >
                      <Download size={13} />
                      <span>{isAz ? 'Yüklə' : 'Download'}</span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {previewItem && (
        <div
          className="concept-lightbox-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewItem(null);
          }}
        >
          <div className="concept-lightbox-panel" onClick={(e) => e.stopPropagation()}>
            <div className="concept-lightbox-topbar">
              <div>
                <strong>{previewItem.title[language]}</strong>
                <code>public/concept-3d/{previewItem.category}/{previewItem.fileName}</code>
              </div>
              <div className="concept-lightbox-actions">
                <a
                  href={previewItem.imageUrl}
                  download={previewItem.fileName}
                  className="concept-download-btn"
                >
                  <Download size={14} />
                  <span>{isAz ? 'Şəkli Yüklə' : 'Download JPG'}</span>
                </a>
                <button
                  type="button"
                  className="icon-close-btn"
                  onClick={() => setPreviewItem(null)}
                  aria-label={isAz ? 'Önizləməni Bağla' : 'Close Preview'}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="concept-lightbox-stage">
              <img
                src={previewItem.imageUrl}
                alt={previewItem.title[language]}
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
