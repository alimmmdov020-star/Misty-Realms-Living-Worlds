import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Image as ImageIcon,
  Maximize2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CONCEPT_CATEGORIES,
  ConceptCategory,
  ConceptImageItem,
  filterConceptImages,
  getConceptCategoryCounts,
  UPLOADABLE_CONCEPT_CATEGORIES,
  UploadableConceptCategory,
} from '../data/conceptImageVault';
import { useConceptVaultStore } from '../store/useConceptVaultStore';
import { useLandingStore } from '../store/useLandingStore';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function ConceptGalleryModal() {
  const language = useLandingStore((s) => s.language);
  const showConceptImages = useLandingStore((s) => s.showConceptImages);
  const setShowConceptImages = useLandingStore((s) => s.setShowConceptImages);

  const items = useConceptVaultStore((s) => s.items);
  const busyIds = useConceptVaultStore((s) => s.busyIds);
  const isUploading = useConceptVaultStore((s) => s.isUploading);
  const toggleQueueFor3d = useConceptVaultStore((s) => s.toggleQueueFor3d);
  const uploadImage = useConceptVaultStore((s) => s.uploadImage);
  const deleteImage = useConceptVaultStore((s) => s.deleteImage);

  const [activeCategory, setActiveCategory] = useState<ConceptCategory>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('images');
      if (param === 'meshy-queue' || param === 'queue') return 'meshy-queue';
    }
    return 'meshy-queue';
  });
  const [uploadCategory, setUploadCategory] = useState<UploadableConceptCategory>('modular');
  const [customTitle, setCustomTitle] = useState('');
  const [previewItem, setPreviewItem] = useState<ConceptImageItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAz = language === 'az';

  const showNotice = useCallback((kind: 'ok' | 'err', text: string) => {
    setFeedback({ kind, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const t = window.setTimeout(() => setConfirmDeleteId(null), 4500);
    return () => window.clearTimeout(t);
  }, [confirmDeleteId]);

  // Auto-align upload category when user clicks a specific category tab
  const handleSelectCategoryTab = (cat: ConceptCategory) => {
    setActiveCategory(cat);
    if (cat !== 'all' && cat !== 'meshy-queue') {
      setUploadCategory(cat);
    }
  };

  const handleFilesUpload = useCallback(
    async (files: FileList | File[]) => {
      const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) {
        showNotice(
          'err',
          isAz ? 'Yalnız JPG, PNG və ya WebP şəkil seçin.' : 'Please select JPG, PNG, or WebP images.'
        );
        return;
      }

      let addedCount = 0;
      let savedToDisk = false;
      const singleCustom = imageFiles.length === 1 ? customTitle.trim() : '';

      for (const file of imageFiles) {
        try {
          const dataUrl = await fileToDataUrl(file);
          const result = await uploadImage({
            category: uploadCategory,
            fileName: file.name || `concept_${Date.now()}.png`,
            dataUrl,
            customTitle: singleCustom || undefined,
          });
          if (result.ok) {
            addedCount += 1;
            savedToDisk = savedToDisk || result.persistedToDisk;
          }
        } catch {
          // continue remaining files
        }
      }

      if (addedCount > 0) {
        setCustomTitle('');
        showNotice(
          'ok',
          isAz
            ? `${addedCount} şəkil ${savedToDisk ? 'diskə və qalereyaya' : 'qalereyaya'} əlavə edildi!`
            : `Added ${addedCount} image${addedCount > 1 ? 's' : ''}${savedToDisk ? ' (saved to disk)' : ''}!`
        );
      } else {
        showNotice(
          'err',
          isAz ? 'Şəkil əlavə edilərkən xəta baş verdi.' : 'Could not upload image.'
        );
      }
    },
    [customTitle, isAz, showNotice, uploadCategory, uploadImage]
  );

  // Support Ctrl+V clipboard image paste while modal is open
  useEffect(() => {
    if (!showConceptImages) return;
    const onPaste = (e: ClipboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      const pastedFiles: File[] = [];
      for (const item of Array.from(clipItems)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault();
        void handleFilesUpload(pastedFiles);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [showConceptImages, handleFilesUpload]);

  if (!showConceptImages) return null;

  const counts = getConceptCategoryCounts(items);
  const visibleItems = filterConceptImages(items, activeCategory);
  const queuedItems = filterConceptImages(items, 'meshy-queue');
  const totalQueuedCredits = queuedItems.reduce((sum, item) => sum + (item.meshyCredits ?? 20), 0);

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void handleFilesUpload(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFilesUpload(e.dataTransfer.files);
    }
  };

  const handleDeleteClick = async (item: ConceptImageItem) => {
    if (confirmDeleteId !== item.id) {
      setConfirmDeleteId(item.id);
      return;
    }
    setConfirmDeleteId(null);
    const res = await deleteImage(item.id);
    if (res.ok) {
      if (previewItem?.id === item.id) {
        setPreviewItem(null);
      }
      showNotice(
        'ok',
        isAz
          ? `Silindi: ${item.title.az}${res.persistedToDisk ? ' (diskdən də silindi)' : ''}`
          : `Deleted: ${item.title.en}${res.persistedToDisk ? ' (removed from disk)' : ''}`
      );
    } else {
      showNotice('err', isAz ? 'Silinmə zamanı xəta baş verdi.' : 'Delete failed.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        setPreviewItem(null);
        setConfirmDeleteId(null);
        setShowConceptImages(false);
      }}
    >
      <div
        className={`asset-modal concept-gallery-modal ${isDragging ? 'is-drag-over' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={isAz ? '3D Üçün Konsept Şəkillər' : '3D Concept Images Vault'}
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setIsDragging(false);
        }}
        onDrop={handleDrop}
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
                ? 'Yeni şəkil əlavə et (seç, sürüyüb at və ya Ctrl+V yapışdır) və bəyənmədiklərini birbaşa buradan sil — dəyişikliklər avtomatik qovluğa yazılır.'
                : 'Add new images (browse, drag & drop, or Ctrl+V paste) and delete ones you dislike directly here — changes sync automatically to disk.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={() => {
              setPreviewItem(null);
              setConfirmDeleteId(null);
              setShowConceptImages(false);
            }}
            aria-label={isAz ? 'Şəkilləri Bağla' : 'Close 3D Images'}
          >
            <X size={18} />
          </button>
        </div>

        {/* Live Auto-Sync Upload Toolbar */}
        <div className="concept-upload-bar">
          <div className="concept-upload-controls">
            <select
              className="concept-upload-select"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as UploadableConceptCategory)}
              aria-label={isAz ? 'Yükləmə Kateqoriyası' : 'Upload Category'}
            >
              {UPLOADABLE_CONCEPT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label[language]}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="concept-upload-input"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={
                isAz
                  ? 'Ad (istəyə bağlı, məs: wall_door_arched)'
                  : 'Name (optional, e.g. wall_door_arched)'
              }
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={handleFileInputChange}
            />

            <button
              type="button"
              className="concept-upload-btn"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? <Upload size={14} /> : <Plus size={14} />}
              <span>
                {isUploading
                  ? isAz
                    ? 'Yüklənir...'
                    : 'Uploading...'
                  : isAz
                  ? 'Şəkil Əlavə Et'
                  : 'Add Images'}
              </span>
            </button>
          </div>

          <div className="concept-upload-hint">
            <Upload size={13} />
            <span>
              {isAz
                ? 'Sürüyüb burax (Drag & Drop) və ya Gemini-dən kopyalayıb Ctrl+V bas'
                : 'Drag & drop image files anywhere here, or copy an image and press Ctrl+V'}
            </span>
          </div>
        </div>

        {feedback && (
          <div className={`concept-feedback-banner is-${feedback.kind}`} role="status">
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="concept-filter-bar" role="tablist" aria-label={isAz ? 'Şəkil Kateqoriyaları' : 'Image Categories'}>
          {CONCEPT_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            const isQueueTab = cat.id === 'meshy-queue';
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`concept-filter-tab ${isActive ? 'is-active' : ''}`}
                style={
                  isQueueTab
                    ? {
                        borderColor: isActive ? '#f59e0b' : 'rgba(245,158,11,0.45)',
                        color: isActive ? '#fef3c7' : '#fbbf24',
                      }
                    : undefined
                }
                onClick={() => handleSelectCategoryTab(cat.id)}
              >
                {isQueueTab && <Sparkles size={13} />}
                <span>{cat.label[language]}</span>
                <span className="concept-filter-count">{counts[cat.id]}</span>
              </button>
            );
          })}
        </div>

        {activeCategory === 'meshy-queue' && (
          <div
            className="concept-feedback-banner is-ok"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 14,
              borderColor: 'rgba(245, 158, 11, 0.55)',
              background: 'rgba(245, 158, 11, 0.12)',
              color: '#fef3c7',
            }}
          >
            <div>
              <strong>
                {isAz
                  ? `Meshy AI 3D Növbəsi: ${queuedItems.length} parça · Təxmini xərc: ${totalQueuedCredits} kredit (1400 coin büdcədən)`
                  : `Meshy AI 3D Queue: ${queuedItems.length} parts · Est. cost: ${totalQueuedCredits} credits (of 1400 coins)`}
              </strong>
              <div style={{ fontSize: 12, opacity: 0.88, marginTop: 2 }}>
                {isAz
                  ? 'Ayar: Model → Görüntüyü 3D-yə çevir · Akıllı Topoloji (20 kr) · Meshy T3 Preview · Üçgen · Doku ON · Poz OFF · Lisans Özel'
                  : 'Preset: Model → Image-to-3D · Smart Topology (20 cr) · Meshy T3 Preview · Triangle · Texture ON · Pose OFF · Private'}
              </div>
            </div>
            <div style={{ fontSize: 11, opacity: 0.85 }}>
              {isAz
                ? 'Hər kartdan "3D Növbəsində" düyməsi ilə əlavə edib-çıxara bilərsən'
                : 'Toggle any card in/out of the queue before running Meshy AI'}
            </div>
          </div>
        )}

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
                ? 'Yuxarıdakı "Şəkil Əlavə Et" düyməsi ilə seç, sürüyüb burax və ya Ctrl+V yapışdır.'
                : 'Click "Add Images" above, drag & drop files here, or paste an image with Ctrl+V.'}
            </p>
          </div>
        ) : (
          <div className="concept-grid">
            {visibleItems.map((item) => {
              const isConfirming = confirmDeleteId === item.id;
              const isDeleting = Boolean(busyIds[item.id]);
              return (
                <article key={item.id} className="concept-card">
                  <div className="concept-thumb-wrap">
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

                    <button
                      type="button"
                      className={`concept-card-delete-fab ${isConfirming ? 'is-confirming' : ''}`}
                      disabled={isDeleting}
                      onClick={() => void handleDeleteClick(item)}
                      title={
                        isConfirming
                          ? isAz
                            ? 'Silməyi təsdiqlə'
                            : 'Click again to confirm delete'
                          : isAz
                          ? 'Şəkli sil'
                          : 'Delete image'
                      }
                      aria-label={isAz ? `${item.title.az} sil` : `Delete ${item.title.en}`}
                    >
                      {isConfirming ? (
                        <>
                          <Check size={13} />
                          <span>{isAz ? 'Sil?' : 'Sure?'}</span>
                        </>
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>

                  <div className="concept-card-body">
                    <div className="asset-card-top">
                      <span className="zone-pill">
                        {CONCEPT_CATEGORIES.find((c) => c.id === item.category)?.label[language]}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {item.status !== 'glb-ready' && (
                          <button
                            type="button"
                            onClick={() => toggleQueueFor3d(item.id)}
                            style={{
                              fontSize: 10,
                              padding: '2px 7px',
                              borderRadius: 999,
                              border: item.queuedFor3d
                                ? '1px solid #f59e0b'
                                : '1px solid rgba(255,255,255,0.2)',
                              background: item.queuedFor3d
                                ? 'rgba(245, 158, 11, 0.22)'
                                : 'rgba(255,255,255,0.06)',
                              color: item.queuedFor3d ? '#fde68a' : '#d6d3d1',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            {item.queuedFor3d
                              ? isAz
                                ? `✓ 3D Növbəsində (${item.meshyCredits ?? 20} kr)`
                                : `✓ In 3D Queue (${item.meshyCredits ?? 20} cr)`
                              : isAz
                              ? '+ 3D Hazırlanacaqlara At'
                              : '+ Add to 3D Queue'}
                          </button>
                        )}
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
              );
            })}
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
                <button
                  type="button"
                  className={`concept-delete-btn ${confirmDeleteId === previewItem.id ? 'is-confirming' : ''}`}
                  disabled={Boolean(busyIds[previewItem.id])}
                  onClick={() => void handleDeleteClick(previewItem)}
                >
                  <Trash2 size={14} />
                  <span>
                    {confirmDeleteId === previewItem.id
                      ? isAz
                        ? 'Təsdiqlə: Sil'
                        : 'Confirm Delete'
                      : isAz
                      ? 'Sil'
                      : 'Delete'}
                  </span>
                </button>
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
