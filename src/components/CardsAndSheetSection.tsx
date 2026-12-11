import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Dices,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Lock,
  Plus,
  ShieldAlert,
  Sparkles,
  Sliders,
  Unlock,
  Wand2,
} from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';

interface CardPreset {
  id: string;
  artUrl: string;
  category: { en: string; az: string };
  rarity: string;
  levelBadge: { en: string; az: string };
  title: { en: string; az: string };
  usageMode: 'bind-or-sell' | 'sealed-artifact' | 'lore-scroll';
  price: number;
  traits: { en: string[]; az: string[] };
  longLore: { en: string[]; az: string[] };
  secretDmNote: { en: string; az: string };
}

const INITIAL_CARDS: CardPreset[] = [
  {
    id: 'astral-pact',
    artUrl: './art/tome_astral_pact.jpg',
    category: { en: 'Active Skill · Grimoire Card', az: 'Aktiv Bacarıq · Qrimuar Kartı' },
    rarity: 'MYTHIC',
    levelBadge: { en: 'Lv. 4 · Bond Tier II', az: 'Səv. 4 · Bağ Mərhələ II' },
    title: { en: 'Tome of the Astral Pact', az: 'Astral Əhd Qrimuarı' },
    usageMode: 'bind-or-sell',
    price: 85,
    traits: {
      en: [
        '✦ Summon Twin Spectral Blades (+14 Resonance Power)',
        '✦ Reaction: Redirect 1 ranged projectile on Luck ≥ 16',
        '✦ Usage: Rest-Based (2 Charges) or Permanent Soulbind',
        '✦ Trade Rule: Can be sold or gifted before Soulbinding',
      ],
      az: [
        '✦ Əkiz Astral Qılınc Çağırışı (+14 Rezonans Gücü)',
        '✦ Reaksiya: Şans ≥ 16 gələndə 1 uzaq məsafə oxunu geri qaytarır',
        '✦ İstifadə: İstirahət əsaslı (2 yük) və ya Daimi Ruha Bağlama',
        '✦ Satış Qaydası: Özünə bağlamadan öncə başqa oyunçuya satıla bilər',
      ],
    },
    longLore: {
      en: [
        'Inscribed beneath the Whispering Owl Tavern by a Sequence-6 Scribe, this card hums softly when held above oak wood. Its ink flows downward as you read, revealing deeper invocations as your bond grows.',
        'If bound permanently to your character, its spectral blades manifest directly in Mode 02 (3D Figurines) and Mode 03 (3D Living World). Alternatively, slide it across the tavern table to trade it for Mist Crowns.',
        'Resonance Bonus: Stacks +12% Spirit Speed (m/s) when paired with any Star-Pathway passive node.',
      ],
      az: [
        'Pıçıldayan Bayquş Tavernasının zirzəmisində yazılmış bu büyülü kart ələ alındıqda mürəkkəbi canlı kimi aşağı doğru axır və oxuduqca yeni qatları açılır.',
        'Kartı öz xarakterinə daimi bağlasan, onun əkiz qılıncları 2-ci (3D Fiqurlar) və 3-cü (3D Canlı Dünya) rejimlərdə birbaşa əlində canlanır. İstəməsən, masada digər oyunçuya Duman Tacı qarşılığında sata bilərsən.',
        'Rezonans Bonusu: Bacarıq ağacındakı Ulduz şaxəsi ilə birləşəndə +12% Sürət (m/s) əlavə edir.',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: On a rolled 1, the Tome whispers coordinates to the sunken shrine under the crossroads.',
      az: 'Gizli DM Qeydi: Zərdə 1 düşərsə, kitab yolayrıcının altındakı batmış məbədin yerini pıçıldayır.',
    },
  },
  {
    id: 'runic-moonbow',
    artUrl: './art/runic_moonbow.jpg',
    category: { en: 'Weapon Card · Meshy 3D Ready', az: 'Silah Kartı · Meshy 3D Hazır' },
    rarity: 'LEGENDARY',
    levelBadge: { en: 'Weapon Lv. 5 · Bond III', az: 'Silah Səv. 5 · Bağ III' },
    title: { en: 'Runic Moonbow of Echoes', az: 'Əks-Səda Runa Kamanı' },
    usageMode: 'bind-or-sell',
    price: 120,
    traits: {
      en: [
        '⚔ Draw Force: +38 kg Strike Force · Range 24m',
        '⚔ Moonlit Ricochet: Curves around partial fog cover',
        '⚔ Weapon Bond III: Unlocks silver-light volley in 3D World',
      ],
      az: [
        '⚔ Dartma Gücü: +38 kq Zərbə Gücü · Məsafə 24m',
        '⚔ Ay İşığı Trayektoriyası: Duman arxasındakı hədəfə əyilir',
        '⚔ Silah Bağı III: 3D Dünyada gümüşü ox yağışı açır',
      ],
    },
    longLore: {
      en: [
        'Forged from silverbark and starlight thread. Every notch along the limb marks a roadside ambush survived.',
        'In Misty Realms, weapon leveling and bonding are modular: DMs can rename Bond to Cultivation, Sequence, or Mastery—or let players auction rare bows at the tavern shop.',
      ],
      az: [
        'Gümüş ağacı və ulduz telindən döyülmüş kaman. Üzərindəki hər oyma gecə yolunda sağ çıxılmış bir pusqunu simvolizə edir.',
        'Misty Realms sistemində silah səviyyəsi və bağ (Bond) adı DM tərəfindən istənilən kimi dəyişdirilə və ya oyunçular arasında ticarətə çıxarıla bilər.',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: Glows cyan whenever a hidden roadside archer enters within 20 meters.',
      az: 'Gizli DM Qeydi: 20 metr yaxınlıqda gizli oxçu olanda kamanın runaları mavi parlayır.',
    },
  },
  {
    id: 'sealed-lantern',
    artUrl: './art/sealed_lantern.jpg',
    category: { en: 'Sealed Artifact · Grade 1', az: 'Möhürlənmiş Artefakt · Dərəcə 1' },
    rarity: 'SEALED · G1',
    levelBadge: { en: 'Grade 1 · Backlash Active', az: 'Dərəcə 1 · Əks-Təsir Aktiv' },
    title: { en: 'Lantern of Veil-Mist', az: 'Duman Pərdəsi Fənəri' },
    usageMode: 'sealed-artifact',
    price: 240,
    traits: {
      en: [
        '◈ Unsealed Power: Reveals all DM Fog-of-War tiles within 15m',
        '◈ Quantitative Backlash: -8% Sanity per minute while unsealed',
        '◈ Sealing Method: Must be doused in cold hearth ash after battle',
      ],
      az: [
        '◈ Möhür Açıldıqda: 15m radiusda bütün gizli Fog-of-War xanalarını açır',
        '◈ Əks-Təsir (Backlash): Açıq qaldığı hər dəqiqə -8% Ağıl (Sanity) aparır',
        '◈ Möhürləmə Qaydası: Döyüşdən sonra soyuq buxarı külünə basdırılmalıdır',
      ],
    },
    longLore: {
      en: [
        'Brought straight from the Misty Realms Sealed Artifact system: powerful relics carry living drawbacks that force dramatic choices around the tavern table.',
        'Keep the chains locked for safe passage, or break the golden seal during an ambush and accept the madness check that follows.',
      ],
      az: [
        'Misty Realms DM panelindəki Möhürlənmiş Artefakt məntiqindən birbaşa 3D masaya: böyük güc həmişə təhlükəli əks-təsirlə gəlir.',
        'Zəncirləri bağlı saxlayaraq təhlükəsiz gəz, ya da gecə pusqusunda möhürü qırıb dumanın içindəki sui-qəsdçiləri gör — amma dəlilik (%) zərinə hazır ol!',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: Something ancient inside the glass recognizes the Wizard at Table 3.',
      az: 'Gizli DM Qeydi: Şüşənin içindəki qədim varlıq 3-cü stoldakı Büyücünü tanıyır.',
    },
  },
  {
    id: 'road-chronicle',
    artUrl: './art/shadow_assassin.jpg',
    category: { en: 'Torn Paper · Story & Bounty Scroll', az: 'Cırılmış Sənəd · Hekayə Kağızı' },
    rarity: 'DOCUMENT',
    levelBadge: { en: 'Aged Parchment · Read-Only', az: 'Köhnə Kağız · Oxumaq Üçün' },
    title: { en: 'Whispering Crossroads Warning', az: 'Yolayrıcı Xəbərdarlıq Məktubu' },
    usageMode: 'lore-scroll',
    price: 15,
    traits: {
      en: [
        '📜 Paper Style: Torn & Wax-Stained Tavern Notice',
        '📜 Player Visibility: Public front text · Hidden DM cipher on back',
      ],
      az: [
        '📜 Kağız Üslubu: Cırılmış və möhürlü taverna elanı',
        '📜 Görünürlük: Ön mətn oyunçulara açıq · Arxa şifrə yalnız DM-ə görünür',
      ],
    },
    longLore: {
      en: [
        '“Do not make camp where the milestones lean east. Three hooded marksmen walk the pine ridge after midnight, paid in unmarked Mist Crowns.”',
        'Pure reading & clue cards let the DM hand physical-feeling documents across the table without cluttering combat slots—complete with DM-only hidden paragraphs.',
      ],
      az: [
        '“Daş nişanların şərqə əyildiyi yerdə gecələməyin. Gecəyarısından sonra şam təpəsində üç başlıqlı oxçu gəzir...”',
        'Sırf oxumaq üçün olan sənəd kartları DM-ə masada oyunçulara ipucu, məktub və resept ötürməyə imkan verir — gizli hissəni isə yalnız DM görür.',
      ],
    },
    secretDmNote: {
      en: 'DM Secret Ink: The innkeeper wrote this warning himself—he is splitting the bounty with the archers.',
      az: 'Gizli DM Qeydi: Bu məktubu elə meyxanaçının özü yazıb — qəniməti oxçularla yarı bölür.',
    },
  },
];

export function CardsAndSheetSection() {
  const language = useLandingStore((s) => s.language);
  const tablePlayStyle = useLandingStore((s) => s.tablePlayStyle);
  const setTablePlayStyle = useLandingStore((s) => s.setTablePlayStyle);
  const mechanics = useLandingStore((s) => s.mechanics);
  const toggleMechanic = useLandingStore((s) => s.toggleMechanic);
  const setProgression = useLandingStore((s) => s.setProgression);
  const setCustomDieSides = useLandingStore((s) => s.setCustomDieSides);

  const isAz = language === 'az';

  const [cards, setCards] = useState<CardPreset[]>(INITIAL_CARDS);
  const [activeCardId, setActiveCardId] = useState<string>('astral-pact');
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [boundCards, setBoundCards] = useState<Record<string, boolean>>({});
  const [soldCards, setSoldCards] = useState<Record<string, string>>({});
  const [artifactUnsealed, setArtifactUnsealed] = useState<boolean>(false);
  const [newTraitText, setNewTraitText] = useState<string>('');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [sheetRollResult, setSheetRollResult] = useState<{ sides: number; roll: number; note: string } | null>(
    null
  );

  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const activeCard = cards.find((c) => c.id === activeCardId) ?? cards[0];

  // Enchanted downward flowing text effect inside the card lore scroll window
  useEffect(() => {
    if (!autoScroll || tablePlayStyle !== 'cards') return;
    const el = scrollBoxRef.current;
    if (!el) return;

    let dir = 1;
    const id = window.setInterval(() => {
      if (!el) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll <= 4) return;
      el.scrollTop += dir * 0.7;
      if (el.scrollTop >= maxScroll - 1) dir = -1;
      if (el.scrollTop <= 0) dir = 1;
    }, 36);

    return () => window.clearInterval(id);
  }, [autoScroll, activeCardId, tablePlayStyle]);

  const handleCardPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 11, ry: nx * 13 });
  };

  const handleArtUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCards((prev) => prev.map((c) => (c.id === activeCard.id ? { ...c, artUrl: url } : c)));
  };

  const handleTitleChange = (val: string) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCard.id
          ? { ...c, title: { ...c.title, [language]: val } }
          : c
      )
    );
  };

  const handleAddTrait = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTraitText.trim();
    if (!trimmed) return;
    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCard.id
          ? {
              ...c,
              traits: {
                en: [...c.traits.en, `✦ ${trimmed}`],
                az: [...c.traits.az, `✦ ${trimmed}`],
              },
            }
          : c
      )
    );
    setNewTraitText('');
  };

  const handleBindCard = () => {
    setBoundCards((prev) => ({ ...prev, [activeCard.id]: !prev[activeCard.id] }));
    setSoldCards((prev) => {
      const copy = { ...prev };
      delete copy[activeCard.id];
      return copy;
    });
  };

  const handleSellCard = () => {
    if (boundCards[activeCard.id]) return;
    const buyer = isAz ? `Leya (+${activeCard.price} Duman Tacı)` : `Leya (+${activeCard.price} Mist Crowns)`;
    setSoldCards((prev) => ({
      ...prev,
      [activeCard.id]: prev[activeCard.id] ? '' : buyer,
    }));
  };

  const handleRollCustomDie = () => {
    const sides = mechanics.customDieSides;
    const roll = Math.floor(Math.random() * sides) + 1;
    const note =
      sides === 100
        ? roll <= 78
          ? isAz
            ? 'Ağıl (%) Yoxlaması Uğurlu! (≤ 78%)'
            : 'Sanity (%) Check Passed! (≤ 78%)'
          : isAz
          ? 'Əks-təsir Pıçıltısı Başladı! (> 78%)'
          : 'Whisper Backlash Triggered! (> 78%)'
        : roll >= sides * 0.75
        ? isAz
          ? 'Güclü Zərbə və Şans Üstünlüyü!'
          : 'High Roll — Critical Momentum!'
        : isAz
        ? 'Qayda Mühərriki Hesabladı'
        : 'Resolved by Rules Engine';
    setSheetRollResult({ sides, roll, note });
  };

  const isBound = !!boundCards[activeCard.id];
  const soldInfo = soldCards[activeCard.id];

  return (
    <section id="cards-sheet" className="showcase-section">
      <div className="section-header-row">
        <div>
          <span className="section-eyebrow">
            {isAz
              ? '02 · BÜYÜLÜ KART SİSTEMİ VƏ YA KARTSIZ DM SƏHİFƏSİ'
              : '02 · ENCHANTED TABLETOP CARDS OR CARDLESS DM SHEET'}
          </span>
          <h2 className="section-heading">
            {isAz
              ? 'Masada Büyülü Kartlarla Oyna — Yaxud Kartsız Hekayə və Stat Səhifəsinə Keç'
              : 'Play With Enchanted Scrolling Cards — Or Run Pure Cardless Story Sheets'}
          </h2>
          <p className="section-lead">
            {isAz
              ? 'Uzun bacarıq və hekayə yazıları kartın içində büyülü şəkildə aşağı axır: kartı özünə daimi bağla, başqa oyunçuya sat, yaxud sırf oxu. Kart istəməyən qruplar isə 1 kliklə kartsız DM xarakter səhifəsinə (sabit HP məcburiyyəti olmadan!) keçir.'
              : 'Long ability lore glides smoothly inside an enchanted card frame: bind a skill permanently, trade or sell it across the table, or inspect DM-hidden clues. Prefer no cards? Flip to the Cardless Modular Sheet where fixed HP is optional.'}
          </p>
        </div>

        {/* Playstyle Master Toggle (also updates Table 1 in the 3D Tavern!) */}
        <div className="segmented-toggle">
          <button
            type="button"
            className={`seg-btn ${tablePlayStyle === 'cards' ? 'is-active' : ''}`}
            onClick={() => setTablePlayStyle('cards')}
          >
            <Sparkles size={15} />
            <span>{isAz ? 'Büyülü Kart Modu' : 'Enchanted Cards Mode'}</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${tablePlayStyle === 'cardless-sheet' ? 'is-active' : ''}`}
            onClick={() => setTablePlayStyle('cardless-sheet')}
          >
            <FileText size={15} />
            <span>{isAz ? 'Kartsız Hekayə & Səhifə' : 'Cardless DM Sheet Mode'}</span>
          </button>
        </div>
      </div>

      {tablePlayStyle === 'cards' ? (
        <div className="two-col-studio">
          {/* LEFT: Interactive 3D-Tilting Enchanted Card */}
          <div className="enchanted-card-stage">
            <div
              className={`enchanted-card ${isBound ? 'is-soulbound' : ''} ${
                activeCard.usageMode === 'sealed-artifact' && artifactUnsealed ? 'is-unsealed' : ''
              }`}
              style={{
                transform: `perspective(1050px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
              onMouseMove={handleCardPointerMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            >
              {/* Top Card Ornament Bar */}
              <div className="ecard-topbar">
                <span className="ecard-rarity">{activeCard.rarity}</span>
                <span className="ecard-level">{activeCard.levelBadge[language]}</span>
              </div>

              {/* Card Illustration Frame */}
              <div className="ecard-art-frame">
                <img
                  src={activeCard.artUrl}
                  alt={activeCard.title[language]}
                  className="ecard-art-img"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = './art/tome_astral_pact.jpg';
                  }}
                />
                <div className="ecard-art-vignette" />
                <div className="ecard-category-chip">{activeCard.category[language]}</div>

                {isBound && (
                  <div className="ecard-status-banner is-bound">
                    {isAz ? '✦ Xarakterə Daimi Bağlandı' : '✦ Permanently Soulbound'}
                  </div>
                )}
                {soldInfo && (
                  <div className="ecard-status-banner is-sold">
                    {isAz ? `🪙 Satıldı: ${soldInfo}` : `🪙 Traded: ${soldInfo}`}
                  </div>
                )}
              </div>

              {/* Title + Enchanted Auto-Scroll Toggle */}
              <div className="ecard-title-row">
                <h3 className="ecard-title">{activeCard.title[language]}</h3>
                <button
                  type="button"
                  className={`autoscroll-pill ${autoScroll ? 'is-on' : ''}`}
                  onClick={() => setAutoScroll((v) => !v)}
                  title={isAz ? 'Büyülü yazı axını' : 'Enchanted flowing text'}
                >
                  <Wand2 size={12} />
                  <span>{autoScroll ? (isAz ? 'Axın: Açıq' : 'Flow: On') : isAz ? 'Axın: Bağlı' : 'Flow: Off'}</span>
                </button>
              </div>

              {/* ENCHANTED RUNE-MASKED SCROLLING LORE & TRAITS WINDOW */}
              <div
                ref={scrollBoxRef}
                className="ecard-enchanted-scroll"
                onWheel={() => setAutoScroll(false)}
                onTouchStart={() => setAutoScroll(false)}
              >
                <ul className="ecard-traits-list">
                  {activeCard.traits[language].map((tr, i) => (
                    <li key={i}>{tr}</li>
                  ))}
                </ul>

                <div className="ecard-rune-divider">✦ ─── ◈ ─── ✦</div>

                {activeCard.longLore[language].map((para, idx) => (
                  <p key={idx} className="ecard-lore-p">
                    {para}
                  </p>
                ))}

                {mechanics.secretDmInkVisible && (
                  <div className="ecard-secret-dm">
                    <Eye size={13} />
                    <span>{activeCard.secretDmNote[language]}</span>
                  </div>
                )}
              </div>

              {/* Card Bottom Tabletop Actions: Bind Permanently / Sell to Companion / Unseal */}
              <div className="ecard-actions-footer">
                {activeCard.usageMode === 'bind-or-sell' && (
                  <>
                    <button
                      type="button"
                      className={`ecard-action-btn primary ${isBound ? 'is-active' : ''}`}
                      onClick={handleBindCard}
                    >
                      <Lock size={14} />
                      <span>
                        {isBound
                          ? isAz
                            ? 'Bağlanıb (Geri Al)'
                            : 'Bound (Unbind)'
                          : isAz
                          ? 'Daimi Özünə Bağla'
                          : 'Bind Permanently'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="ecard-action-btn secondary"
                      disabled={isBound}
                      onClick={handleSellCard}
                    >
                      <Coins size={14} />
                      <span>
                        {soldInfo
                          ? isAz
                            ? 'Satışı Ləğv Et'
                            : 'Undo Trade'
                          : isAz
                          ? `Başqasına Sat (${activeCard.price})`
                          : `Sell to Player (${activeCard.price})`}
                      </span>
                    </button>
                  </>
                )}

                {activeCard.usageMode === 'sealed-artifact' && (
                  <button
                    type="button"
                    className={`ecard-action-btn artifact ${artifactUnsealed ? 'is-active' : ''}`}
                    onClick={() => setArtifactUnsealed((v) => !v)}
                  >
                    {artifactUnsealed ? <Unlock size={14} /> : <ShieldAlert size={14} />}
                    <span>
                      {artifactUnsealed
                        ? isAz
                          ? 'Möhür Açıqdır! (Yenidən Möhürlə)'
                          : 'Unsealed — Backlash Active! (Reseal)'
                        : isAz
                        ? 'Möhürü Qır və İşlət (Riskli)'
                        : 'Break Seal & Unleash (Backlash Risk)'}
                    </span>
                  </button>
                )}

                {activeCard.usageMode === 'lore-scroll' && (
                  <button
                    type="button"
                    className="ecard-action-btn secondary full"
                    onClick={() => toggleMechanic('secretDmInkVisible')}
                  >
                    {mechanics.secretDmInkVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                    <span>
                      {mechanics.secretDmInkVisible
                        ? isAz
                          ? 'Gizli DM Yazısı Görünür'
                          : 'DM Secret Cipher Visible'
                        : isAz
                        ? 'Gizli DM Yazısını Aç'
                        : 'Reveal Hidden DM Cipher'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Deck Selector + Live Custom Card Forge */}
          <div className="card-workshop-panel">
            <div className="workshop-block">
              <h4 className="workshop-label">
                {isAz ? '1. Masadakı Kart Növünü Seç' : '1. Inspect Tabletop Card Archetypes'}
              </h4>
              <div className="deck-selector-grid">
                {cards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`deck-mini-btn ${c.id === activeCard.id ? 'is-selected' : ''}`}
                    onClick={() => {
                      setActiveCardId(c.id);
                      if (scrollBoxRef.current) scrollBoxRef.current.scrollTop = 0;
                    }}
                  >
                    <img
                      src={c.artUrl}
                      alt=""
                      className="deck-mini-thumb"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = './art/tome_astral_pact.jpg';
                      }}
                    />
                    <div className="deck-mini-meta">
                      <span className="deck-mini-cat">{c.rarity}</span>
                      <strong className="deck-mini-title">{c.title[language]}</strong>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="workshop-block">
              <h4 className="workshop-label">
                {isAz
                  ? '2. Canlı Kart Redaktoru (Şəkil Qoy, Yazı və İstədiyin Qədər Özəllik Əlavə Et)'
                  : '2. Live Card Customizer (Drop Art, Edit Title & Add Unlimited Traits)'}
              </h4>

              <div className="customizer-row">
                <label className="upload-art-btn">
                  <ImagePlus size={15} />
                  <span>{isAz ? 'Kart Şəklini Dəyiş (Gemini / Öz Şəklin)' : 'Replace Card Art (Upload Image)'}</span>
                  <input type="file" accept="image/*" onChange={handleArtUpload} hidden />
                </label>

                <button
                  type="button"
                  className={`dm-ink-toggle ${mechanics.secretDmInkVisible ? 'is-on' : ''}`}
                  onClick={() => toggleMechanic('secretDmInkVisible')}
                >
                  {mechanics.secretDmInkVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                  <span>{isAz ? 'DM Gizli Mətn' : 'DM Secret Ink'}</span>
                </button>
              </div>

              <div className="field-group">
                <label>{isAz ? 'Kartın Adı' : 'Card Title'}</label>
                <input
                  type="text"
                  value={activeCard.title[language]}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="dark-input"
                />
              </div>

              <form onSubmit={handleAddTrait} className="add-trait-form">
                <input
                  type="text"
                  value={newTraitText}
                  onChange={(e) => setNewTraitText(e.target.value)}
                  placeholder={
                    isAz
                      ? 'Yeni özəllik yaz (məs: +25 Rezonans, Gecə Görüşü, Səv. 5)...'
                      : 'Add unlimited trait or level effect (e.g. +25 Resonance, Night Sight)...'
                  }
                  className="dark-input"
                />
                <button type="submit" className="gold-icon-btn">
                  <Plus size={16} />
                  <span>{isAz ? 'Əlavə Et' : 'Add Trait'}</span>
                </button>
              </form>

              <p className="workshop-hint">
                <BookOpen size={13} />
                <span>
                  {isAz
                    ? 'Nə qədər çox özəllik əlavə etsən də, sol tərəfdəki kartın büyülü yazı pəncərəsi onları səliqə ilə aşağı axıdır.'
                    : 'Add as many abilities and rules as you want—the enchanted rune window scrolls effortlessly without breaking card layout.'}
                </span>
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* CARDLESS STORY & MODULAR DM SHEET MODE */
        <div className="two-col-studio">
          {/* Left: Real Misty Realms DM CampaignMechanics Switchboard */}
          <div className="card-workshop-panel">
            <div className="workshop-block">
              <div className="sheet-badge-head">
                <Sliders size={15} />
                <span>
                  {isAz
                    ? 'Master DM Modulyar Qayda Mühərriki (Sabit HP Məcburi Deyil!)'
                    : 'Master DM Modular Ruleset (No Fixed HP Required!)'}
                </span>
              </div>
              <p className="workshop-subtext">
                {isAz
                  ? 'Kartsız rejimdə oyunçular sadəcə 3D masa ətrafında oturub hekayə ilə oynayır və öz stat/bacarıq səhifələrini izləyirlər. Buradan HP-ni söndürüb fərqinə bax:'
                  : 'In Cardless Mode, companions gather around the 3D table for pure story roleplay while tracking modular stats. Toggle HP off below—every live widget on this page adapts:'}
              </p>

              <div className="mechanic-toggles-list">
                <button
                  type="button"
                  className={`mech-switch-row ${mechanics.hpEnabled ? 'is-on' : 'is-off'}`}
                  onClick={() => toggleMechanic('hpEnabled')}
                >
                  <div>
                    <strong>{isAz ? 'Klassik HP (Can) Sistemi' : 'Classic HP Vitality Bar'}</strong>
                    <span>
                      {mechanics.hpEnabled
                        ? isAz
                          ? 'Aktivdir — söndürsən Ağıl (%) və Rezonans önə keçir'
                          : 'Active — click to disable HP for Sanity & Narrative play'
                        : isAz
                        ? 'SÖNDÜRÜLÜB — oyun sabit HP olmadan Ağıl (%) və Statusla işləyir!'
                        : 'DISABLED — running pure No-HP Sanity, Resonance & Condition rules!'}
                    </span>
                  </div>
                  <span className="switch-pill">{mechanics.hpEnabled ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  className={`mech-switch-row ${mechanics.physicalStatsEnabled ? 'is-on' : 'is-off'}`}
                  onClick={() => toggleMechanic('physicalStatsEnabled')}
                >
                  <div>
                    <strong>{isAz ? 'Vahidli Fiziki & Resurs Statları' : 'Unit-Based Physical & Resource Stats'}</strong>
                    <span>
                      {isAz
                        ? 'Zərbə Gücü (kq), Qaçış Sürəti (m/s), Ruh Enerjisi'
                        : 'Strike Force (kg), Sprint Speed (m/s), Spirit Energy'}
                    </span>
                  </div>
                  <span className="switch-pill">{mechanics.physicalStatsEnabled ? 'ON' : 'OFF'}</span>
                </button>

                <div className="mech-inline-group">
                  <span className="mech-inline-label">
                    {isAz ? 'İnkişaf & Səviyyə Rejimi:' : 'Progression System:'}
                  </span>
                  <div className="mini-pills">
                    <button
                      type="button"
                      className={`mini-pill ${mechanics.progression === 'sequence' ? 'is-active' : ''}`}
                      onClick={() => setProgression('sequence')}
                    >
                      {isAz ? 'Sequence / Pathway (9→0)' : 'Sequence / Pathway (9→0)'}
                    </button>
                    <button
                      type="button"
                      className={`mini-pill ${mechanics.progression === 'level-tree' ? 'is-active' : ''}`}
                      onClick={() => setProgression('level-tree')}
                    >
                      {isAz ? 'Səviyyə + Bacarıq Ağacı' : 'Level + Ability Tree'}
                    </button>
                  </div>
                </div>

                <div className="mech-inline-group">
                  <span className="mech-inline-label">
                    {isAz ? 'Fərdi N-Tərəfli Zər Seçimi:' : 'Custom N-Sided Die & % Check:'}
                  </span>
                  <div className="mini-pills">
                    {[20, 45, 100].map((sides) => (
                      <button
                        key={sides}
                        type="button"
                        className={`mini-pill ${mechanics.customDieSides === sides ? 'is-active' : ''}`}
                        onClick={() => setCustomDieSides(sides)}
                      >
                        {sides === 100 ? 'D100 (% Check)' : `D${sides}`}
                      </button>
                    ))}
                    <button type="button" className="roll-now-btn" onClick={handleRollCustomDie}>
                      <Dices size={14} />
                      <span>{isAz ? `D${mechanics.customDieSides} At` : `Roll D${mechanics.customDieSides}`}</span>
                    </button>
                  </div>
                </div>

                {sheetRollResult && (
                  <div className="sheet-roll-toast">
                    <strong>
                      D{sheetRollResult.sides} → {sheetRollResult.roll}
                    </strong>
                    <span>{sheetRollResult.note}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Live Modular Player Character Sheet */}
          <div className="modular-character-sheet">
            <div className="char-sheet-header">
              <div>
                <span className="char-tag">
                  {isAz ? 'KARTSIZ OYUNÇU SƏHİFƏSİ · CANLI SİNXRON' : 'CARDLESS CHARACTER SHEET · LIVE SYNC'}
                </span>
                <h3>Tural — {isAz ? 'Dumanlı Yolayrıcı İzləyicisi' : 'Crossroads Mist Seeker'}</h3>
              </div>
              <div className="char-prog-badge">
                {mechanics.progression === 'sequence'
                  ? isAz
                    ? 'Sequence 7 · Astrologer (Həzm 74%)'
                    : 'Sequence 7 · Astrologer (Digestion 74%)'
                  : isAz
                  ? 'Səviyyə 6 · 3 Açıq Ağac Şaxəsi'
                  : 'Level 6 · 3 Ability Tree Branches'}
              </div>
            </div>

            {/* Dynamic Vitality / Status Bars */}
            <div className="char-bars-grid">
              {mechanics.hpEnabled ? (
                <div className="stat-meter-card">
                  <div className="meter-top">
                    <span>{isAz ? 'HP (Klassik Can)' : 'HP (Classic Vitality)'}</span>
                    <strong>34 / 34 HP</strong>
                  </div>
                  <div className="meter-track">
                    <div className="meter-fill emerald" style={{ width: '100%' }} />
                  </div>
                </div>
              ) : (
                <div className="stat-meter-card arcane">
                  <div className="meter-top">
                    <span>{isAz ? 'Ağıl Sabitliyi (HP-siz Rejim)' : 'Sanity Stability (No-HP Mode)'}</span>
                    <strong>78% · {isAz ? 'Sabit' : 'Lucid'}</strong>
                  </div>
                  <div className="meter-track">
                    <div className="meter-fill cyan" style={{ width: '78%' }} />
                  </div>
                </div>
              )}

              <div className="stat-meter-card">
                <div className="meter-top">
                  <span>{isAz ? 'Ruh Rezonansı' : 'Spirit Resonance'}</span>
                  <strong>88 / 100</strong>
                </div>
                <div className="meter-track">
                  <div className="meter-fill gold" style={{ width: '88%' }} />
                </div>
              </div>
            </div>

            {mechanics.physicalStatsEnabled && (
              <div className="phys-stats-strip">
                <div className="phys-chip">
                  <span>{isAz ? 'Zərbə Gücü' : 'Strike Force'}</span>
                  <strong>142 kg</strong>
                </div>
                <div className="phys-chip">
                  <span>{isAz ? 'Sürət' : 'Move Speed'}</span>
                  <strong>7.6 m/s</strong>
                </div>
                <div className="phys-chip">
                  <span>{isAz ? 'Yük Daşıma' : 'Carry Cap'}</span>
                  <strong>68 kg</strong>
                </div>
                <div className="phys-chip">
                  <span>{isAz ? 'Şans %' : 'Luck %'}</span>
                  <strong>84%</strong>
                </div>
              </div>
            )}

            <div className="sheet-abilities-box">
              <h4>{isAz ? 'Aktiv Bacarıqlar və Hekayə Özəllikləri' : 'Unlocked Abilities & Narrative Traits'}</h4>
              <div className="sheet-ability-item">
                <strong>✦ {isAz ? 'Dumanlı Addım (Passiv + Aktiv)' : 'Mist-Step Sidestep (Passive + Active)'}</strong>
                <span>
                  {isAz
                    ? 'Qaranlıq meşədə gizli pusqu zərinə +15% Şans verir.'
                    : 'Grants +15% Luck check deflection against unseen roadside ambushes.'}
                </span>
              </div>
              <div className="sheet-ability-item">
                <strong>✦ {isAz ? 'Ulduz İzi Oxunuşu (Ağac Şaxəsi II)' : 'Star-Thread Divination (Branch II)'}</strong>
                <span>
                  {isAz
                    ? 'DM təsdiqi ilə gecə yolundakı tələləri əvvəlcədən hiss edir.'
                    : 'Reveals 1 hidden DM encounter clue when resting by a campfire.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
