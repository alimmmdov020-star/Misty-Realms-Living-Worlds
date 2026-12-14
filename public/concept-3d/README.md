# Misty Realms — 3D Konsept Şəkillər Bölməsi (Image-to-3D Pipeline)

Bu qovluq **Meshy AI (`Image-to-3D`)** vasitəsilə `.glb` 3D modellərə çevriləcək bütün təsdiqlənmiş konsept şəkillərinin vahid deposudur.  
Hər şəkil təsdiqlənib buraya düşür → sonra bir-bir Meshy-ə atılıb `/public/models/<fayl_adi>.glb` kimi oyuna qoşulur.

---

## Vahid Stil Şablonu (Locked Style Bible — Bütün Yeni Şəkillər Üçün!)

Aşağıdakı 3 ilk modelin (Dairəvi Stol, Uzun Stol, Bar Piştaxtası) vizual stili **rəsmi oyun stili** kimi kilidlənib. Bütün yeni şəkillər (içkilər, mebellər, Mod 2 miniatür fiqurları) bu vahid şablonla hazırlanmalıdır:

> **Base Style Prompt:**  
> `Stylized hand-painted medieval fantasy game prop, chunky warm oak wood planks and hammered dark forged iron bands with rivets, crisp subtle ink linework, warm painterly PBR shading, clean 3/4 isometric product view, isolated on pure solid white background, no cast shadows, no floor clutter, game-ready asset design`

> **Mod 2 Miniatür Fiqurlar Üçün Əlavə:**  
> `...standing on a thick circular carved dark oak and iron-rimmed tabletop miniature base, expressive stylized heroic-chibi tabletop figurine proportions, clear bold silhouette for 3D printing / Meshy Image-to-3D`

---

## 1. Taverna Mebelləri (`public/concept-3d/tavern/`)

| Önizləmə | ID / Şəkil Faylı | Hədəf 3D Fayl | Status |
| :---: | :--- | :--- | :---: |
| <img src="./tavern/tavern_table_round.jpg" width="140" /> | `tavern/tavern_table_round.jpg` | `/public/models/tavern_table_round.glb` | 🖼️ Şəkil Hazır |
| <img src="./tavern/tavern_table_long.jpg" width="140" /> | `tavern/tavern_table_long.jpg` | `/public/models/tavern_table_long.glb` | 🖼️ Şəkil Hazır |
| <img src="./tavern/tavern_bar_counter.jpg" width="140" /> | `tavern/tavern_bar_counter.jpg` | `/public/models/tavern_bar_counter.glb` | 🖼️ Şəkil Hazır |
| — | `tavern/tavern_chair.jpg` | `/public/models/tavern_chair.glb` | ⏳ Növbədə |
| — | `tavern/tavern_dm_throne.jpg` | `/public/models/tavern_dm_throne.glb` | ⏳ Növbədə |
| — | `tavern/tavern_door_heavy.jpg` | `/public/models/tavern_door_heavy.glb` | ⏳ Növbədə |
| — | `tavern/tavern_fireplace.jpg` | `/public/models/tavern_fireplace.glb` | ⏳ Növbədə |
| — | `tavern/tavern_bed.jpg` | `/public/models/tavern_bed.glb` | ⏳ Növbədə |

---

## 2. İçkilər, İksirlər & Masaüstü Xüsusi Əşyalar (`public/concept-3d/drinks/`)

| ID / Şəkil Faylı | Təyinat | Hədəf 3D Fayl | Status |
| :--- | :--- | :--- | :---: |
| `drinks/ale_tankard.jpg` | Köpüklü taxta-dəmir pivə parçı (Taverna "bonk" davası & dekor) | `/public/models/ale_tankard.glb` | ⏳ Növbədə |
| `drinks/health_potion.jpg` | Qırmızı parlayan şüşə can iksiri (mantar qapaqlı) | `/public/models/health_potion.glb` | ⏳ Növbədə |
| `drinks/mana_elixir.jpg` | Mavi-bənövşəyi rünik cadu iksiri | `/public/models/mana_elixir.glb` | ⏳ Növbədə |
| `drinks/tavern_wine_bottle.jpg` | Mum möhürlü köhnə taverna şərab şüşəsi | `/public/models/tavern_wine_bottle.glb` | ⏳ Növbədə |
| `drinks/spiced_mead_pitcher.jpg` | Mis-dəmir içki sürahisi | `/public/models/spiced_mead_pitcher.glb` | ⏳ Növbədə |

---

## 3. İnteraktiv Obyektlər & Dekor (`public/concept-3d/props/`)

| Önizləmə | ID / Şəkil Faylı | Təyinat | Hədəf 3D Fayl | Status |
| :---: | :--- | :--- | :--- | :---: |
| — | `props/wooden_barrel.jpg` | Dəmir qurşaqlı çəllək (Atılır / Partlayır) | `/public/models/wooden_barrel.glb` | ⏳ Növbədə |
| — | `props/wooden_crate.jpg` | Dəmir küncbəndli taxta yeşik (Sipər / Üstünə çıxılır) | `/public/models/wooden_crate.glb` | ⏳ Növbədə |
| — | `props/wooden_chest.jpg` | Qıfıllı xəzinə sandığı (Gecə Oğrusu ssenarisi) | `/public/models/wooden_chest.glb` | ⏳ Növbədə |
| — | `props/brass_candlestick.jpg` | Ərimiş şamlı tunc şamdan | `/public/models/brass_candlestick.glb` | ⏳ Növbədə |
| — | `props/wall_torch.jpg` | Dəmir divar məşəli | `/public/models/wall_torch.glb` | ⏳ Növbədə |

---

## 4. Mod 2 Üçün Kiçik 3D Masaüstü Fiqurlar (`public/concept-3d/miniatures/`)

> Bütün Mod 2 fiqurları eyni **dairəvi palıd-dəmir altlıq (miniature base)** üzərində hazırlanır ki, 3D Diorama stolunda vahid kolleksiya kimi görünsün.

| ID / Şəkil Faylı | Rol / Arxetip | Hədəf 3D Fayl | Status |
| :--- | :--- | :--- | :---: |
| `miniatures/mini_gnome_adventurer.jpg` | Oynanıla bilən **Gnome / Cücə** (iri uclu papaq + iri saqqal) | `/public/models/mini_gnome_adventurer.glb` | ⏳ Növbədə |
| `miniatures/mini_bartender_gnome.jpg` | **Cücə Barmen** (önlük + pivə parçı + stul üstündə) | `/public/models/mini_bartender_gnome.glb` | ⏳ Növbədə |
| `miniatures/mini_knight.jpg` | **Cəngavər** (dəbilqə + qalxan + qılınc) | `/public/models/mini_knight.glb` | ⏳ Növbədə |
| `miniatures/mini_wizard.jpg` | **Sehrbaz** (uclu şlyapa + parlayan əsa + pelerin) | `/public/models/mini_wizard.glb` | ⏳ Növbədə |
| `miniatures/mini_night_thief.jpg` | **Gecə Oğrusu** (kapüşon + maska + xəncər + qənimət torbası) | `/public/models/mini_night_thief.glb` | ⏳ Növbədə |
| `miniatures/mini_tavern_guard.jpg` | **Həyət Mühafizəçisi** (nizə + dəmir dəbilqə) | `/public/models/mini_tavern_guard.glb` | ⏳ Növbədə |
| `miniatures/mini_imp_helper.jpg` | **Taverna İmpi / Köməkçi** (stul/içki daşıyan balaca məxluq) | `/public/models/mini_imp_helper.glb` | ⏳ Növbədə |
