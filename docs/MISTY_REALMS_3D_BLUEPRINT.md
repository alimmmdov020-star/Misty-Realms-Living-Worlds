# Misty Realms: Living Worlds — 3D Game Jam Master Blueprint

> [!IMPORTANT]
> **Mənbə:** Açıq olan Google AI Studio (`Misty Realms`) söhbətindən çıxarılan 10 bölməlik tam sistem spesifikasiyasının **OpenGame Game Jam #1** (`opengame.io`, son tarix: **19 Dekabr, 11:59 Bakı vaxtı**) üçün 3D brauzer arxitekturasına uyğunlaşdırılmış yol xəritəsi.

---

## 1. Sistem Xəritəsi: Mobil DM Paneldən → 3D Brauzer Oyununa

```mermaid
flowchart LR
    A["Landing Showcase\n(3D Taverna + Büyülü Kartlar)"] --> B["4-Addımlı Kampaniya Sehrbazı\n(Point-Buy 45, Valyuta, İntro)"]
    B --> C["Mode 01: Seated Table 01\n(Buckshot/Liar's Bar POV)"]
    C <--> D["Mode 02: 3D Figurine Table\n(Masaüstü 3D Xəritə & Fiqurlar)"]
    D <--> E["Mode 03: 3D Living World\n(Büyücü Keçidi + Görünməz DM)"]

    subgraph Core["Vahid Misty Realms Core Engine (TypeScript)"]
        F["Dual 3D Dice Engine\n(Cinematic Tray + Skin/GLB)"]
        G["Global vs Campaign Library\n(Draft/Personal/Global + Dedup)"]
        H["Rules & Ability Tree\n(HP ON/OFF + Stacking + Cycle Check)"]
        I["Trigger & Reaction Engine\n(3x20 Streak, Backlash, Recursion=5)"]
        J["Fog of War & Live Sync\n(Solo Judge + Multi-Tab/WebRTC)"]
    end

    C --- Core
    D --- Core
    E --- Core
```

---

## 2. OpenGame Game Jam #1 üçün 3 Kritik Uyğunlaşdırma

> [!CAUTION]
> **Hüquqi & Qayda Qoruması (Diskvalifikasiya Riskini Sıfırlamaq Üçün):**
> 1. **No Login Wall:** OpenGame qaydalarına görə oyun PIN/login tələb etmədən dərhal açılmalıdır. Buna görə Firebase Auth/PIN məcburiyyəti əvəzinə **1 kliklə `Master DM` ↔ `Player` görünüş keçidi** + hazır demo kampaniya işləyir.
> 2. **Original Lore (Copyright Safety):** *Lord of the Mysteries* kommersiya müəllif hüquqlu əsərdir. Onun dahiyanə **mexanikasını** (*Pathways & Ranks 9→0, İksir bişirmə, Digestion %, Sanity/Losing Control, Grade 0–3 Sealed Artifacts, 22 Arcana*) 100% saxlayırıq, amma bütün adları **Misty Realms-in öz orijinal kainatına** (*Veil Pathways / Ascension Ranks*) uyğunlaşdırırıq.
> 3. **Temalar (`Temalar`) çıxarılır:** 3D dünya öz işıqlandırması və atmosferi ilə danışır.

---

## 3. Çıxarılan 10 Sistemin 3D Versiyaya Dəqiq İnteqrasiya Cədvəli

