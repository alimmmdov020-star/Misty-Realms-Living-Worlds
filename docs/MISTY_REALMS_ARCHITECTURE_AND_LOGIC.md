# Misty Realms: Living Worlds — Master Arxitektura & Oyun Məntiqi Spesifikasiyası

> **Status:** Təsdiqlənmiş Sistem Dizaynı (Single Source of Truth — GitHub & AI Agent-lər üçün)  
> **Hədəf Təhvil Tarixi:** **18 Dekabr** (OpenGame Game Jam #1 — rəsmi son tarix: 19 Dekabr, 11:59 Bakı vaxtı)  
> **Texnologiya Yığını:** React 18 + TypeScript + Vite + Three.js (`@react-three/fiber`, `@react-three/drei`) + Zustand  
> **Qeyd:** Bu sənəd oyunun bütün əsas mexanikalarını, məlumat strukturlarını, Meshy AI `.glb` inteqrasiya qaydalarını və AI agent qoşulma kontraktlarını vahid mənbədə toplayır ki, istənilən developer və ya AI aləti (Gemini, Claude, Cursor və s.) layihəyə sıfır qarışıqlıqla qoşula bilsin.

---

## 1. Ümumi Oyun Axını (Tanıtım 3 Stol → DM Hazırlıq & Otaq Kodu → Həyət & Qapı → 1 Fokuslu Stol)

```mermaid
flowchart TB
    SHOWCASE["00. TANITIM SƏHİFƏSİ (LANDING SHOWCASE)\n3D Taverna · 3 Stol Vitrin (Mod 1 / Mod 2 / Mod 3)"]

    SHOWCASE --> PREP["01. DM ŞƏXSİ HAZIRLIQ (PRIVATE PREP STUDIO)\nMod Seçilir & Kilidlənir (Dəyişmir → 0 Baq!)\nXəritə, Bina, Su & Qaydalar Qabaqcadan Dizayn Edilir"]
    PREP -->|"Otağı Aç & 6-Simvollu Kod Paylaş"| ROOM["02. ÇOXOYUNÇULU OTAQ (ONLINE ROOM CODE)\n+ Solo/Münsif Demo Girişi (No Login Wall)"]

    ROOM --> COURTYARD["03. TAVERNA ÇÖL HƏYƏTİ (LOBBY)\nOyunçular Çöldə Doğulur · Mühafizəçi İçəri Yönləndirir\nQaçış Cəhdi → Dəlik Yaratığı (4 Mərhələ + 4.5s Kütləvi Stun!)"]
    COURTYARD -->|"Hamı İçəri Girir (və ya Atılır)"| TAVERN_IN["04. TAVERNA İÇƏRİSİ & QAPI BAĞLANIR\nHündür DM Kürsüsü · İmplər/Cücələr Stulları Düzür\nOrtada YALNIZ 1 Fokuslu Stol (Seçilmiş Moda Uyğun)"]

    TAVERN_IN --> M1["MOD 1: Oturmuş Masaüstü\nKartlar (və ya Vərəq) + 3D Zər"]
    TAVERN_IN --> M2["MOD 2: 3D Taktiki Diorama Stolu\nMapBlueprintV1 Maket + Fiqurlar + Fog"]
    TAVERN_IN --> M3["MOD 3: 3D Canlı Dünya\nStoldakı Portaldan 1:1 Dünyaya Dalış"]

    subgraph AI_LAYER["AI Genişləndirmə Qatı (Plug-in Architecture)"]
        AI_MAP["AI #1: Xəritə Arxitektoru (LLM)\nPrompt -> Kitabxana ID-ləri ilə MapBlueprintV1 JSON"]
        AI_3D["AI #2: 3D Model (Meshy AI)\nHazır & Yeni .glb Asset Pipeline"]
        AI_IMG["AI #3: Şəkil & Tekstura AI\nKart Artı · Divar/Döşəmə Teksturaları"]
    end

    AI_LAYER -.-> PREP
    AI_LAYER -.-> M2
    AI_LAYER -.-> M3
```

### 1.1. Tanıtım vs Real Oyun Fərqi (Mod Kilidləmə Qaydası)
- **Tanıtım Səhifəsi (Landing):** 3D Tavernada **3 stolun hamısı** eyni anda görünür ki, oyunçu/münsif 3 modu müqayisə edə bilsin.
- **Real Oyun Otağı (Mode-Locked Room):** Oyun ortasında mod dəyişmək **qadağandır** (kamera, fizika və sinxron baqlarını sıfırlamaq üçün).
  - DM əvvəlcə öz **Şəxsi Redaktə Sahəsində (Private Prep)** oyunu qurur: 3 moddan birini seçib kilidləyir, istəsə xəritəni/binaları qabaqcadan dizayn edir.
  - Hazır olanda **"Otağı Publik Aç / Kod Yarat"** düyməsini basır → 6 simvollu kod yaranır və oyunçular onlayn qoşula bilir.
  - DM otağın içində sərbəst hərəkət edə və öz **hündür, bəzəkli DM Kürsüsündə** oyunçuları qarşılaya bilir.

### 1.2. Çöl Həyət, Mühafizəçi & 4-Mərhələli "Dəlik Yaratığı" Məntiqi (Courtyard Lobby)
Oyunçular otaq kodu ilə qoşulanda birbaşa masada yox, **Tavernanın çöl həyətində** doğulur. Qapının yanında **Mühafizəçi** onları içəri — DM-in yanına yönləndirir. Əgər oyunçu qapıdan girməyib həyət sərhədindən kənara qaçmağa çalışsa, tavernanın böyründəki qaranlıq dəlikdən çıxan yaratıq qolu/dirəyi (`CourtyardHoleCreature`) **4 mərhələli state machine** işlədir:

| Mərhələ | Şərt | Nə Baş Verir? |
| :---: | :--- | :--- |
| **1** | 1-ci qaçış cəhdi | Dəlikdən qol/dirək uzanıb oyunçunu tutur, qapının ağzına geri atır. Mühafizəçi gülərək xəbərdarlıq edir. |
| **2** | 2-ci qaçış cəhdi | Qol daha sərt və sürətli çıxıb geri çırpır (*"Son xəbərdarlıq, dəliyin səbri tükənir!"*). |
| **3** | 3-cü qaçış cəhdi | Yaratığın səbri bitir — oyunçunu dəliyin içinə çəkib **öldürür** (*Gizli Nailiyyət: "Dəliyin Qurbanı"*) və 2 saniyəyə qapının ağzında yenidən dirildir. |
| **4** | Ölüb diriləndən sonra **yenə** qaçış cəhdi | Yaratıq artıq gözləmir: **çöldə qalan bütün oyunçuların hamısını birlikdə tutub birbaşa tavernanın içinə atır** və yerə düşənləri **4.5 saniyəlik `STUN` (başgicəllənmə)** vəziyyətinə salır! |

### 1.3. Geniş Taverna Planı (Exact Floorplan), Asassin Cücələr & Modlara Görə Girişlər

#### 1.3.1. Tavernanın Dəqiq Memarlıq Planı (Qapıdan Düz İçəri Baxanda)
- **Tam Ortada Düz Qarşıda:** **Tam düz, bütöv arxa divar** (yuvasız/tağsız) — önünə bizim L-formalı Barmen piştaxtamız (`tavern_bar_counter.glb`), divarın özünə isə şkaflar və içki rəfləri yapışdırılacaq.
  - **Bu Düz Divarın Sağında:** **Mətbəx Girişi** (içki/yemək gətirilən qapı boşluğu).
  - **Bu Düz Divarın Solunda:** **Kiçik WC Qapısı** (tualet girişi).
- **Sağ Divar Boyu (Düz Arxa-Sağ Küncə Qalxan Pilləkən — *Granny 1* tərzi sağ tərəfdə):** Sağ divara yapışıq düz taxta pilləkən 2-ci mərtəbəyə qalxır; yuxarıda çərçivəli qapılarla **çoxlu Taverna Yataq Otaqları** düzülür (oyunçular 3D dünyada otaq tutub orada yata bilir!).
- **Sol Tərəf (Geniş Stol Zalı):** Oyun başlamazdan əvvəl burada **3 əsas stol** düzülür. DM bir modu seçib başladanda **Asassin Cücələr tüstü ilə işınlanıb** ortada DM-in xüsusi oturacağının qarşısına oyunçu sayına (6+ nəfərə qədər!) uyğun **böyük dinamik masanı** qoyub düzürlər!

#### 1.3.2. Hər Mod Üçün Ayrı & Təkrarsız Giriş Məntiqi
- **Münsiflər / İlk Hekayə Girişi (Story Intro):** Çöl həyətdən giriş — Mühafizəçi + 4-mərhələli Dəlik Yaratığı (`4.5 san` kütləvi stun!) → qapı bağlanır → 2-də 1 Tutorial.
- **Mod 1 (Səsli D&D — Kartlar & Vərəq):** **Birbaşa Stolda Sabit Başlanğıc.** Oyunçular vaxt itirmədən birbaşa DM-in qarşısında masada yerləşir, üz-üzə oturub səsli D&D oynayır (oyunçu artdıqca Asassin Cücələr masanı böyüdür).
- **Mod 2 (Ətraflı 3D Miniatür Masaüstü — "Kolleksiya Qutusundan Oyanış"):** Oyunçular əvvəlcə məxmər astarlı taxta **Fiqur Qutusunun içində kiçik boyalı fiqur** kimi açılır → DM qutunun qapağını qaldırır, Asassin Cücələr fiqurları *takk-takk* ortadakı 3D maketə düzür və kamera oyunçuların üz-üzə oturduğu masaya keçir!
- **Mod 3 / Hibrid Dünya (Sərbəst Taverna Xaosu → Stol Başına Yığış & İşınlan):** Oyunçular tavernada **tam sərbəst** başlayır (istəsə çöldən girir, istəsə 2-ci mərtəbə yataq otaqlarından çıxır, tavernanı dağıda, stul ata, Cücə Barmenə ilişə bilir!). Hazır olmaq üçün ortadakı interaktiv xəritə stolunun başına yığışıb otururlar → DM başlatdıqda xəritə parlayıb hamını **1:1 3D Canlı Dünyaya işınlayır**!

### 1.4. Mod 2 Üçün Çox Ətraflı Dizayn (Üz-Üzə Oturmuş 3D Miniatür Masaüstü)
Mod 2-də oyunçular Tavernada masanın ətrafında **bir-birini canlı görərək** (gülümsəmə, şok ifadəsi, əl uzadıb fiqur köçürmə!) ortadakı canlı miniatür taxtada oynayırlar:
- **Eyni Xəritə Mühərriki (`MapBlueprintV1` → `0.08×` Oyma Taxta Maket):** Dağlar, buxarlı isti bulaqlar, mərtəbə-mərtəbə gizlənən kod binaları, aşırılan miniatür stollar birbaşa masanın ortasında canlanır.
- **Canlı Masaüstü Fiqurlar (`public/concept-3d/miniatures/`):** Hər sinif, Gnome/Cücə, Cücə Barmen və düşmən xüsusi dairəvi palıd-dəmir altlıqlı 3D fiqurdur (HP halqası, aktiv növbə parıltısı, `STUN`/`SLEEP`/`POISON` nişanları). Fiquru sürüyəndə digər oyunçular sənin xarakterinin əlini/işıqlı kursunu masa üstündə görür və fiqur *takk* səsi ilə oturur.
- **Dərin Taktiki Alətlər:**
  - **Stolüstü Canlı Duman & Görmə Xətti (`Fog-of-War + LOS`):** Kəşf olunmamış otaqlarda bulud dumanı fırlanır; fiquru sürüyəndə qızılı ölçü lenti (`6m/12m`), hündürlük üstünlüyü (`+2 High Ground`) və aşırılmış obyekt arxasında `+4 Cover` qalxan ikonu çıxır.
  - **Miniatür Atmosfer & Hava Effektləri:** DM tək kliklə təkcə maketin üstündə yağış, qar, gecə fənəri işığı və ya qırmızı döyüş havası yandıra bilir!
  - **DM Kartdan Fiqura & Səsli Zər Qabı:** DM kartı maketə atanda kart parlayıb miniatür fiqura çevrilir; bütün zərlər masanın yanındakı dəri zər qabına atılır və hamı eyni anda nəticəni görür.

### 1.5. İnteraktiv 2-də 1 Tutorial (Əvvəl Oyunçu, Sonra DM → İlk Çoxoyunçulu Otaq)
İlk girişdə istifadəçini (və OpenGame münsiflərini!) uzun mətnlə yormaq əvəzinə **2–3 dəqiqəlik oynanıla bilən, tək kliklə `Keç / Skip` edilə bilən Canlı Tutorial** qarşılayır:
1. **Bölmə A — Oyunçu Gözü ilə (~60 san):** Hazır 2-ci mərtəbə taverna otağında **Gecə Oğrusu** mini-səhnəsi açılır. Oyunçu çarpayıda yatır → *"Yuxuda Səs Eşitmə"* pasiv bacarığı işə düşür → 3D zər atır → oyanıb bacarıq kartını sınayır və ya stulu qaldırıb oğruya atır / stolu qalxan kimi aşırır.
2. **Bölmə B — DM Gözü ilə (~60 san):** Kamera yuxarı qalxır və istifadəçi **DM Taxtına** keçir! Öz əli ilə 3D Map Studio-da 1 bina bloku / isti bulaq qoyur, `Card-to-3D` ilə 1 NPC spavn edir, **`⏪ Zamanı Geri Al`** düyməsini yoxlayır.
3. **Bölmə C — İlk Çoxoyunçulu Otağı Yarat (~30 san):** Tutorial istifadəçiyə kampaniya ayarlarını (`Kilidli Avtomatik` vs `Sərbəst DM`, 3 Modun fərqi) qısaca tanıdır və birlikdə **ilk real otaq kodunu** yaratmaqla onu birbaşa əsas oyuna buraxır!

---

## 2. Dəyişməz Oyun İnvaryantları (Core Rules)

### 2.1. Bacarıq Kartları vs İnventar Ayrımı (Artıq Tətbiq Edilib)
Bu qayda bütün modullarda **qəti şəkildə qorunmalıdır**:

| Bölmə | Data Sahəsi | Nələr Daxildir? | Qəti Qadağalar |
| :--- | :--- | :--- | :--- |
| **Əldə Tutulan 3D Kart Dəstəsi** | `character.skillCards` | **Yalnız saf bacarıqlar və özəlliklər:** `ACTIVE_ABILITY`, `PASSIVE_TRAIT`, `REACTION_SKILL` (hazırda 20 ədəd, 7 kartlı dairəvi 3D yelpik). | Silahlar, xarakterlər, möhürlü artefaktlar, əşyalar və kağız ipucları **heç vaxt** buraya düşməməlidir. |
| **İnventar** | `character.inventoryCards` | Silahlar (`WEAPON`), Möhürlü Artefaktlar (`SEALED_ARTIFACT`), İpucu Sənədləri (`PAPER`), iksirlər və avadanlıqlar. | 3D əl kartlarına qarışmır; silahı bağlayanda 3D fiqurun əlinə taxılır, artefakt açılanda `Sanity` əks-təsiri verir. |

### 2.2. Stat Hesablama Düsturu (`src/engine/rulesEngine.ts`)
```text
FinalStat = (Base + AllocatedPoints + FlatModifiers) × (1 + PercentModifiers / 100)
```
Modifier-lər 3 mənbədən avtomatik toplanır:
1. Açılmış **Bacarıq Ağacı** (`unlockedNodeIds`)
2. Aktivləşdirilmiş **Bacarıq Kartları** (`skillCards` → `isBound === true`)
3. Taxılmış **Silahlar** və Möhürü Açılmış **Artefaktlar** (`inventoryCards`)

### 2.3. Xarakter Stili, Modulyar Paltar/Aksesuar Sistemi & "Mırt" (Viral Komediya) Mexanikaları
- **3D Xarakter Stili — Stilize İfadəli Masaüstü Fiqur & Oynanıla Bilən "Gnome / Cücə" Arxetipi (*Lethal Company / REPO / Gnome* dost-komediya enerjisi):**
  - Realistik insan modelləri əvəzinə **< 2,500 üçbucaqlı, ifadəli, modulyar soketli stilize xarakterlər** seçilir. Həm standart macəraçı boyu, həm də **oynanıla bilən kiçik Gnome / Cücə bədən tipi** (`bodyScale: 'GNOME' | 'HERO' | 'TALL'`) mövcud olur: iri yırğalanan uclu papaq, topal-şirin qaçış yerişi, masa üstünə çıxmaq üçün stula tullanmaq və öz boyundan 2 qat böyük pivə parçı/stul daşımaq!
- **Özəlləşdirmə Soketləri (`CharacterAppearanceV1`):**
  - **Bədən Tipi (`bodyType`):** `GNOME` (cücə boy, iri papaq, şirin yırğalanan yeriş), `HERO` (standart), `BRUTE` (enlikürək).
  - **Üz & Reaktiv İfadə:** Göz/qaş/iri cücə saqqalı tərzi + canlı reaksiya teksturası (`NORMAL`, `SHOCKED`, `SLEEPING ZZZ`, `STUNNED X_X`, `SMUG`, `ANGRY`).
  - **Başlıq (`headSocket`):** İri yırğalanan **Gnome/Cücə Uclu Papağı**, Sehrbaz papağı, Cəngavər dəbilqəsi, Oğru kapüşonu, Qoblin qulağı + **mırt əşyalar:** *Dəmir Qazan, Pivə Vedrəsi, Kiçik Qızıl Tac*.
  - **Paltar & Pelerin (`torsoSocket` / `backSocket`):** Rəng palitrası dəyişən plaş, zireh, mantiya və yellənən pelerin.
  - **Əl Aksesuarı (`handSocket`):** İnventardan bağlanan silahlar (qılınc, əsa, ay yayı) və ya mırt əşyalar (*taxta çömçə, pivə parçı*).
- **Sinifə Görə Avtomatik Xarakter Görünüşü (`Class Visual Presets`):** Oyunçu seçdiyi sinifə (məs. *Sehrbaz, Cəngavər, Kölgə Oğrusu, Cücə/Gnome*) uyğun hazır geyim, papaq və əl silahı dəsti alır, sonra istədiyi hissəni dəyişdirir.
- **Oyunu Viral & "Mırt" Edən 6 Əyləncə Mexanikası:**
  1. **Taverna Cücə Heyəti & Gizli Boss Barmen (Signature Comedy!):** Tavernada kiçik cücə NPC-lər stola içki/stul gətirir, arada oyunçularla məzələnir. **Barmen özü də kiçik cücədir** — bar piştaxtasının arxasından boyu çatmadığı üçün **stulun üstünə hoppanıb** *"Nə lazımdır?"* soruşur. Amma oyunçular ona ilişsə / pivə parçı atsa (`aggro >= 3`), cücə barmen qəfil **nəhəng, qorxunc bir yaratığa çevrilib bütün oyunçuları döyür** (*Gizli Nailiyyət: "Barmenə İlişmə!"*)!
  2. **Səsli Danışanda Ağız/Baş Titrəməsi (`Puppet Lip-Sync` — *REPO / Lethal Company* effekti):** Oyunçu mikrofonla danışanda (və ya yazanda) xarakterin çənəsi və başı səs tezliyinə uyğun gülməli tərpənir — hətta ən ciddi D&D səhnəsində belə canlı dost komediyası yaradır!
  3. **Absurd Geyim Azadlığı:** Qaranlıq əfsanəvi sehrbaz mantiyası geyinib başına **dəmir qazan** taxmaq — bütün dostlar 3D-də dərhal görür.
  4. **Tavernada Dostyana "Bonk" Davası:** Gözləyərkən oyunçular bir-birinə boş pivə parçı və ya yastıq ata bilir (`0 zərər`, amma gülməli *bonk* səsi + yüngül geri itələmə).
  5. **`Nat 1` (Kritik Uğursuzluq) vs `Nat 20` Komik Animasiyaları:** `Nat 1` düşəndə oyunçu stul atarkən öz ayağına salır və ya pelerini üzünə dolaşır; `Nat 20` düşəndə qızılı slow-motion parıltı + dramatik zərbə!
  6. **DM Gizli "Mırt" Paneli:** DM istədiyi an zarafatla **"Dramatik İldırım Səsi Çal"**, **"Oyunçunu 30 san Cırtdan/Nəhəng Et"**, **"Sərxoş Yeriş Aktivləşdir"** və ya çöl həyətdəki **4-mərhələli Dəlik Yaratığının 4.5s `X_X` ulduzlu Stun uçuşunu** işə sala bilir!

---

## 3. 3D Xəritə Qurucu (Map Studio) — Taban, Binalar və Su Məntiqi

### 3.1. Xəritə Tabanı (Terrain Engine)
Açıq ərazilər (dağ, dərə, yolayrıcı, meşə) üçün:
- **Heightmap Şəbəkəsi:** `64×64` (və ya `96×96`) seqmentli `PlaneGeometry`.
- **Relyef Fırçaları:**
  - `RAISE` (Dağ / təpə qaldır)
  - `LOWER` (Çuxur / çay yatağı / hövzə qaz)
  - `FLATTEN` (Bina tikmək üçün sahəni düzləşdir)
  - `SMOOTH` (Kəskin bucaqları yumşalt)
- **Tekstura Boyama (Splatmap):** 4 əsas yer qatını (məs. *Ot, Torpaq Yol, Daşlıq, Qar/Qum*) dairəvi fırça ilə kəskin sərhədsiz boyamaq.

### 3.2. Kodla Qurulan Modulyar Binalar (Zero-GLB Procedural Buildings)
Binaları ağır `.glb` faylları əvəzinə **kodla yığılan modulyar hissələrdən** qururuq:
- **Tikinti Blokları:** `FLOOR_TILE` (döşəmə), `WALL_SEGMENT` (divar), `WALL_DOOR` (qapılı divar), `WALL_WINDOW` (pəncərəli divar), `PILLAR` (taxta/daş dirək), `STAIRS` (pilləkən), `ROOF_SLOPE` (dam).
- **"Rəngsiz Tik, Sonra Boya" (Whitebox → Texture Paint):**
  1. Oyunçu əvvəlcə sürətlə **rəngsiz / neytral gil (`whitebox`)** rejimində binanın planını və divarlarını çəkir.
  2. Sonra **Material Fırçası** ilə ya bizim hazır prosedural/PBR teksturalarımızdan (*köhnə palıd, tünd qranit, taverna kərpici, suvaq, daş döşəmə*) birini seçir, ya da **öz kompüterindən / AI-dan gələn şəkli** tək kliklə otağa və ya tək divara tətbiq edir.
- **Bina Şablonu (Building Prefab):** Oyunçu qurduğu binanı seçib `Prefab` kimi yadda saxlaya bilir (JSON massiv kimi) — sonradan istənilən xəritəyə tək kliklə bütöv qoyur.
- **Mərtəbə Gizlətmə (Cutaway Visibility):** Yalnız kameranın görməsini asanlaşdırmaq üçün sadə mərtəbə açarı (`Qat 0`, `Qat 1`, `Dam` → gizlət/göstər). Alt otaqda oynayanda üst qat mane olmur.
- **Performans & Bitişik Obyekt Birləşdirməsi (Static Per-Floor Merge):** Bina tikintisi bitdikdə hər mərtəbənin statik divar/döşəmə/tavan hissələri (`mergeGeometries` / `InstancedMesh`) **1 vahid bitişik obyektə** birləşdirilir (500 blok → 1–4 draw call, sabit 60 FPS!). İnteraktiv obyektlər (qapılar, stollar, stullar, çarpayılar, sandıqlar) isə ayrı saxlanır ki, açıla, aşırıla və atıla bilsin.

### 3.3. Hibrid Su Sistemi (Global + Dağ Üstü Hövzələr + Çay/Şəlalə)
Oyunçunun həm ada/dəniz, həm də **dağın zirvəsində isti su hövzəsi** və ya **çay** qura bilməsi üçün 3 müstəqil alət:
1. **Qlobal Su Müstəvisi (Opsional Toggle):** `enabled: boolean`, `levelY: number`. Oyunçu istəsə açar, istəsə söndürər.
2. **Lokal Su Hövzəsi (`WaterBasin`):** İstənilən `(x, y, z)` koordinatında və istənilən hündürlükdə (məsələn, dağın başında qazılmış çuxurda) yerləşdirilən dairəvi/elliptik su səthi:
   - `CLEAR_LAKE` — şəffaf dağ gölü
   - `HOT_SPRING` — firuzəyi-isti parıltı + yuxarı qalxan yüngül buxar hissəcikləri
   - `SWAMP` — bulanıq yaşıl bataqlıq
   - `LAVA` — közərmiş maqma + narıncı point light
3. **Çay & Şəlalə Xətti (`RiverSpline`):** Oyunçunun kliklədiyi 3+ nöqtə boyunca (`CatmullRomCurve3`) relyefə oturan enli su lenti; UV sürüşməsi ilə axar istiqaməti görünür, kəskin enişdə (`slope > 35°`) ağ köpüklü şəlalə effekti işə düşür.

---

## 4. İnteraktiv Sandbox Obyekt Mexanikası (Qalxan, Atma, Sındırma)

DM və ya oyunçunun kitabxanadan xəritəyə qoyduğu 3D obyektlər (böyük stol, stul, çəllək, yeşik, qaya, şamdan) **canlı oyun elementidir**:

### 4.1. Obyekt Fizika & İnteraksiya Profili (`PropInteractionMeta`)
| Xüsusiyyət | Təsvir | Nümunə |
| :--- | :--- | :--- |
| `weightKg` | Obyektin çəkisi (oyunçunun `STR` / `STRIKE` statı ilə yoxlanır) | Pivə parçı: `1 kq`, Stul: `7 kq`, Böyük Palıd Stol: `55 kq` |
| `hp` / `maxHp` | Obyektin dözümlülüyü (`0` olanda parçalanır) | Taxta stul: `12 HP`, Böyük stol: `35 HP`, Daş sütun: `120 HP` |
| `canFlipForCover` | **Qalxan / Sipər rejimi:** Obyekt 90° aşırılır və arxasındakı oyunçuya sipər bonusu verir | Böyük Palıd Stol (`+4 AC / Half-Full Cover`), Dəmir araba |
| `throwable` | **Götür & At:** Hədəfə parabolik trayektoriya ilə atılır; zərər `weightKg` + `STR` əsasında hesablanır | Stul, çəllək, yeşik, qaya, şamdan |
| `elementTag` | **Element Reaksiyaları:** Bacarıq kartları ilə qarşılıqlı təsir | `WOOD_FLAMMABLE` (Alovda yanır), `OIL_EXPLOSIVE` (Partlayır), `METAL_CONDUCTIVE` (Şimşək ötürür) |
| `surfaceMountable` | Üstünə başqa kiçik obyekt qoyula bilər (Raycasting snap) | Stolun üstünə şamdan, xəritə, pivə parçı oturur |

### 4.2. Performans Prinsipi (Lightweight Turn-Based Physics)
- Obyektlər normalda **statikdir** (daimi ağır physics engine yükü yoxdur).
- Yalnız oyunçu **Aşır (Qalxan Et)**, **Götür-At** və ya **Vur/Sındır** əmri verdikdə qısa parabolik/dönmə animasiyası işə düşür, zərbə nöqtəsində toqquşma + zərər hesablanır və obyekt yeni yerində (və ya qırıntı halında) sabitləşir.

---

## 5. Mod 3 Canlı Dünya Sistemləri (Card-to-3D, AI Səhnə Xoreoqrafiyası, Yuxu/Enerji & Fizika-Bacarıq Əlaqəsi)

Mod 3-də dünya sadəcə dekorasiya deyil — **canlı simulyasiyadır**. Hər addım, səs, yuxu qərarı və pasiv bacarıq fiziki dünyaya birbaşa təsir edir.

### 5.1. DM "Kartdan-3D-yə" Anlıq Spavn Sistemi (Card-to-3D Summoning)
DM açıq xəritədə menyu axtarmadan əlindəki **DM Çağırış Kartları** (NPC, Düşmən, Tələ, Hadisə) ilə dünyanı anlıq idarə edir:
- **Sürüyüb Atma:** DM məsələn *"Kölgə Oğrusu"* kartını xəritədə pəncərə kənarına və ya qaranlıq küncə atır → kart havada rünik dairəyə çevrilir və yerində animasiyalı **3D NPC/Düşmən** (statları, gizlilik dəyəri və AI davranışı hazır halda) yaranır.
- **Gizli Spavn (`stealthSpawn: true`):** DM istəsə kartı yalnız özü görən rejimdə atır; oyunçular həmin NPC-ni yalnız görmə bucağına düşəndə və ya bir **duyğu bacarığı** (eşitmə, titrəyiş hissi, cadu hissi) işə düşəndə aşkarlayırlar.

### 5.2. AI ilə Qabaqcadan Hazırlanan Səhnə & Animasiya Xoreoqrafiyası (`SceneScriptV1`)
DM hekayəni əvvəlcədən hazırlayanda (Private Prep Studio) adi mətnlə yazır, **AI Səhnə Rejissoru** bunu dərhal icra olunan animasiya və hərəkət ardıcıllığına (`SceneScriptV1`) çevirir:
- **Nümunə Ssenari (Gecə Meyxanada Oğru):**
  1. **Şərt (`TRIGGER`):** `Saat 02:00` və otaqda ən azı 1 oyunçu yatır (`SLEEPING`).
  2. **Spavn (`SPAWN_CARD`):** `night_thief` kartı 2-ci mərtəbə pəncərəsində gizli spavn olur.
  3. **Hərəkət 1 (`OPEN_WINDOW`):** Pəncərəni açır → dünyaya **Səs Dalğası** yayılır (`radius: 6m`, `noiseDC: 14`).
  4. **Hərəkət 2 (`SNEAK_PATH`):** Əyilərək addım-addım sandığa yeriyir → hər 2 metrdə **Addım Səsi** yayılır (`radius: 4m`, `noiseDC: 16`).
  5. **Hərəkət 3 (`PICK_LOCK`):** Sandığın qıfılını açır (NPC gizlicə zər atır; uğursuz olsa `12m` radiuslu bərk metal *çınqıltı* çıxır!).
  6. **Reaksiya Budağı (`BRANCH`):** Əgər kimsə oyanarsa və ya görsə → `SURPRISED (0.8s)` → pəncərəyə `RUN_FLEE` (və ya küncə sıxılıbsa `ENTER_COMBAT`).
- **Standart Modulyar Animasiya Kitabxanası:** Bütün NPC-lər eyni əsas hərəkət paketini paylaşır (`IDLE`, `SNEAK_WALK`, `OPEN_WINDOW`, `PICK_LOCK`, `STEAL_ITEM`, `RUN_FLEE`, `ATTACK`, `SURPRISED`, `SLEEPING`) — buna görə istənilən DM ssenarisi əlavə animasiya çəkmədən canlı oynanır.
- **DM Canlı İdarəetmə:** DM istənilən saniyə ssenarini `Play / Pause / İndi Başlat / Marşrutu Dəyiş` ilə ələ ala bilir.

### 5.3. Yuxu, Enerji (Yorğunluq) & Kəsilə Bilən Gecə-Gündüz Dövrü
Gecə düşəndə hər oyunçu **müstəqil seçim** edir:

| Seçim | Fiziki Vəziyyət | Üstünlük | Risk / Cərimə |
| :--- | :--- | :--- | :--- |
| **Yat & Dincəl (`SLEEPING`)** | Çarpayıda uzanır, ekran yüngül yuxu effekti alır | Səhər **Enerji + HP + Bacarıq dolumu 100%** olur | Normal Görmə `0m`, normal Eşitmə `-6` cərimə (ağır yuxu) |
| **Oyaq Qal / Keşik Çək (`AWAKE_WATCH`)** | Otaqda ayıq qalır | Görmə & Eşitmə **100%**, oğrunu dərhal görür/eşidir | Səhər **Yorğunluq (`Fatigue`)**: `-35%` Enerji, təşəbbüs və fiziki zərlərə `-2`, yavaş qaçış |

- **Ağıllı Gecə Keçidi (Interruptible Night-to-Day Skip):** DM *"Gecəni Gündüz Et"* basanda vaxt axmağa başlayır (`00:00 → 07:00`). Əgər `02:00`-da `SceneScriptV1` (Oğru) planlaşdırılıbsa, vaxt axını gizlicə o ana dayanır:
  - Heç kim oyanmasa və hiss etməsə → oğru əşyanı götürüb gedir, səhər `07:00`-da oyunçular açıq pəncərə və boş sandıqla oyanır!
  - Kimsə oyaqdırsa **və ya** pasiv bacarığı sayəsində yuxuda səs eşidib oyanarsa → gecə keçidi kəsilir və oyun dərhal `02:00` anında canlı qarşılaşmaya keçir!

### 5.4. Bacarıqların & Özəlliklərin Dünya Fizikasına Birbaşa Təsiri (`WorldStimulusEvent`)
Bacarıq kartları sadəcə `+2` rəqəm deyil — **3D dünyanın fiziki qaydalarını dəyişən hook-lardır**:
- Dünyadakı hər fiziki hadisə bir **Stimul Dalğası** yayır: `SOUND` (səs), `LIGHT` (işıq/kölgə), `VIBRATION` (yer titrəyişi), `ARCANE_AURA` (cadu izi).
- Oyunçunun pasiv özəllikləri bu dalğaları birbaşa filtrləyir:
  - **`Yuxuda Səs Eşitmə (Light Sleeper)`:** `SLEEPING` cəriməsini ləğv edir (`ignoreSleepHearingPenalty: true`, eşitmə radiusu `×1.5`). Oyunçu **yatsa və dincəlsə belə**, oğrunun pəncərə/addım səsi çarpayıya çatan kimi sistem avtomatik **Duyğu Zəri** işə salır!
  - **`Gecə Görməsi (Darkvision)`:** Yalnız həmin oyunçunun kamerasında qaranlıq otağı gümüşü konturlarla işıqlandırır (digər oyunçular zülmət qaranlıq görür).
  - **`Yer Titrəyişi Hissi (Tremorsense)`:** Divar arxasından yaxınlaşan ağır addımları yerdə parlayan dalğa halqaları kimi göstərir.
  - **`Ağır Qaldıran (Heavy Lifter)`:** Obyekt fizikasındakı `maxLiftWeightKg` həddini 2 qat artırır — başqalarının yalnız aşırtdığı `55 kq` stolu qaldırıb ata bilir.

### 5.5. Kontekstual 3D Zər Zənciri (Hər Dramatik Hərəkətə Uyğun Zər)
Hər kritik detal avtomatik olaraq **uyğun stat + özəllik + 3D zər** ilə həll olunur:
1. **Yuxuda Oğrunu Eşitmək:** `d20 + PERCEPTION + Light Sleeper` vs `Oğrunun STEALTH zəri`
2. **Özünü Yuxulu Kimi Göstərib Pusqu Qurmaq:** `d20 + DECEPTION` vs `Oğrunun INSIGHT zəri`
3. **Çarpayıdan Sıçrayıb Oğrunu Tutmaq (Sürpriz Üstünlüklü):** `d20 (Advantage) + STRIKE/ATHLETICS` vs `Oğrunun AGILITY zəri`
4. **Qaçan Oğruya Stul Atmaq:** `d20 + STRIKE` vs `Hədəf AC` → fiziki parabola + `Stul HP` zərbəsi!

```ts
export interface WorldStimulusEvent {
  id: string;
  kind: 'SOUND' | 'LIGHT' | 'VIBRATION' | 'ARCANE_AURA';
  sourceEntityId: string;
  position: [number, number, number];
  radiusMeters: number;
  dc: number; // Məs: Pəncərə səsi DC 14, qıfıl çınqıltısı DC 10
  tag: 'FOOTSTEP' | 'OPEN_WINDOW' | 'LOCKPICK' | 'GLASS_BREAK' | 'SPELL_CAST';
}

export interface SceneScriptV1 {
  id: string;
  title: { en: string; az: string };
  trigger: {
    timeOfDay?: 'NIGHT' | 'DAWN' | 'DAY' | 'DUSK';
    hour?: number; // məs: 2 (gecə 02:00)
    requireSleepingParty?: boolean;
  };
  steps: Array<
    | { type: 'SPAWN_CARD'; cardId: string; markerId: string; stealthSpawn: boolean }
    | { type: 'MOVE_PATH'; entityRef: string; targetMarkerId: string; anim: 'SNEAK_WALK' | 'RUN_FLEE' | 'WALK'; emitNoiseEveryMeters?: number }
    | { type: 'ANIM_ACTION'; entityRef: string; anim: 'OPEN_WINDOW' | 'PICK_LOCK' | 'STEAL_ITEM' | 'ATTACK'; stimulus?: Omit<WorldStimulusEvent, 'id' | 'sourceEntityId' | 'position'> }
    | { type: 'BRANCH_IF_DETECTED'; onDetectedAnim: 'RUN_FLEE' | 'ENTER_COMBAT' | 'SURRENDER'; fleeMarkerId?: string }
  >;
}
```

### 5.6. DM Kampaniya Ayarları, Zamanı Geri Alma (Time Rewind) & Səsli Hekayə İdarəsi
DM kampaniyanı qurarkən sistemin nə qədər sərt və ya sərbəst işləyəcəyini tək bir ayarla seçir (`CampaignControlConfig`):

| Kampaniya Rejimi | Stat & Bacarıq Vəziyyəti | Zər Sistemi Necə İşləyir? |
| :--- | :--- | :--- |
| **`STRICT_AUTO_RULES` (Kilidli & Avtomatik)** | Oyunçular statları başlanğıcda təyin edir və **kilidlənir** (oyun ortasında dəyişmir). | Hər atraksion, səs dalğası və bacarıq **avtomatik** olaraq uyğun stat + 3D zər tələb edir. |
| **`FLEXIBLE_DM_DIRECTED` (Sərbəst & DM İdarəli)** | Statlar **kilidlənmir** — aktiv istifadə olunur, DM və ya qaydalar əsasında çevik tənzimlənir. | Avtomatik zər məcburi deyil: DM hekayəni **səsli** danışır, istəyəndə özü gizli/açıq zər atır və ya tək kliklə oyunçuya **"Zər At (`Request Roll: PERCEPTION DC 14`)"** göndərir. |

- **DM Aktiv Müdaxiləsi (`dmActiveControl`):** Kampaniya ayarlarına görə DM istənilən NPC-nin (məsələn oğrunun və ya mühafizəçinin) idarəsini birbaşa ələ ala, onun yerinə hərəkət edə/danışa və ya oyunçunun vəziyyətinə (HP, Stun, yuxudan oyanma) anlıq müdaxilə edə bilir.
- **Zamanı Geri Alma (`⏪ SceneSnapshotHistory`):** Bütün dünya vəziyyəti (fiqur/NPC koordinatları, obyektlərin sınıb-sınmaması, HP/Enerji, saat) yüngül JSON olduğu üçün sistem hər kritik hadisədə avtomatik **Checkpoint** saxlayır (`~15 KB`). Səhv klik, qəfil xaos və ya DM-in səsli hekayədə səhnəni başqa cür oynatmaq istəyi olduqda DM tək kliklə **Zamanı Geri Alır** — sınmış stul bərpa olunur, oğru pəncərəyə qayıdır və səhnə yenidən oynanır!

```ts
export interface CampaignControlConfig {
  ruleStrictness: 'STRICT_AUTO_RULES' | 'FLEXIBLE_DM_DIRECTED';
  lockPlayerStatsAfterSetup: boolean; // true -> kilidli, false -> aktiv/çevik
  autoBindActionsToDice: boolean; // true -> hər hərəkət avtomatik zər açır
  allowDmNpcPossession: boolean; // DM istənilən NPC-ni canlı idarə edə bilər
  allowTimeRewind: boolean; // DM Checkpoint-lərlə zamanı geri qaytara bilər
  voiceFirstStoryMode: boolean; // Səsli hekayə & DM "Oyunçuya Zər Göndər" paneli
}
```

---

## 6. Vahid Xəritə JSON Sxemi (`MapBlueprintV1`)

Həm əl ilə qurulan xəritələr, həm yadda saxlama/paylaşma, həm də **AI Xəritə Arxitektorunun çıxışı** bu tək sxemdən istifadə edəcək:

```ts
export interface MapBlueprintV1 {
  version: 1;
  id: string;
  name: { en: string; az: string };
  gridSize: { cols: number; rows: number; tileMeters: number };

  // 1. Relyef Tabanı (Açıq dünya üçün; düz xəritədə boş ola bilər)
  terrain: {
    enabled: boolean;
    resolution: number; // məs: 64
    heights: number[]; // length = resolution * resolution
    splatWeights?: number[]; // RGBA: grass, dirt, stone, snow
  };

  // 2. Kodla Qurulan Modulyar Binalar (Whitebox + Custom/Auto Tekstura)
  buildingBlocks: Array<{
    id: string;
    kind: 'FLOOR' | 'WALL' | 'WALL_DOOR' | 'WALL_WINDOW' | 'PILLAR' | 'STAIRS' | 'ROOF';
    floorLevel: number; // -1, 0, 1, 2 (Mərtəbə gizlətmə üçün)
    gx: number;
    gz: number;
    rotY: number; // 0, 90, 180, 270
    materialId: string; // 'whitebox' | 'oak-plank' | 'tavern-brick' | 'slate-stone' | customTextureId
  }>;

  // 3. Hibrid Su Sistemi
  water: {
    globalOcean: { enabled: boolean; levelY: number; kind: 'OCEAN' | 'SWAMP' | 'LAVA' };
    basins: Array<{
      id: string;
      x: number;
      y: number; // İstənilən hündürlük (məs. dağın üstü!)
      z: number;
      radiusX: number;
      radiusZ: number;
      kind: 'CLEAR_LAKE' | 'HOT_SPRING' | 'SWAMP' | 'LAVA';
      steamEnabled?: boolean;
    }>;
    rivers: Array<{
      id: string;
      width: number;
      points: Array<[number, number, number]>; // CatmullRomCurve3 nöqtələri
    }>;
  };

  // 4. Kitabxana 3D Obyektləri (Meshy .glb və ya Prosedural) + İnteraktiv Vəziyyət
  props: Array<{
    id: string;
    assetId: string; // Kitabxanadakı ID (məs: 'tavern-oak-table', 'oil-barrel')
    floorLevel: number;
    position: [number, number, number];
    rotation: [number, number, number];
    scale: number;
    state?: {
      isFlippedCover?: boolean;
      currentHp?: number;
      isBurning?: boolean;
      customMaterialId?: string;
    };
  }>;

  // 5. İstifadəçi / AI tərəfindən yüklənmiş əlavə teksturalar
  customTextures?: Record<string, string>; // textureId -> dataURL və ya URL

  // 6. Atmosfer & İşıqlandırma
  atmosphere: {
    preset: 'TAVERN_WARM' | 'MOONLIT_NIGHT' | 'MISTY_DAWN' | 'HOT_SPRING_DUSK' | 'DUNGEON_TORCH';
    fogDensity: number;
    ambientIntensity: number;
  };
}
```

---

## 7. AI İnteqrasiya Arxitekturası (3 AI Modulu)

Təhlükəsizlik qaydası: Bütün AI API açarları yalnız server-tərəfli `/api/*` proxy marşrutlarında (`process.env`) saxlanılır, frontend-də API açarı görünmür.

### 7.1. AI #1 — Xəritə, Kampaniya & Səhnə Xoreoqrafı (Pulsuz Gemini API → `MapBlueprintV1` + `SceneScriptV1`)
- **Gemini Pulsuz Tier Dəstəyi (`gemini-2.5-flash`):** Server-tərəfli `/api/ai/*` marşrutu ilə DM-ə kampaniya/stat yaratmaqda, xəritə qurmaqda və səhnə yazmaqda kömək edir.
- **Xəritə Qurma:** DM mətnlə yazır: *"Qarlı dağın başında buxarlı isti bulaq, kənarında kiçik taxta koma, içində böyük masa və 2 neft çəlləyi qur."* AI yalnız mövcud Asset Kataloqu (`assetId`) ilə keçərli `MapBlueprintV1` JSON qaytarır.
- **Səhnə Xoreoqrafiyası:** DM hekayə hadisəsi yazır: *"Gecə 02:00-də oğru pəncərədən girib sandığı açsın, kimsə oyansa qaçsın."* AI bunu birbaşa `SceneScriptV1` animasiya və stimul ardıcıllığına çevirir.

### 7.2. AI #2 — 3D Model Generasiyası (Meshy AI `.glb` Pipeline)
- **Hazırda:** İstifadəçi Meshy AI-dan çıxardığı `.glb` modelləri `/public/models/` qovluğuna yerləşdirir və `src/data/meshyAssetCatalog.ts` faylındakı uyğun `assetId`-yə bağlanır.
- **Gələcək Canlı Bağlantı (`/api/meshy/*`):** Oyun içindən mətn/şəkil → Meshy Task API → `.glb` yüklənib birbaşa Kitabxanaya yeni `Prop` kimi əlavə olunur.
- **Texniki Standart (Vacib — OpenGame `< 50 MB` & `45+ FPS` üçün):**
  - Format: `.glb` (embedded textures, WebP/JPEG sıxılmış, max `1024×1024` tekstura)
  - Poliqon: Mebel/prop üçün **3,000 – 12,000 üçbucaq**, hero model üçün max **20,000**
  - Pivot nöqtəsi: Obyektin **alt mərkəzi (`Y = 0`)** (döşəməyə və masa üstünə dəqiq oturması üçün)
  - Model ölçüsü: Hər `.glb` idealda **`0.5 MB – 2.5 MB`** arası

### 7.3. AI #3 — Şəkil & Tekstura Generasiyası (`/api/image/*`)
- **İstifadə yerləri:**
  1. Yeni bacarıq kartları üçün fərdi illüstrasiya (`512×360`)
  2. Kodla qurulan binalar üçün təkrarlanan (`seamless/tileable`) divar/döşəmə teksturaları (`512×512`)
  3. 1-ci stol üçün top-down perqament xəritələr

### 7.4. 3D Asset Hazırlama Üçün Ən Səmərəli İş Axını (Image-First → Meshy Image-to-3D)
Kor-koranə `Text-to-3D` ilə Meshy krediti yandırmaq əvəzinə bütün modellərdə **vahid sənət stili** üçün bu 3 addımlı pipeline tətbiq olunur:
1. **Vahid Stil Promptu (Style Bible):** Bütün Taverna və xəritə obyektləri eyni prompt bazası ilə yaradılır (*"stylized dark fantasy tabletop game prop, hand-painted PBR wood & aged brass, centered 3/4 view, isolated on flat neutral grey background, no floor clutter"*).
2. **Gemini-də Şəkil Yarat & Gözlə Təsdiqlə:** Əvvəl şəklə baxılır, bəyənilməyən detal saniyələr içində düzəldilir (sıfır Meshy krediti xərci).
3. **Yalnız Seçilən Şəkli Meshy `Image-to-3D`-yə Göndər:** Həm 3 qat daha təmiz geometriya çıxır, həm də bütün Taverna modelləri bir-birinə stil baxımından 100% uyğun olur. (Antigravity + Meshy API avtomatlaşdırması isə əsas 10–15 model oturduqdan sonra əlavə obyektlər üçün qoşulur.)

---

## 8. Meshy AI 3D Taverna Asset Siyahısı (İstifadəçinin Hazırlayacağı Modellər)

> **Konsept Şəkillər Deposu:** Bütün təsdiqlənmiş 2D→3D konsept şəkilləri və vahid stil şablonu [`/public/concept-3d/README.md`](../public/concept-3d/README.md) qovluğunda (`tavern/`, `drinks/`, `props/`, `miniatures/`) toplanır.

Taverna **oyunun başladıcı ekranı (Hub)** olacağı üçün əsas görsel keyfiyyəti bu modellər yaradacaq. **Vacib arxitektura qaydası:** Bütün tavernanı tək 1 ədəd Meshy `.glb` kimi çıxarmaq OLMAZ (əriyən qapılar, bulanıq divar teksturası, gizlədilə bilməyən 2-ci mərtəbə və qırıq kolliziya yaradır). Əvəzində **Hibrid Taverna** qurulur: divarlar, döşəmə, 2-ci mərtəbə eyvanı, pilləkən və yataq otaqları kodla + kəskin PBR tekstura ilə (və mərtəbə üzrə bitişik merge edilərək), qəhrəman mebel və xarakterlər isə aşağıdakı Meshy `.glb` modelləri ilə yerləşdirilir:

| Prioritet | Fayl Adı (`/public/models/...`) | Təyinat | İnteraktiv Profil (Xəritədə də işlənir!) |
| :---: | :--- | :--- | :--- |
| **P0** | `tavern_table_round.glb` *(🖼️ Konsept hazır)* | 1-ci, 2-ci, 3-cü dairəvi stollar | `55 kg`, `35 HP`, **Qalxan kimi aşırılır** |
| **P0** | `tavern_table_long.glb` *(🖼️ Konsept hazır)* | Uzun ziyafət / Mod 2 diorama stolu | `85 kg`, `55 HP`, **Tam Sipər / Maket Stolu** |
| **P0** | `tavern_chair.glb` | Stol ətrafı oturacaqlar (İmplərin gətirdiyi stul) | `7 kg`, `12 HP`, **Götürülüb atılır** |
| **P0** | `tavern_dm_throne.glb` | DM üçün hündür, bəzəkli kürsü / stol | DM Lobby & Sessiya Taxtı |
| **P0** | `tavern_door_heavy.glb` | Giriş qapısı (açılıb-bağlanan əsas qapı) | Lobby Lock-In Animasiyası |
| **P0** | `tavern_bar_counter.glb` *(🖼️ Konsept hazır)* | L-formalı arxa bar piştaxtası + rəf | `140 kg`, **Tam Sipər (Cover)** |
| **P0** | `tavern_fireplace.glb` | Kamin (içinə 3D alov + işıq kodla qoşulacaq) | Dekor + İşıq mənbəyi |
| **P1** | `tavern_bed.glb` | 2-ci mərtəbə yataq otaqları & Gecə Yuxu/Oğru səhnəsi | Yat / Dincəl & Oyanma nöqtəsi |
| **P1** | `tavern_imp_helper.glb` | Kiçik imp / cücə (oyunçulara stul düzən) | Lobby animasiyalı köməkçi |
| **P1** | `tavern_guard_npc.glb` | Çöl həyət mühafizəçisi | Oyunçuları qapıdan içəri yönləndirir |
| **P1** | `wooden_barrel.glb` | Çəllək (həm taverna, həm xəritə üçün) | `25 kg`, `15 HP`, **Atılır / Yanır-Partlayır** |
| **P1** | `wooden_crate.glb` | Taxta yeşik (həm dekor, həm sipər) | `18 kg`, `18 HP`, **Üstünə çıxılır / Atılır** |
| **P1** | `ale_tankard.glb` | Masa üstü pivə parçı | `1 kg`, **Atılır**, masa üstünə oturur |
| **P1** | `brass_candlestick.glb` | Şamdan (alov hissəciyi kodla qoşulur) | `2 kg`, **Atılır / Alovlandırır** |
| **P1** | `wall_torch.glb` | Divar məşəli (binalar və zindanlar üçün) | İşıq mənbəyi |
| **P2** | `hanging_chandelier.glb` | Taverna tavan çilçırağı | Atmosferik işıq |
| **P2** | `wooden_chest.glb` | Xəzinə sandığı (xəritə mükafatları & oğru ssenarisi) | Açılır / Kilid qırılır / İnventara əşya verir |
| **P2** | `pine_tree_stylized.glb` | Açıq xəritə üçün şam ağacı | Meşə / Gecə Yolu dekoru |
| **P2** | `mossy_boulder.glb` | Dağ & isti bulaq qayası | `90 kg`, Sipər / Relyef dekoru |

> **Qeyd (Dəlik Yaratığı Qolu):** Tavernanın böyründəki dəlikdən çıxıb uzanan qol/dirək prosedural `CatmullRomCurve3` + `TubeGeometry` ilə kodda qurulacaq ki, istənilən məsafədəki oyunçuya elastik uzanıb tuta bilsin!
> **İpucu:** İstifadəçi bu fayllardan hansını hazır edib atsa, kod avtomatik olaraq mövcud prosedural placeholder-i həmin `.glb` ilə əvəz edəcək (`AssetLoader` fallback məntiqi ilə — fayl yoxdursa prosedural obyekt görünür, heç vaxt crash olmur!).

---

## 9. 5 Günlük OpenGame Game Jam #1 Təhvil Planı (13–18 Dekabr)

| Tarix | Mərhələ | Konkret Nəticə |
| :--- | :--- | :--- |
| **13–14 Dek (Şənbə–Bazar)** | **Oyun-Birinci UI + 9-Blok Modulyar Sistem & Real Teksturalar** | Boş tanıtım yazıları yığışdırılır (Büyülü Kartlar & DM Səhifəsi oyun içi alət kimi qalır), 1 tək yüngül WebGL Canvas, 9 ədəd çox-üzlü modulyar blok + real yüngül `.jpg/.webp` teksturalar + `.glb` avtomatik yükləmə slotları hazır olur. |
| **15 Dek (Bazar ertəsi — İnnovasiya Mərkəzi 💻)** | **Meshy `.glb` Sprinti & Taverna Yığılması** | Kompüterdə 8–10 əsas P0 `.glb` modeli (Stollar, Stul, L-Bar, Qapı, Çəllək, Sandıq, Cücə/Qəhrəman, Barmen) `/public/models/` qovluğuna yerləşdirilir və canlı Taverna Hub tamamlanır. |
| **16 Dek (Çərşənbə axşamı)** | **Mod 1 + Mod 2 (3D Fiqurlu Masa) + Mod 3 (Canlı Dünya)** | 3 Modun eyni kampaniya mühərrikində işləməsi, açılan/qırılan pəncərə bloku, DM kartdan-3D summon və Gecə Yolu / Taverna səhnəsi. |
| **17 Dek (Çərşənbə)** | **Münsif Demo Axını + Səs/Atmosfer + 60 FPS Optimizasiya** | 1 kliklə oynanan Hazır Dünya demosu, `⏪ Rewind`, zər/fizika yoxlaması, `< 50 MB` paket və `60 FPS` desktop brauzer testi. |
| **18 Dek (Cümə axşamı)** | **Final Test & Rəsmi Game Jam Təhvili** | Son bug-fix, təmiz Web export və OpenGame Game Jam #1 rəsmi yüklənməsi. |

---

## 10. Yarışmalar, Mükafatlar & Kommersiya Yol Xəritəsi (Brauzer + Steam)

Kod bazamız **React + TypeScript + Three.js** olduğu üçün eyni oyun həm böyük beynəlxalq yarışmalara, həm də **Steam**-ə sıfır yenidən yazma ilə çıxa bilir:
- **Hədəf Yarışmalar & Awards:**
  - **OpenGame Jam #1** (`$100,000` pul mükafatı + Meshy/ElevenLabs/fal.ai partner mükafatları — 18 Dekabr)
  - **Meshy AI — `Z-Axis Awards`** (`$10,000`-a qədər mükafat — **`Game`** və **`Tabletop`** kateqoriyaları Misty Realms üçün ideal uyğundur)
  - **Vibe Jam** (`$40,000–$50,000+` pul mükafatı — AI + Three.js brauzer oyunları) & **Gamedev.js Jam**
- **Brauzer (Desktop-First Web / OpenGame / itch.io):** Maus + klaviatura yönümlü, real oyun ekranı (tanıtım saytı mətnləri yoxdur), 6 simvollu otaq kodu ilə yükləməsiz dərhal giriş.
- **Steam (Windows / macOS / Linux):** Eyni Vite build-i **Tauri** (~10 MB) + **Steamworks SDK** ilə paketlənir → Steam Lobby, Nailiyyətlər (*"Dəliyin Qurbanı"*), **Steam Workshop** (xəritələr, DM güc sistemləri və `SceneScriptV1` kampaniyaları).
- **Viral Satış Modeli (DM Alır — Dostlar Pulsuz Qoşulur):** DM Tam Versiyanı alır, dostları isə brauzerdən və ya Pulsuz Steam Friend Pass-la qoşulur.

---

## 11. 9-Bloklu Çox-Üzlü Modulyar Bina Sistemi & FPS Optimizasiyası ("Gelişmiş Minecraft" Məntiqi)

Kodla yüzlərlə sadə qutunu üst-üstə yığıb prosedural canvas çəkmək əvəzinə (həm ağır olur, həm də süni görünür), **Taverna, Evlər, Qalalar və Bütün 3D Xəritələr** eyni peşəkar **9-Bloklu Modulyar Tikinti Kitabxanası** ilə qurulur:

1. **9 Əsas Modulyar Blok (Həm DM Mausla, Həm AI JSON-la Tikir):**
   - `wall_solid` — Düz divar *(Qırılma üçün gələcəkdə 3 mərhələ: Tam → Çatlamış → Qalıntı)*
   - `wall_window` — Bitişik pəncərə bloku *(3 vəziyyət: **Bağlı** → **Açıq** → **Qırılmış**, oyunçu oradan çölə çıxa bilir!)*
   - `wall_door` — Qapı çərçivəsi + açılan qapı bloku
   - `floor_tile` — Yalnız yer plitəsi
   - `ceiling_tile` — Yalnız tavan plitəsi
   - `floor_ceiling_dual` — **Həm Tavan Həm Yer Plitəsi** *(2-ci mərtəbə üçün: üst üzü döşəmə taxtası, alt üzü tavan tirləri!)*
   - `stair_module` — Hazır pilləkən bloku
   - `railing_fence` — Eyvan məhəccəri / çit bloku
   - `roof_slope` — Krişa / dam yamacı bloku
2. **Hər Üzə Ayrı Real Tekstura (Sıfır Ağır JS Canvas Dövrü!):**
   - Hər blok **çox-materiallı (`6-face` / `inner-outer`)** quruluşdadır: eyni divarın iç üzünə suvaq+taxta, çöl üzünə çay daşı; eyni 2-ci mərtəbə plitəsinin üstünə palıd döşəmə, altına tavan taxtası vurulur.
   - Teksturalar ağır JS kod dövrü ilə yox, **yüngül hazır `512×512` seamless `.webp`/`.jpg` faylları** (`~50–80 KB`) ilə yüklənir — həm 5 qat daha keyfiyyətli görünür, həm də açılışda sıxılmır!
3. **Desktop Brauzer 60 FPS Hilələri & Real Oyun Ekranı:**
   - **Tək Aktiv WebGL Canvas:** Eyni anda ekranda birdən çox 3D canvas işləməz.
   - **Static Geometry Merge + `FrontSide` Culling + Baked AO:** Bitişik bloklar material üzrə tək mesh-ə birləşdirilir, görünməyən arxa üzlər çəkilmir, künclərdə yüngül hazır AO kölgəsi olur.
   - **Oyun-Birinci İnterfeys (Game-First UI):** Artıq tanıtım saytı yazıları yığışdırılır; açılan kimi atmosferik 3D oyun ekranı gəlir, **Büyülü Kartlar & Modulyar DM Səhifəsi** isə birbaşa oyunun Masaüstü / Dəstə paneli kimi saxlanılır.
   - **Taverna Özəlləşdirməsi:** Eyni modulyar blokların tekstura paketini (`Stilize İsti Palıd` ↔ `Daş & Ağır Palıd` ↔ `Qarlı Şimal`) 1 kliklə dəyişməklə bütün Taverna sıfır koordinat xətası ilə yenilənir (`TAVERN_ANCHORS`).

---

## 12. Universal DM Yaradıcılıq Sistemi (`DM Power System Forge` — `PowerSystemBlueprintV1`)

Misty Realms konkret bir anime/roman sistemini sərt şəkildə oyuna yapışdırmaq əvəzinə, **istənilən güc və inkişaf sistemini dəstəkləyən Universal Mühərrik** qurur. Bununla həm oyun tam orijinal və müəllif hüququ baxımından 100% təhlükəsiz qalır, həm də DM-lər öz fantaziyalarını limitsiz şəkildə oyuna gətirə bilirlər.

### 12.1. DM-lərin Öz Oyunlarına Gətirə Biləcəyi Sistem Nümunələri (Hamısı Eyni Mühərrikdə!)
DM kampaniya qurarkən (əllə və ya AI köməyi ilə) aşağıdakı arxetiplərdən birini seçib öz dünyasına uyğun adlandıra bilir:
- **Azalan Pillə / Sekans Sistemi (`9 → 0`):** Cövhər/iksir içmə, **Rol Rezonansı (`0–100%`)**, zehin çatı/çirklənmə (`Strain`) və əks-təsirli möhürlü əşyalar.
- **Aura & Şərt/And Sistemi (Nen ruhunda):** Xüsusi kateqoriyalar, özəl qabiliyyət yaratma və **Şərt/Məhdudiyyət (`Vow / Condition`)** əlavə etdikcə gücün artması mexanikası.
- **Kitab / Qrimuar Sistemi (Grimoire ruhunda):** Səhifə-səhifə açılan yeni sehr kartları, nadirlik/element atributları və xüsusi situasiyada yeni səhifənin (bacarıq kartının) açılması.
- **Klassik D&D / Səviyyə Ağacı (`1 → 20`):** XP, sinif ağacları, stat bonusları və klassik sehr slotları.
- **Tam Sərbəst Homebrew:** DM sıfırdan öz qaydalarını, stat barlarını, resurslarını və hekayəsini yazır (və ya AI-a təsvir edir, AI onu dərhal `PowerSystemBlueprintV1` + `SceneScriptV1` formatına çevirir).

### 12.2. Universal Güc Sistemi Strukturu (`PowerSystemBlueprintV1`)
Hər bir DM-in yaratdığı sistem 5 sadə moduldan ibarət JSON paketidir (paylaşıla bilir, gələcəkdə Steam Workshop-da yayımlana bilir):
1. **İnkişaf İstiqaməti (`ProgressionTrack`):** Artan (`1 → 20`), Azalan (`9 → 0`) və ya Sərbəst Səhifə/Mərhələ açılışı.
2. **Xüsusi Resurs Barları (`CustomMeters`):** DM özü ad və limit seçir (məs. *Mana*, *Aura*, *Zehin Sabitliyi*, *Qan/Stamina*, *Rezonans %*).
3. **Yüksəlmə Şərti (`AdvancementTrigger`):** XP yığmaq, İnventardan xüsusi əşya/iksir işlətmək, DM-dən Rol Rezonansı almaq və ya xüsusi ritual/hadisəni keçmək.
4. **Şərt & Əks-Təsir Məntiqi (`VowAndBacklashRules`):** İstənilən bacarıq kartına və ya artefakta bonus güc qarşılığında məhdudiyyət, riskli zər (`Willpower / Stability`) və ya mənfi yan təsir bağlamaq.
5. **Kart & Hekayə Paketi (`SkillDeck` + `InventoryRelics` + `SceneScriptV1`):** DM-in öz bacarıq kartları (`skillCards` yalnız bacarıqlar üçün, `inventoryCards` əşyalar/kitablar/iksirlər üçün ayrı qalır!) + AI dəstəkli səhnə və hekayə qurucusu.

### 12.3. Hüquqi & Kommersiya Üstünlüyü
- **Rəsmi Oyun (Bizim Təqdim Etdiyimiz):** 100% orijinal, neytral şablonlar (*Klassik Səviyyə*, *Duman Sekansı*, *Aura & And*, *Sirli Kitab*) — heç bir başqa müəllifin ticarət nişanı və ya xüsusi adı oyunun rəsmi məzmununda olmur.
- **DM Yaradıcılığı (UGC / Özəl Otaqlar):** *Tabletop Simulator* və *Foundry VTT* kimi, DM-lər dostları ilə öz yaratdıqları istənilən kainatı, güc sistemini və AI hekayəsini sərbəst şəkildə qura və oynaya bilirlər.


