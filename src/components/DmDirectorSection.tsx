import { useState } from 'react';
import { Crosshair, Dices, Eye, EyeOff, Plus, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';

interface UnitState {
  id: string;
  name: string;
  role: { en: string; az: string };
  hp: number;
  maxHp: number;
  sanity: number;
}

const INITIAL_HEROES: UnitState[] = [
  { id: 'tural', name: 'Tural', role: { en: 'Crossroads Seeker', az: 'Yolayrıcı İzləyicisi' }, hp: 34, maxHp: 34, sanity: 84 },
  { id: 'leya', name: 'Leya', role: { en: 'Astral Scribe', az: 'Astral Katib' }, hp: 26, maxHp: 26, sanity: 91 },
  { id: 'eldar', name: 'Eldar', role: { en: 'Iron Vanguard', az: 'Dəmir Keşikçi' }, hp: 38, maxHp: 38, sanity: 76 },
];

const INITIAL_ENEMIES: UnitState[] = [
  { id: 'archer-1', name: 'Roadside Shadow Archer', role: { en: 'Pine Ridge Marksman', az: 'Şam Təpəsi Oxçusu' }, hp: 18, maxHp: 18, sanity: 65 },
  { id: 'assassin-1', name: 'Mist Blade Assassin', role: { en: 'Stealth Ambush Unit', az: 'Gizli Sui-qəsdçi' }, hp: 22, maxHp: 22, sanity: 70 },
];

export function DmDirectorSection() {
  const language = useLandingStore((s) => s.language);
  const mechanics = useLandingStore((s) => s.mechanics);
  const toggleMechanic = useLandingStore((s) => s.toggleMechanic);
  const isAz = language === 'az';

  const [perspective, setPerspective] = useState<'dm' | 'party'>('dm');
  const [heroes, setHeroes] = useState<UnitState[]>(INITIAL_HEROES);
  const [enemies, setEnemies] = useState<UnitState[]>(INITIAL_ENEMIES);
  const [targetHeroId, setTargetHeroId] = useState<string>('tural');
  const [commandKind, setCommandKind] = useState<'arrow' | 'assassin'>('arrow');
  const [commandCount, setCommandCount] = useState<number>(0);
  const [shotAnim, setShotAnim] = useState<'none' | 'normal' | 'ricochet'>('none');
  const [verdict, setVerdict] = useState<{
    badge: string;
    text: { en: string; az: string };
    isRicochet?: boolean;
  }>({
    badge: 'READY · NIGHT ROAD',
    text: {
      en: 'The party rests around the campfire. As the Invisible DM, summon roadside threats or trigger a lucky ricochet roll!',
      az: 'Oyunçular tonqal ətrafında dincəlir. Görünməz DM olaraq yol kənarına düşmən summon et və ya şanslı bumeranq ox hadisəsini başlat!',
    },
  });

  const triggerAnim = (kind: 'normal' | 'ricochet') => {
    setShotAnim('none');
    window.setTimeout(() => setShotAnim(kind), 25);
  };

  const handleSummonEnemy = () => {
    const idx = enemies.length + 1;
    const newUnit: UnitState = {
      id: `summon-${Date.now()}`,
      name: isAz ? `Summon Oxçu #${idx}` : `Summoned Ridge Archer #${idx}`,
      role: { en: 'Instant DM 3D Summon', az: 'Anlıq DM 3D Summon' },
      hp: 16,
      maxHp: 16,
      sanity: 60,
    };
    setEnemies((prev) => [...prev, newUnit]);
    setCommandCount((c) => c + 1);
    setPerspective('dm');
    setVerdict({
      badge: `SUMMON · #${idx}`,
      text: {
        en: `Invisible DM summoned "${newUnit.name}" along the dark roadside ridge—completely unseen in Sleeping Party Fog-of-War!`,
        az: `Görünməz DM yolun qırağına "${newUnit.name}" yerləşdirdi — oyunçuların Fog-of-War görünüşündə tam gizlidir!`,
      },
    });
  };

  const handleDirectAttack = () => {
    const dieSides = mechanics.customDieSides;
    const roll = Math.floor(Math.random() * dieSides) + 1;
    const luck = Math.floor(Math.random() * 20) + 1;
    const hero = heroes.find((h) => h.id === targetHeroId) ?? heroes[0];

    // Natural high luck or low enemy roll triggers the famous ricochet!
    if (roll <= Math.max(2, Math.floor(dieSides * 0.12)) || luck >= 19) {
      handleLuckyRicochet();
      return;
    }

    setCommandCount((c) => c + 1);
    triggerAnim('normal');
    const impact = commandKind === 'arrow' ? 6 : 8;

    setHeroes((prev) =>
      prev.map((h) =>
        h.id === hero.id
          ? {
              ...h,
              hp: Math.max(4, h.hp - impact),
              sanity: Math.max(15, h.sanity - impact * 2),
            }
          : h
      )
    );

    setVerdict({
      badge: `D${dieSides}: ${roll} · LUCK: ${luck}`,
      text: {
        en:
          commandKind === 'arrow'
            ? `The roadside archer looses an arrow out of the mist, striking ${hero.name} (${
                mechanics.hpEnabled ? `-${impact} HP` : `-${impact * 2}% Sanity`
              })!`
            : `Mist Blade Assassin dashes from the pines toward ${hero.name} (${
                mechanics.hpEnabled ? `-${impact} HP` : `-${impact * 2}% Sanity`
              })!`,
        az:
          commandKind === 'arrow'
            ? `Yol kənarındakı oxçu dumandan atəş açdı və ${hero.name} hədəf alındı (${
                mechanics.hpEnabled ? `-${impact} HP` : `-${impact * 2}% Ağıl`
              })!`
            : `Sui-qəsdçi kölgədən çıxaraq ${hero.name} üzərinə hücum etdi (${
                mechanics.hpEnabled ? `-${impact} HP` : `-${impact * 2}% Ağıl`
              })!`,
      },
    });
  };

  const handleLuckyRicochet = () => {
    const hero = heroes.find((h) => h.id === targetHeroId) ?? heroes[0];
    setCommandCount((c) => c + 1);
    triggerAnim('ricochet');

    setEnemies((prev) =>
      prev.map((en, idx) =>
        idx === 0
          ? {
              ...en,
              hp: Math.max(0, en.hp - 9),
              sanity: Math.max(0, en.sanity - 35),
            }
          : en
      )
    );

    setVerdict({
      badge: `D${mechanics.customDieSides}: 1 · LUCK: 20 (CRIT FATE!)`,
      isRicochet: true,
      text: {
        en: `LUCKY TWIST! ${hero.name} leans down for their mug at the exact split-second—the enemy's arrow sparks off an iron kettle, curves through the mist, and strikes the Roadside Shadow Archer himself!`,
        az: `ŞANS MÖCÜZƏSİ! ${hero.name} tam həmin saniyədə bardağa əyilir — düşmənin atdığı ox tonqalın dəmir qazanından səkib qövs cızır və qaranlıqdakı Oxçunun ÖZÜNƏ dəyir!`,
      },
    });
  };

  const handleReset = () => {
    setHeroes(INITIAL_HEROES);
    setEnemies(INITIAL_ENEMIES);
    setCommandCount(0);
    setShotAnim('none');
    setVerdict({
      badge: 'CAMP RESET',
      text: {
        en: 'Night camp restored. Ready for the Invisible DM’s next command.',
        az: 'Gecə düşərgəsi sıfırlandı. Görünməz DM-in növbəti əmrinə hazırdır.',
      },
    });
  };

  return (
    <section id="director" className="showcase-section">
      <div className="section-header-row">
        <div>
          <span className="section-eyebrow">
            {isAz ? '04 · GÖRÜNMƏZ DM DİREKTOR VƏ ŞANS SİSTEMİ' : '04 · THE INVISIBLE DM DIRECTOR & FATE ENGINE'}
          </span>
          <h2 className="section-heading">
            {isAz
              ? 'Kölgələrdən İdarə Olunan 3D Dünya — Bir Şanslı Zər Hər Şeyi Tersinə Çevirir'
              : 'A Living 3D World Directed From the Shadows — Where One Lucky Roll Flips Fate'}
          </h2>
          <p className="section-lead">
            {isAz
              ? 'Gecə vaxtı yol ortasında oyunçular dincələrkən DM görünməzdir: yolun qırağına sui-qəsdçi və oxçu summon edir, hədəfi seçir və vuruşu idarə edir.'
              : 'While heroes rest along a moonlit forest road, the Invisible DM places roadside archers, controls Fog-of-War asymmetry, and resolves hilarious twists of fate.'}
          </p>
        </div>

        {/* Perspective Switch: Invisible DM vs Sleeping Party Fog-of-War */}
        <div className="segmented-toggle">
          <button
            type="button"
            className={`seg-btn ${perspective === 'dm' ? 'is-active' : ''}`}
            onClick={() => setPerspective('dm')}
          >
            <Eye size={15} />
            <span>{isAz ? 'Görünməz DM Görünüşü' : 'Invisible DM View'}</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${perspective === 'party' ? 'is-active' : ''}`}
            onClick={() => setPerspective('party')}
          >
            <EyeOff size={15} />
            <span>{isAz ? 'Oyunçu Görünüşü (Fog of War)' : 'Sleeping Party View'}</span>
          </button>
        </div>
      </div>

      <div className="two-col-studio">
        {/* Left: Visual Night-Road Encounter Diorama + Animated Arrow Ricochet Trajectory */}
        <div className="ambush-visual-card">
          <div className="ambush-art-wrap">
            <img src="./art/night_road_ambush.jpg" alt="Moonlit Night Road Ambush" className="ambush-img" />

            {/* Fog of War dark mist mask over upper ridge when viewing as Party */}
            {perspective === 'party' && (
              <div className="fog-of-war-curtain">
                <span>
                  {isAz
                    ? '🌫 Fog of War Aktivdir — Oyunçular Yalnız Tonqalı Görür'
                    : '🌫 Fog of War Active — Party Sees Only the Campfire'}
                </span>
              </div>
            )}

            {/* Animated SVG Arrow & Lucky Ricochet Arc */}
            {shotAnim !== 'none' && (
              <svg className="trajectory-svg" viewBox="0 0 600 340" fill="none">
                {shotAnim === 'normal' ? (
                  <path
                    d="M 465 78 Q 355 110 285 205"
                    stroke="#f87171"
                    strokeWidth="4"
                    strokeDasharray="8 6"
                    className="svg-shot-path"
                  />
                ) : (
                  <>
                    <path
                      d="M 465 78 Q 345 130 285 205 Q 330 60 468 74"
                      stroke="#fde047"
                      strokeWidth="4.5"
                      className="svg-ricochet-path"
                    />
                    <circle cx="285" cy="205" r="14" fill="rgba(253, 224, 71, 0.38)" stroke="#fde047" strokeWidth="2" />
                  </>
                )}
              </svg>
            )}

            <div className="ambush-counter-chip">
              {isAz ? `DM Əmrləri: ${commandCount}` : `DM Commands: ${commandCount}`}
            </div>
          </div>

          {/* Unit Readouts under the Night-Road Stage (Synced with HP ON/OFF!) */}
          <div className="ambush-units-grid">
            <div className="unit-column">
              <h5>{isAz ? 'Tonqal Ətrafındakı Oyunçular' : 'Campfire Party (Targets)'}</h5>
              {heroes.map((h) => (
                <div key={h.id} className={`unit-row ${targetHeroId === h.id ? 'is-targeted' : ''}`}>
                  <div className="unit-row-top">
                    <strong>{h.name}</strong>
                    <span>
                      {mechanics.hpEnabled ? `${h.hp}/${h.maxHp} HP` : `${h.sanity}% ${isAz ? 'Ağıl' : 'Sanity'}`}
                    </span>
                  </div>
                  <div className="unit-mini-bar">
                    <div
                      className={`unit-mini-fill ${mechanics.hpEnabled ? 'emerald' : 'cyan'}`}
                      style={{
                        width: `${mechanics.hpEnabled ? (h.hp / h.maxHp) * 100 : h.sanity}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="unit-column">
              <h5>{isAz ? 'DM-in Qoyduğu Yol Kənarı Pusqu' : 'DM Roadside Ambush Units'}</h5>
              {perspective === 'party' ? (
                <div className="hidden-fog-box">
                  <EyeOff size={16} />
                  <span>
                    {isAz
                      ? 'Yol kənarı dumanda gizlədilib — hücum başlayana qədər oyunçular düşmənləri görə bilmir.'
                      : 'Hidden inside roadside Fog-of-War — players cannot see DM-placed archers until triggered.'}
                  </span>
                </div>
              ) : (
                enemies.map((en) => (
                  <div key={en.id} className="unit-row enemy">
                    <div className="unit-row-top">
                      <strong>{en.name}</strong>
                      <span>
                        {mechanics.hpEnabled ? `${en.hp}/${en.maxHp} HP` : `${en.sanity}% ${isAz ? 'Sabitlik' : 'Poise'}`}
                      </span>
                    </div>
                    <div className="unit-mini-bar">
                      <div
                        className="unit-mini-fill crimson"
                        style={{
                          width: `${mechanics.hpEnabled ? (en.hp / en.maxHp) * 100 : en.sanity}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Interactive DM Command Console */}
        <div className="dm-console-panel">
          <div className="console-header-strip">
            <span>{isAz ? 'Canlı Görünməz DM Komanda Paneli' : 'Live Invisible DM Command Console'}</span>
            <button
              type="button"
              className="inline-hp-chip"
              onClick={() => toggleMechanic('hpEnabled')}
              title={isAz ? 'HP rejimini dəyiş' : 'Toggle HP vs No-HP Sanity'}
            >
              {mechanics.hpEnabled
                ? isAz
                  ? 'Rejim: HP Aktiv (HP-siz et)'
                  : 'Rule: HP Active (Switch No-HP)'
                : isAz
                ? 'Rejim: HP-siz Ağıl % (HP aç)'
                : 'Rule: No-HP Sanity % (Enable HP)'}
            </button>
          </div>

          <div className="console-step">
            <label>{isAz ? '1. Anlıq Dünya Summonu (Görünməz DM)' : '1. Instant World Summoning'}</label>
            <button type="button" className="summon-unit-btn" onClick={handleSummonEnemy}>
              <Plus size={15} />
              <span>
                {isAz
                  ? '+ Yol Kənarına Yeni Oxçu / Sui-qəsdçi Summon Et'
                  : '+ Summon Roadside Archer Into Night Fog'}
              </span>
            </button>
          </div>

          <div className="console-step">
            <label>{isAz ? '2. Pusqu Hərəkəti və Hədəf Oyunçu Seç' : '2. Pick Ambush Action & Target Hero'}</label>
            <div className="cmd-type-row">
              <button
                type="button"
                className={`cmd-chip ${commandKind === 'arrow' ? 'is-active' : ''}`}
                onClick={() => setCommandKind('arrow')}
              >
                <Crosshair size={14} />
                <span>{isAz ? 'Yol Kənarından Ox At' : 'Loose Roadside Arrow'}</span>
              </button>
              <button
                type="button"
                className={`cmd-chip ${commandKind === 'assassin' ? 'is-active' : ''}`}
                onClick={() => setCommandKind('assassin')}
              >
                <Zap size={14} />
                <span>{isAz ? 'Sui-qəsdçi Kölgə Hücumu' : 'Assassin Shadow Dash'}</span>
              </button>
            </div>

            <div className="hero-target-pills">
              {heroes.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={`target-pill ${targetHeroId === h.id ? 'is-active' : ''}`}
                  onClick={() => setTargetHeroId(h.id)}
                >
                  {isAz ? `Hədəf: ${h.name}` : `Target: ${h.name}`}
                </button>
              ))}
            </div>
          </div>

          <div className="console-actions-row">
            <button type="button" className="action-btn-gold" onClick={handleDirectAttack}>
              <Dices size={16} />
              <span>
                {isAz ? `D${mechanics.customDieSides} At və Vuruşu İdarə Et` : `Roll D${mechanics.customDieSides} & Direct Strike`}
              </span>
            </button>

            <button type="button" className="action-btn-cyan" onClick={handleLuckyRicochet}>
              <Sparkles size={16} />
              <span>{isAz ? 'Şanslı Bumeranq Ox!' : 'Trigger Lucky Ricochet!'}</span>
            </button>

            <button type="button" className="action-btn-ghost" onClick={handleReset} title="Reset">
              <RotateCcw size={15} />
            </button>
          </div>

          {/* Live Rules Engine Verdict Box */}
          <div className={`verdict-box ${verdict.isRicochet ? 'is-ricochet' : ''}`}>
            <div className="verdict-badge">{verdict.badge}</div>
            <p>{verdict.text[language]}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