| # | Misty Realms Sistemi | 3D Brauzer Versiyasındakı Tətbiqi | Status |
| :--- | :--- | :--- | :--- |
| **01** | **Rollar & Dock Naviqasiyası** | Login-siz dərhal giriş, `Master DM` ↔ `Player` keçidi, kontekstə görə dəyişən sürüşdürülən alt/yan panel, Kampaniya İntro Videosu (`ALWAYS / AFTER_WATCHES` dəstəyi). | Qismən hazırdır → Genişləndiriləcək |
| **02** | **Hızlı Zar & 3D Zər Mühərriki** | **İki rejim:** `CINEMATIC_TRAY` (8K taxta lövhə + multi-bounce + kamera zoom + shockwave) və `FAST_TRAYLESS`. Elementar skinlər (`D4 Emerald`, `D6 Fire`, `D10 Lightning`, `D12 Bloodmoon`, `D20 Divine`, `D100 Void`), **Sanity %** / **Gold g** xüsusi tray effektləri, **Şəkil Üzlü 3D Zər + `.GLB` Zər**, **DM Secret Roll** və **2-dəq Roll Grant**. | Əsas mühərrik hazırdır → Tray & Skinlər yüksəldiləcək |
| **03** | **4-Addımlı Kampaniya Sehrbazı** | **Addım 1:** Ad, DM adı, Valyuta, 6-simvollu avtomatik kod (`I/O/0/1`-siz). **Addım 2:** Normal RPG vs Sequence Yolu. **Addım 3:** `45 Başlanğıc Stat Xalı` (Point-Buy!) & `100 Valyuta` + mövcud statların seçilməsi/silinməsi. **Addım 4:** Modullar (`HP ON/OFF`, Fiziki statlar, Silah Bağı) + Giriş Videosu. | Növbəti addımda əlavə olunacaq |
| **04** | **Qlobal ↔ Kampaniya Kitabxanası** | `Qaralama (DRAFT)` · `Şəxsi (PERSONAL)` · `Qlobal (GLOBAL)`. Qlobaldan kampaniyaya çəkəndə yeni UUID ilə izolyasiya olunmuş kopya yaranır; yadda saxlayanda `(name + type)` üzrə avtomatik **dublikat birləşdirmə** işləyir (*Möhürlənmiş Artefaktlar* istisna — həmişə unikal `quantity = 1`). | Növbəti addımda əlavə olunacaq |
| **05** | **Dinamik Stat & Bacarıq Ağacı** | Dəqiq düstur: `(Base + Allocated + FlatMods + ItemMods) × (1 + PctMods/100)`. `PLAYER_CAN_SPEND` vs `PLAYER_APPROVE_REQUIRED` (DM təsdiqi!), 7 ağac sxemi, DFS dövrə (cycle) yoxlaması, eksklüziv şaxələr və gizli sürpriz qovşaqlar. | Əsas mühərrik hazırdır → DM təsdiqi & Point-Buy əlavə olunacaq |
| **06** | **Prompt Studiyası & Qalereya** | Aktiv kampaniyanın qaydalarına (`HP`, `Sequence`, `Physical Stats`) uyğun JSON/Meshy 3D prompt generatoru + şəkil/media **Qalereya** (xam xəritələrin oyunçuya sızmasının qarşısını alan qoruma ilə). | Növbəti addımda əlavə olunacaq |
| **07** | **Xəritə, Fog of War, Mağaza & Artefakt** | 6-səviyyəli Fog of War üstünlüyü (`hiddenTiles` hər şeyi üstələyir), 1-ci stola xəritə açma, Mağaza (Shop) alqı-satqısı, Grade `0–3` Möhürlənmiş Artefaktlar + Backlash (`Sanity < 30 → Losing Control`), gizli DM mətnli Sənədlər. | Xəritə & Fog hazırdır → Mağaza & Artefakt Backlash genişləndiriləcək |
| **08** | **Reaksiyalar & Trigger Mühərriki** | `MAX_RECURSION_DEPTH = 5`, dövrə qoruması, `oneTimeOnly` idempotency, `DICE_STREAK` (Dalbadal 3×20, 2×1), `STAT_VALUE`, `ITEM_OBTAINED`, `MANUAL_DM` + xüsusi nailiyyət bildirişləri. | İşləkdir → Tam 13 action-a genişləndiriləcək |
| **09** | **Çoxoyunçulu & Canlı Otaq Sinxronu** | Tək münsif üçün 100% lokal işləyir + **Multi-Tab Live Sync (`BroadcastChannel`)** (1-ci tab Master DM, 2-ci tab Player — Gizli Zər, Roll Grant, Fog of War canlı sinxron!) + istəyə bağlı WebRTC/server otaq qatı. | Planlaşdırılıb |
| **10** | **Veil Pathways (Orijinal Sekans Modu)** | 9→0 rütbələr, İksir hazırlama (2 əsas + 1 əlavə inqrediyent), Həzm (`Digestion %`), Ağıl (`Sanity %`) və 22 Arcana Tale Kartı (100% orijinal adlarla). | Planlaşdırılıb |

---

## 4. Qalan 7 Günlük Realist İcra Planı (11 → 18 Dekabr)

| Gün | Hədəf | Nəticə |
| :--- | :--- | :--- |
| **Bu gün (11 Dek)** | GitHub repo push + **Kampaniya Setup Wizard (Point-Buy 45)** + **Qlobal/Kampaniya Kitabxanası (Dedup)** + **Cinematic 3D Zər Lövhəsi (Elementar Skinlər & Roll Grant)** | Bütün Misty Realms məntiqi 1-ci Stolda 100% test edilə bilən olur. |
| **12–13 Dek** | **Mode 01 (Tam Oynanılan 1-ci Stol)** + Modulyar Fiqur Özəlləşdirmə + Meshy Pro `.glb` aksessuar/mebel inteqrasiyası + **Multi-Tab Live DM ↔ Player Sync** | Münsifin 1 kliklə oturub oynaya biləcəyi canlı Taverna Masası hazırdır. |
| **14–15 Dek** | **Mode 02 (3D Fiqurlu Masa)** + **Mode 03 (Büyücü Keçid Animasiyası → Gecə Yolu 3D Dünya + Görünməz DM Summon & Şanslı Bumeranq Ox)** | Bütün 3 rejim eyni sessiyada bir-birinə keçir! |
| **16 Dek** | **Səs & Atmosfer** (ElevenLabs narrasiya + taverna buxarısı + 3D zər/kart səsləri) + **DM 3D Xəritə Qurucusu (Universal Asset Kataloqu)** | *Visual Fidelity*, *Fun* və *Depth* maksimuma çatır. |
| **17 Dek** | **OpenGame Optimizasiya & Stress Test:** `< 50 MB` yoxlaması, `45+ FPS`, 5 ekran ölçüsü (`1024×640` → `3440×1440`), `@opengamehq/cli` preview deploy | Bütün avtomatik OpenGame yoxlamaları yaşıl keçir. |
| **18 Dek** | Final cilalama, rəsmi `opengame deploy` & publish, GitHub backup | Son tarixdən (19 Dek, 11:59 Bakı) rahat əvvəl təhvil! |
