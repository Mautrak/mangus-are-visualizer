// Mangus MUD constants, bitflag converters, and lookup tables
// Derived directly from mangus/src/merc.h, db.c, db2.c, const.c, tables.c, handler.c, special.c, mob_prog.c, obj_prog.c

export function parseFlagToBigInt(token) {
  if (token === undefined || token === null) return 0n;
  const s = String(token).trim();
  if (!s || s === '0') return 0n;

  // Support pipe-separated flags like "128|8192" or "A|B|16"
  if (s.includes('|')) {
    return s.split('|').reduce((acc, part) => acc | parseFlagToBigInt(part), 0n);
  }

  // Pure numeric (possibly negative, though flags are unsigned bitmasks)
  if (/^-?\d+$/.test(s)) {
    const n = BigInt(s);
    return n < 0n ? 0n : n;
  }

  // Letter bitmask: A..Z => 0..25, a..z => 26..51
  let mask = 0n;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    if (ch >= 65 && ch <= 90) {
      mask |= 1n << BigInt(ch - 65);
    } else if (ch >= 97 && ch <= 122) {
      mask |= 1n << BigInt(26 + ch - 97);
    }
  }
  return mask;
}

export function bigIntToFlagLetters(mask) {
  const m = typeof mask === 'bigint' ? mask : BigInt(mask || 0);
  if (m <= 0n) return '0';
  let out = '';
  for (let bit = 0; bit < 52; bit++) {
    if ((m & (1n << BigInt(bit))) !== 0n) {
      out += bit < 26 ? String.fromCharCode(65 + bit) : String.fromCharCode(97 + (bit - 26));
    }
  }
  return out || '0';
}

export function letterToBit(letter) {
  if (!letter) return 0n;
  const ch = letter.charCodeAt(0);
  if (ch >= 65 && ch <= 90) return 1n << BigInt(ch - 65);
  if (ch >= 97 && ch <= 122) return 1n << BigInt(26 + ch - 97);
  return 0n;
}

export function decodeFlagNames(mask, table) {
  const m = parseFlagToBigInt(mask);
  if (m === 0n) return [];
  const names = [];
  for (const item of table) {
    const bit = letterToBit(item.letter);
    if ((m & bit) !== 0n) {
      names.push(item.name);
    }
  }
  return names;
}

export const AREA_FLAGS = [
  { letter: 'A', name: 'hometown', label: 'Hometown (Ana Şehir)' },
  { letter: 'B', name: 'protected', label: 'Protected (Korumalı)' },
  { letter: 'C', name: 'cabal', label: 'Cabal (Kabal Bölgesi)' },
];

export const ROOM_FLAGS = [
  { letter: 'A', name: 'dark', label: 'Dark (Karanlık)' },
  { letter: 'C', name: 'no_mob', label: 'No Mob (Yaratık Giremez)' },
  { letter: 'D', name: 'indoors', label: 'Indoors (Kapalı Alan)' },
  { letter: 'J', name: 'private', label: 'Private (Özel)' },
  { letter: 'K', name: 'safe', label: 'Safe (Güvenli)' },
  { letter: 'L', name: 'solitary', label: 'Solitary (Tek Kişilik)' },
  { letter: 'M', name: 'pet_shop', label: 'Pet Shop (Hayvan Dükkanı)' },
  { letter: 'N', name: 'no_recall', label: 'No Recall (Anımsama Yok)' },
  { letter: 'O', name: 'imp_only', label: 'Imp Only' },
  { letter: 'P', name: 'gods_only', label: 'Gods Only (Tanrı)' },
  { letter: 'Q', name: 'heroes_only', label: 'Heroes Only (Kahraman)' },
  { letter: 'R', name: 'newbies_only', label: 'Newbies Only (Acemi)' },
  { letter: 'S', name: 'law', label: 'Law (Yasa)' },
  { letter: 'T', name: 'nowhere', label: 'Nowhere (Hiçbir Yer)' },
  { letter: 'U', name: 'bank', label: 'Bank (Banka)' },
  { letter: 'W', name: 'no_magic', label: 'No Magic (Büyü Yok)' },
  { letter: 'X', name: 'nosummon', label: 'No Summon (Çağrı Yok)' },
  { letter: 'b', name: 'registry', label: 'Registry (Kayıt)' },
];

export const SECTOR_TYPES = [
  { id: 0, name: 'inside', label: 'İçeri (Inside)', color: '#78716c', bg: '#262320' },
  { id: 1, name: 'city', label: 'Şehir (City)', color: '#d4a853', bg: '#2a2417' },
  { id: 2, name: 'field', label: 'Ova (Field)', color: '#84cc16', bg: '#1e2815' },
  { id: 3, name: 'forest', label: 'Orman (Forest)', color: '#22c55e', bg: '#13271b' },
  { id: 4, name: 'hills', label: 'Tepe (Hills)', color: '#ca8a04', bg: '#272013' },
  { id: 5, name: 'mountain', label: 'Dağ (Mountain)', color: '#94a3b8', bg: '#1e242d' },
  { id: 6, name: 'water_swim', label: 'Su - Yüzülür (Water Swim)', color: '#38bdf8', bg: '#122533' },
  { id: 7, name: 'water_noswim', label: 'Derin Su (Water Noswim)', color: '#2563eb', bg: '#111d36' },
  { id: 8, name: 'unused', label: 'Kullanılmayan (Unused)', color: '#6b7280', bg: '#1f2937' },
  { id: 9, name: 'air', label: 'Hava (Air)', color: '#7dd3fc', bg: '#152834' },
  { id: 10, name: 'desert', label: 'Çöl (Desert)', color: '#f59e0b', bg: '#2d2010' },
  { id: 11, name: 'max', label: 'Zorlu (Max)', color: '#e11d48', bg: '#2c141c' },
];

export const DIRECTIONS = [
  { id: 0, key: 'N', name: 'North', label: 'Kuzey (K)', short: 'K', rev: 2, dx: 0, dy: -1, dz: 0 },
  { id: 1, key: 'E', name: 'East', label: 'Doğu (D)', short: 'D', rev: 3, dx: 1, dy: 0, dz: 0 },
  { id: 2, key: 'S', name: 'South', label: 'Güney (G)', short: 'G', rev: 0, dx: 0, dy: 1, dz: 0 },
  { id: 3, key: 'W', name: 'West', label: 'Batı (B)', short: 'B', rev: 1, dx: -1, dy: 0, dz: 0 },
  { id: 4, key: 'U', name: 'Up', label: 'Yukarı (Y)', short: 'Y', rev: 5, dx: 0, dy: 0, dz: 1 },
  { id: 5, key: 'D', name: 'Down', label: 'Aşağı (A)', short: 'A', rev: 4, dx: 0, dy: 0, dz: -1 },
];

export const EXIT_LOCK_TYPES = [
  { id: 0, label: 'Açık Geçit (Kapı Yok)' },
  { id: 1, label: 'Kapı (ISDOOR)' },
  { id: 2, label: 'Maymuncuk Geçmez (ISDOOR | PICKPROOF)' },
  { id: 3, label: 'Saydamlık Geçmez (ISDOOR | NOPASS)' },
  { id: 4, label: 'Maymuncuk + Saydamlık Geçmez' },
  { id: 5, label: 'Kaçış Yok (NOFLEE)' },
];

export const ACT_FLAGS = [
  { letter: 'A', name: 'is_npc', label: 'NPC' },
  { letter: 'B', name: 'sentinel', label: 'Sentinel (Sabit)' },
  { letter: 'C', name: 'scavenger', label: 'Scavenger (Toplayıcı)' },
  { letter: 'E', name: 'mafya', label: 'Mafya' },
  { letter: 'F', name: 'aggressive', label: 'Aggressive (Saldırgan)' },
  { letter: 'G', name: 'stay_area', label: 'Stay Area (Bölgede Kal)' },
  { letter: 'H', name: 'wimpy', label: 'Wimpy (Korkak)' },
  { letter: 'I', name: 'pet', label: 'Pet (Evcil)' },
  { letter: 'J', name: 'train', label: 'Train (Eğitim)' },
  { letter: 'K', name: 'practice', label: 'Practice (Pratik)' },
  { letter: 'L', name: 'hunter', label: 'Hunter (Avcı)' },
  { letter: 'O', name: 'undead', label: 'Undead (Hortlak)' },
  { letter: 'Q', name: 'cleric', label: 'Cleric (Ruhban)' },
  { letter: 'R', name: 'mage', label: 'Mage (Büyücü)' },
  { letter: 'S', name: 'thief', label: 'Thief (Hırsız)' },
  { letter: 'T', name: 'warrior', label: 'Warrior (Savaşçı)' },
  { letter: 'U', name: 'noalign', label: 'No Align (Yönelimsiz)' },
  { letter: 'V', name: 'nopurge', label: 'No Purge' },
  { letter: 'W', name: 'outdoors', label: 'Outdoors (Dışarı)' },
  { letter: 'Y', name: 'indoors', label: 'Indoors (İçeri)' },
  { letter: 'Z', name: 'rideable', label: 'Rideable (Binek)' },
  { letter: 'a', name: 'healer', label: 'Healer (Şifacı)' },
  { letter: 'b', name: 'gain', label: 'Gain (Yetenek)' },
  { letter: 'c', name: 'update_always', label: 'Update Always' },
  { letter: 'd', name: 'changer', label: 'Changer (Döviz)' },
  { letter: 'e', name: 'notrack', label: 'No Track (İz Sürme Yok)' },
];

export const AFFECT_FLAGS = [
  { letter: 'A', name: 'blind', label: 'Blind (Kör)' },
  { letter: 'B', name: 'invisible', label: 'Invisible (Görünmez)' },
  { letter: 'C', name: 'detect_evil', label: 'Detect Evil / Imp Invis' },
  { letter: 'D', name: 'detect_invis', label: 'Detect Invis / Fade' },
  { letter: 'E', name: 'detect_magic', label: 'Detect Magic / Scream' },
  { letter: 'F', name: 'detect_hidden', label: 'Detect Hidden / Bloodthirst' },
  { letter: 'G', name: 'detect_good', label: 'Detect Good / Stun' },
  { letter: 'H', name: 'sanctuary', label: 'Sanctuary (Kutsal Kalkan)' },
  { letter: 'I', name: 'faerie_fire', label: 'Faerie Fire' },
  { letter: 'J', name: 'infrared', label: 'Infrared (Isı Görüş)' },
  { letter: 'K', name: 'curse', label: 'Curse (Lanet)' },
  { letter: 'L', name: 'corruption', label: 'Corruption' },
  { letter: 'M', name: 'poison', label: 'Poison (Zehir)' },
  { letter: 'N', name: 'protect_evil', label: 'Protect Evil' },
  { letter: 'O', name: 'protect_good', label: 'Protect Good' },
  { letter: 'P', name: 'sneak', label: 'Sneak (Süzülme)' },
  { letter: 'Q', name: 'hide', label: 'Hide (Saklanma)' },
  { letter: 'R', name: 'sleep', label: 'Sleep (Uyku)' },
  { letter: 'S', name: 'charm', label: 'Charm (Teshir)' },
  { letter: 'T', name: 'flying', label: 'Flying (Uçma)' },
  { letter: 'U', name: 'pass_door', label: 'Pass Door (Saydamlık)' },
  { letter: 'V', name: 'haste', label: 'Haste (Hız)' },
  { letter: 'W', name: 'calm', label: 'Calm (Sakin)' },
  { letter: 'X', name: 'plague', label: 'Plague (Veba)' },
  { letter: 'Y', name: 'weaken', label: 'Weaken (Zayıf)' },
  { letter: 'Z', name: 'dark_vision', label: 'Dark Vision / Weak Stun' },
  { letter: 'a', name: 'berserk', label: 'Berserk (Vahşi)' },
  { letter: 'b', name: 'swim', label: 'Swim (Yüzme)' },
  { letter: 'c', name: 'regeneration', label: 'Regeneration (Yenilenme)' },
  { letter: 'd', name: 'slow', label: 'Slow (Yavaş)' },
  { letter: 'e', name: 'acute_vision', label: 'Acute Vision / Camouflage' },
];

export const ITEM_TYPES = [
  { id: 1, name: 'light', label: 'Light (Işık)' },
  { id: 2, name: 'scroll', label: 'Scroll (Parşömen)' },
  { id: 3, name: 'wand', label: 'Wand (Asa)' },
  { id: 4, name: 'staff', label: 'Staff (Değnek)' },
  { id: 5, name: 'weapon', label: 'Weapon (Silah)' },
  { id: 8, name: 'treasure', label: 'Treasure (Hazine)' },
  { id: 9, name: 'armor', label: 'Armor (Zırh)' },
  { id: 10, name: 'potion', label: 'Potion (İksir)' },
  { id: 11, name: 'clothing', label: 'Clothing (Giysi)' },
  { id: 12, name: 'furniture', label: 'Furniture (Mobilya)' },
  { id: 13, name: 'trash', label: 'Trash (Çöp)' },
  { id: 15, name: 'container', label: 'Container (Kap/Sandık)' },
  { id: 17, name: 'drink', label: 'Drink Container (İçecek Kabı)' },
  { id: 18, name: 'key', label: 'Key (Anahtar)' },
  { id: 19, name: 'food', label: 'Food (Yiyecek)' },
  { id: 20, name: 'money', label: 'Money (Para/Akçe)' },
  { id: 22, name: 'boat', label: 'Boat (Kayık)' },
  { id: 23, name: 'npc_corpse', label: 'NPC Corpse (Ceset)' },
  { id: 24, name: 'pc_corpse', label: 'PC Corpse' },
  { id: 25, name: 'fountain', label: 'Fountain (Çeşme/Pınar)' },
  { id: 26, name: 'pill', label: 'Pill (Hap)' },
  { id: 27, name: 'protect', label: 'Protect (Koruma)' },
  { id: 28, name: 'map', label: 'Map (Harita)' },
  { id: 29, name: 'portal', label: 'Portal (Geçit)' },
  { id: 30, name: 'warp_stone', label: 'Warp Stone (Büküm Taşı)' },
  { id: 31, name: 'room_key', label: 'Room Key (Oda Anahtarı)' },
  { id: 32, name: 'gem', label: 'Gem (Mücevher)' },
  { id: 33, name: 'jewelry', label: 'Jewelry (Takı)' },
  { id: 34, name: 'jukebox', label: 'Jukebox (Müzik Kutusu)' },
  { id: 35, name: 'tattoo', label: 'Tattoo (Dövme)' },
  { id: 36, name: 'maymuncuk', label: 'Maymuncuk (Lockpick)' },
];

export function itemTypeNameById(id) {
  const found = ITEM_TYPES.find((t) => t.id === Number(id));
  return found ? found.name : String(id);
}

export function itemTypeIdByName(nameOrId) {
  if (/^-?\d+$/.test(String(nameOrId).trim())) return Number(nameOrId);
  const s = String(nameOrId).trim().toLowerCase();
  const found = ITEM_TYPES.find((t) => t.name === s);
  return found ? found.id : 13;
}

export const EXTRA_FLAGS = [
  { letter: 'A', name: 'glow', label: 'Glow (Parlak)' },
  { letter: 'B', name: 'hum', label: 'Hum (Vızıltılı)' },
  { letter: 'C', name: 'dark', label: 'Dark (Karanlık)' },
  { letter: 'D', name: 'lock', label: 'Lock (Kilitli)' },
  { letter: 'E', name: 'evil', label: 'Evil (Kem)' },
  { letter: 'F', name: 'invis', label: 'Invis (Görünmez)' },
  { letter: 'G', name: 'magic', label: 'Magic (Büyülü)' },
  { letter: 'H', name: 'nodrop', label: 'Nodrop (Bırakılmaz)' },
  { letter: 'I', name: 'bless', label: 'Bless (Kutsanmış)' },
  { letter: 'J', name: 'anti_good', label: 'Anti-Good' },
  { letter: 'K', name: 'anti_evil', label: 'Anti-Evil' },
  { letter: 'L', name: 'anti_neutral', label: 'Anti-Neutral' },
  { letter: 'M', name: 'noremove', label: 'Noremove (Çıkarılmaz)' },
  { letter: 'N', name: 'inventory', label: 'Inventory (Dükkan Stoğu)' },
  { letter: 'O', name: 'nopurge', label: 'Nopurge' },
  { letter: 'P', name: 'rot_death', label: 'Rot Death (Ölümde Çürür)' },
  { letter: 'Q', name: 'vis_death', label: 'Vis Death' },
  { letter: 'R', name: 'nosac', label: 'Nosac (Kurban Edilmez)' },
  { letter: 'S', name: 'nonmetal', label: 'Nonmetal (Metal Değil)' },
  { letter: 'T', name: 'nolocate', label: 'Nolocate (Bulunmaz)' },
  { letter: 'U', name: 'melt_drop', label: 'Melt Drop' },
  { letter: 'V', name: 'had_timer', label: 'Had Timer' },
  { letter: 'W', name: 'sell_extract', label: 'Sell Extract' },
  { letter: 'Y', name: 'burn_proof', label: 'Burn Proof (Yanmaz)' },
  { letter: 'Z', name: 'nouncurse', label: 'Nouncurse' },
  { letter: 'a', name: 'nosell', label: 'Nosell (Satılmaz)' },
  { letter: 'b', name: 'buried', label: 'Buried (Gömülü)' },
];

export const WEAR_FLAGS = [
  { letter: 'A', name: 'take', label: 'Take (Alınabilir)' },
  { letter: 'B', name: 'finger', label: 'Finger (Parmak)' },
  { letter: 'C', name: 'neck', label: 'Neck (Boyun)' },
  { letter: 'D', name: 'body', label: 'Body (Gövde)' },
  { letter: 'E', name: 'head', label: 'Head (Baş)' },
  { letter: 'F', name: 'legs', label: 'Legs (Bacak)' },
  { letter: 'G', name: 'feet', label: 'Feet (Ayak)' },
  { letter: 'H', name: 'hands', label: 'Hands (El)' },
  { letter: 'I', name: 'arms', label: 'Arms (Kol)' },
  { letter: 'J', name: 'shield', label: 'Shield (Kalkan)' },
  { letter: 'K', name: 'about', label: 'About (Sırt/Pelerin)' },
  { letter: 'L', name: 'waist', label: 'Waist (Bel)' },
  { letter: 'M', name: 'wrist', label: 'Wrist (Bilek)' },
  { letter: 'N', name: 'wield', label: 'Wield (Silah)' },
  { letter: 'O', name: 'hold', label: 'Hold (Tutulur)' },
  { letter: 'P', name: 'no_sac', label: 'No Sac' },
  { letter: 'Q', name: 'float', label: 'Float (Süzülen)' },
  { letter: 'R', name: 'tattoo', label: 'Tattoo (Dövme)' },
];

export const WEAPON_CLASSES = [
  'exotic', 'sword', 'dagger', 'spear', 'mace', 'axe',
  'flail', 'whip', 'polearm', 'bow', 'arrow', 'lance',
];

export const WEAPON_FLAGS = [
  { letter: 'A', name: 'flaming', label: 'Flaming (Alevli)' },
  { letter: 'B', name: 'frost', label: 'Frost (Buzul)' },
  { letter: 'C', name: 'vampiric', label: 'Vampiric (Vampirik)' },
  { letter: 'D', name: 'sharp', label: 'Sharp (Keskin)' },
  { letter: 'E', name: 'vorpal', label: 'Vorpal' },
  { letter: 'F', name: 'two-handed', label: 'Two-Handed (Çift El)' },
  { letter: 'G', name: 'shocking', label: 'Shocking (Şok)' },
  { letter: 'H', name: 'poison', label: 'Poison (Zehirli)' },
  { letter: 'I', name: 'holy', label: 'Holy (Kutsal)' },
  { letter: 'J', name: 'katana', label: 'Katana' },
];

export const ATTACK_TYPES = [
  'none', 'slice', 'stab', 'slash', 'whip', 'claw', 'blast', 'pound', 'crush', 'grep',
  'bite', 'pierce', 'suction', 'beating', 'digestion', 'charge', 'slap', 'punch', 'wrath',
  'magic', 'divine', 'cleave', 'scratch', 'peck', 'peckb', 'chop', 'sting', 'smash',
  'shbite', 'flbite', 'frbite', 'acbite', 'chomp', 'drain', 'thrust', 'slime', 'shock',
  'thwack', 'flame', 'chill',
];

export const CONTAINER_FLAGS = [
  { bit: 1, label: 'Closeable (Kapanabilir)' },
  { bit: 2, label: 'Pickproof (Maymuncuk Geçmez)' },
  { bit: 4, label: 'Closed (Kapalı)' },
  { bit: 8, label: 'Locked (Kilitli)' },
  { bit: 16, label: 'Put On (Üstüne Konur)' },
  { bit: 32, label: 'For Arrow (Ok Sadağı)' },
  { bit: 64, label: 'ST Limited' },
];

export const LIQUIDS = [
  'water', 'beer', 'red wine', 'ale', 'dark ale', 'whisky', 'lemonade', 'firebreather',
  'local specialty', 'slime mold juice', 'milk', 'tea', 'coffee', 'blood', 'salt water',
  'coke', 'root beer', 'elvish wine', 'white wine', 'champagne', 'mead', 'rose wine',
  'benedictine wine', 'vodka', 'cranberry juice', 'orange juice', 'absinthe', 'brandy',
  'aquavit', 'schnapps', 'icewine', 'amontillado', 'sherry', 'framboise', 'rum', 'cordial',
];

export const CONDITION_LETTERS = [
  { letter: 'P', label: 'P — Kusursuz (100%)' },
  { letter: 'G', label: 'G — İyi (90%)' },
  { letter: 'A', label: 'A — Ortalama (75%)' },
  { letter: 'W', label: 'W — Aşınmış (50%)' },
  { letter: 'D', label: 'D — Hasarlı (25%)' },
  { letter: 'B', label: 'B — Kırık (10%)' },
  { letter: 'R', label: 'R — Hurda (0%)' },
];

export const APPLY_LOCATIONS = [
  { id: 0, name: 'none', label: '0: Yok (None)' },
  { id: 1, name: 'str', label: '1: Güç (STR)' },
  { id: 2, name: 'dex', label: '2: Çeviklik (DEX)' },
  { id: 3, name: 'int', label: '3: Zeka (INT)' },
  { id: 4, name: 'wis', label: '4: Bilgelik (WIS)' },
  { id: 5, name: 'con', label: '5: Bünye (CON)' },
  { id: 6, name: 'cha', label: '6: Karizma (CHA)' },
  { id: 7, name: 'class', label: '7: Sınıf' },
  { id: 8, name: 'level', label: '8: Seviye' },
  { id: 9, name: 'age', label: '9: Yaş' },
  { id: 10, name: 'height', label: '10: Boy' },
  { id: 11, name: 'weight', label: '11: Ağırlık' },
  { id: 12, name: 'mana', label: '12: Mana' },
  { id: 13, name: 'hp', label: '13: Yaşam (HP)' },
  { id: 14, name: 'move', label: '14: Hareket (Move)' },
  { id: 15, name: 'gold', label: '15: Akçe' },
  { id: 16, name: 'exp', label: '16: Tecrübe' },
  { id: 17, name: 'ac', label: '17: Zırh (AC)' },
  { id: 18, name: 'hitroll', label: '18: Vuruş (Hitroll)' },
  { id: 19, name: 'damroll', label: '19: Hasar (Damroll)' },
  { id: 20, name: 'saves', label: '20: Saves' },
  { id: 21, name: 'saving_rod', label: '21: Save vs Rod' },
  { id: 22, name: 'saving_petri', label: '22: Save vs Petri' },
  { id: 23, name: 'saving_breath', label: '23: Save vs Breath' },
  { id: 24, name: 'saving_spell', label: '24: Save vs Spell' },
  { id: 25, name: 'spell_affect', label: '25: Spell Affect' },
  { id: 26, name: 'size', label: '26: Boyut (Size)' },
];

export const AFFECT_WHERE = [
  { code: 'A', label: 'A: TO_AFFECTS (Karakter Etkisi)' },
  { code: 'I', label: 'I: TO_IMMUNE (Bağışıklık)' },
  { code: 'R', label: 'R: TO_RESIST (Direnç)' },
  { code: 'V', label: 'V: TO_VULN (Dayanıksızlık)' },
  { code: 'D', label: 'D: TO_DETECTS (Algı)' },
];

export const IMM_FLAGS = [
  { letter: 'A', name: 'summon', label: 'Summon' },
  { letter: 'B', name: 'charm', label: 'Charm' },
  { letter: 'C', name: 'magic', label: 'Magic' },
  { letter: 'D', name: 'weapon', label: 'Weapon' },
  { letter: 'E', name: 'bash', label: 'Bash' },
  { letter: 'F', name: 'pierce', label: 'Pierce' },
  { letter: 'G', name: 'slash', label: 'Slash' },
  { letter: 'H', name: 'fire', label: 'Fire' },
  { letter: 'I', name: 'cold', label: 'Cold' },
  { letter: 'J', name: 'lightning', label: 'Lightning' },
  { letter: 'K', name: 'acid', label: 'Acid' },
  { letter: 'L', name: 'poison', label: 'Poison' },
  { letter: 'M', name: 'negative', label: 'Negative' },
  { letter: 'N', name: 'holy', label: 'Holy' },
  { letter: 'O', name: 'energy', label: 'Energy' },
  { letter: 'P', name: 'mental', label: 'Mental' },
  { letter: 'Q', name: 'disease', label: 'Disease' },
  { letter: 'R', name: 'drowning', label: 'Drowning' },
  { letter: 'S', name: 'light', label: 'Light' },
  { letter: 'T', name: 'sound', label: 'Sound' },
  { letter: 'X', name: 'wood', label: 'Wood' },
  { letter: 'Y', name: 'silver', label: 'Silver' },
  { letter: 'Z', name: 'iron', label: 'Iron' },
];

export const OWEAR_LOCATIONS = [
  { id: -1, label: '-1: Yok (None)' },
  { id: 0, label: '0: Işık (Light)' },
  { id: 1, label: '1: Sol Parmak (Finger L)' },
  { id: 2, label: '2: Sağ Parmak (Finger R)' },
  { id: 3, label: '3: Boyun 1 (Neck 1)' },
  { id: 4, label: '4: Boyun 2 (Neck 2)' },
  { id: 5, label: '5: Gövde (Body)' },
  { id: 6, label: '6: Baş (Head)' },
  { id: 7, label: '7: Bacaklar (Legs)' },
  { id: 8, label: '8: Ayaklar (Feet)' },
  { id: 9, label: '9: Eller (Hands)' },
  { id: 10, label: '10: Kollar (Arms)' },
  { id: 11, label: '11: Kalkan (Shield)' },
  { id: 12, label: '12: Sırt/Pelerin (About)' },
  { id: 13, label: '13: Bel (Waist)' },
  { id: 14, label: '14: Sol Bilek (Wrist L)' },
  { id: 15, label: '15: Sağ Bilek (Wrist R)' },
  { id: 16, label: '16: Silah (Wield)' },
  { id: 17, label: '17: Tutulan (Hold)' },
  { id: 18, label: '18: Süzülen (Float)' },
  { id: 19, label: '19: Dövme (Tattoo)' },
  { id: 20, label: '20: İkinci Silah (Second Wield)' },
  { id: 21, label: '21: Saplanmış (Stuck In)' },
];

export const RACES = [
  'human', 'elf', 'dark-elf', 'dwarf', 'gnome', 'githyanki', 'arial', 'felar', 'trol', 'duergar',
  'bear', 'cat', 'dog', 'orc', 'pig', 'rabbit', 'snake', 'bird', 'wolf', 'lion', 'fish',
  'horse', 'golem', 'goblin', 'kobold', 'modron', 'elemental', 'ghoul', 'dragon', 'giant',
  'undead', 'unique',
];

export const MATERIALS = [
  'adamantite', 'air', 'aluminum', 'amethyst', 'ash', 'bamboo', 'bearskin', 'bone', 'brass',
  'bronze', 'cashmire', 'clay', 'coal', 'copper', 'coral', 'corundum', 'cotton', 'crystal',
  'diamond', 'dragonskin', 'ebony', 'emerald', 'energy', 'feather', 'felt', 'fish', 'fishskin',
  'flesh', 'flower', 'fur', 'gem', 'glass', 'gold', 'granite', 'gut', 'hair', 'hardwood',
  'iron', 'ivory', 'lead', 'leather', 'linen', 'marble', 'meat', 'mithril', 'nothingness',
  'oak', 'obsidian', 'oil', 'onyx', 'opal', 'paper', 'parafin', 'parchment', 'pearl',
  'plastic', 'platinum', 'porcelain', 'quartz', 'rubber', 'ruby', 'sandstone', 'sapphire',
  'satin', 'silk', 'silver', 'skin', 'snakeskin', 'softwood', 'steel', 'stone', 'tin',
  'titanium', 'vellum', 'velvet', 'water', 'wax', 'wheat', 'wood', 'wool', 'none',
];

export const SPEC_FUNS = [
  'spec_breath_any', 'spec_breath_acid', 'spec_breath_fire', 'spec_breath_frost',
  'spec_breath_gas', 'spec_breath_lightning', 'spec_cast_adept', 'spec_cast_cleric',
  'spec_cast_judge', 'spec_cast_mage', 'spec_cast_beholder', 'spec_cast_undead',
  'spec_executioner', 'spec_fido', 'spec_guard', 'spec_janitor', 'spec_mayor',
  'spec_poison', 'spec_thief', 'spec_nasty', 'spec_patrolman', 'spec_cast_cabal',
  'spec_stalker', 'spec_special_guard', 'spec_questmaster', 'spec_duzenbaz',
  'spec_assassinater', 'spec_repairman', 'spec_wishmaster', 'spec_kameni_dindar',
  'spec_niryani_dindar', 'spec_nyahi_dindar', 'spec_sintaryan_dindar', 'spec_captain',
  'spec_headlamia', 'spec_fight_enforcer', 'spec_fight_invader', 'spec_fight_ivan',
  'spec_fight_seneschal', 'spec_fight_powerman', 'spec_fight_protector',
  'spec_fight_hunter', 'spec_fight_lionguard',
];

export const MPROG_TYPES = [
  'bribe_prog', 'entry_prog', 'greet_prog', 'give_prog',
  'fight_prog', 'death_prog', 'area_prog', 'speech_prog',
];

export const MPROG_FUNS = [
  'bribe_prog_cityguard', 'bribe_prog_beggar', 'bribe_prog_drunk',
  'greet_prog_shalafi', 'greet_prog_knight', 'greet_prog_lions', 'greet_prog_hunter',
  'greet_prog_invader', 'greet_prog_ruler', 'greet_prog_ruler_pre', 'greet_prog_battle',
  'greet_prog_chaos', 'greet_prog_fireflash', 'greet_prog_solamnia', 'greet_prog_keeper',
  'greet_prog_templeman', 'greet_prog_armourer', 'greet_prog_baker', 'greet_prog_beggar',
  'greet_prog_drunk', 'greet_prog_grocer',
  'fight_prog_diana', 'fight_prog_ofcol_guard', 'fight_prog_beggar', 'fight_prog_golem',
  'death_prog_stalker', 'death_prog_beggar', 'death_prog_vagabond',
  'area_prog_drunk', 'area_prog_janitor', 'area_prog_vagabond', 'area_prog_baker', 'area_prog_grocer',
  'speech_prog_keeper', 'speech_prog_templeman', 'speech_prog_wiseman', 'speech_prog_crier', 'speech_prog_hunter_cleric',
  'give_prog_fireflash', 'give_prog_solamnia', 'give_prog_keeper', 'give_prog_dressmaker',
];

export const OPROG_TYPES = [
  'wear_prog', 'remove_prog', 'get_prog', 'drop_prog', 'sac_prog',
  'entry_prog', 'give_prog', 'greet_prog', 'fight_prog', 'death_prog',
  'speech_prog', 'area_prog',
];

export const OPROG_FUNS = [
  'wear_prog_excalibur', 'wear_prog_bracer', 'wear_prog_coconut', 'wear_prog_firegauntlets',
  'wear_prog_armbands', 'wear_prog_demonfireshield', 'wear_prog_ranger_staff', 'wear_prog_wind_boots',
  'wear_prog_boots_flying', 'wear_prog_arm_hercules', 'wear_prog_girdle_giant',
  'wear_prog_breastplate_strength', 'wear_prog_katana_sword', 'wear_prog_eyed_sword',
  'wear_prog_snake', 'wear_prog_fire_shield', 'wear_prog_quest_weapon',
  'wear_prog_ancient_gloves', 'wear_prog_ancient_shield', 'wear_prog_neckguard',
  'wear_prog_headguard', 'wear_prog_blackguard',
  'remove_prog_excalibur', 'remove_prog_bracer', 'remove_prog_coconut', 'remove_prog_firegauntlets',
  'remove_prog_armbands', 'remove_prog_demonfireshield', 'remove_prog_wind_boots',
  'remove_prog_boots_flying', 'remove_prog_arm_hercules', 'remove_prog_girdle_giant',
  'remove_prog_breastplate_strength', 'remove_prog_snake', 'remove_prog_fire_shield',
  'remove_prog_ancient_gloves', 'remove_prog_ancient_shield', 'remove_prog_neckguard',
  'remove_prog_headguard', 'remove_prog_blackguard',
  'get_prog_cabal_item', 'get_prog_heart', 'get_prog_coconut', 'get_prog_spec_weapon',
  'get_prog_snake', 'get_prog_quest_reward',
  'sac_prog_excalibur', 'sac_prog_cabal_item',
  'entry_prog_coconut', 'greet_prog_coconut',
  'fight_prog_ranger_staff', 'fight_prog_sub_weapon', 'fight_prog_chaos_blade',
  'fight_prog_tattoo_kame', 'fight_prog_tattoo_nir', 'fight_prog_tattoo_nyah', 'fight_prog_tattoo_sint',
  'fight_prog_golden_weapon', 'fight_prog_snake', 'fight_prog_shockwave', 'fight_prog_firegauntlets',
  'fight_prog_armbands', 'fight_prog_demonfireshield', 'fight_prog_vorbalblade',
  'fight_prog_rose_shield', 'fight_prog_lion_claw', 'fight_prog_ancient_gloves', 'fight_prog_ancient_shield',
  'death_prog_excalibur', 'death_prog_ranger_staff', 'death_prog_chaos_blade', 'death_prog_golden_weapon',
  'speech_prog_excalibur', 'speech_prog_kassandra', 'speech_prog_ring_ra',
];

export const PRAC_GROUPS = [
  'group_none', 'group_weaponsmaster', 'group_attack', 'group_beguiling', 'group_benedictions',
  'group_combat', 'group_creation', 'group_curative', 'group_detection', 'group_draconian',
  'group_enchantment', 'group_enhancement', 'group_harmful', 'group_healing', 'group_illusion',
  'group_maladictions', 'group_protective', 'group_transportation', 'group_weather',
  'group_fightmaster', 'group_suddendeath', 'group_meditation', 'group_cabal',
  'group_defensive', 'group_wizard',
];

export function describeItemValues(itemTypeName, values = [0, 0, 0, 0, 0]) {
  const v = values;
  switch (itemTypeName) {
    case 'weapon':
      return [
        { idx: 0, label: 'Silah Sınıfı (Class)', kind: 'select', options: WEAPON_CLASSES, val: v[0] },
        { idx: 1, label: 'Zar Sayısı (v1)', kind: 'number', val: v[1] },
        { idx: 2, label: 'Zar Yüzü (v2)', kind: 'number', val: v[2] },
        { idx: 3, label: 'Saldırı Türü (Attack)', kind: 'select', options: ATTACK_TYPES, val: v[3] },
        { idx: 4, label: 'Silah Bayrakları (Flags)', kind: 'flags', flagTable: WEAPON_FLAGS, val: v[4] },
      ];
    case 'armor':
      return [
        { idx: 0, label: 'Delici AC (Pierce)', kind: 'number', val: v[0] },
        { idx: 1, label: 'Ezici AC (Bash)', kind: 'number', val: v[1] },
        { idx: 2, label: 'Kesici AC (Slash)', kind: 'number', val: v[2] },
        { idx: 3, label: 'Büyü AC (Exotic)', kind: 'number', val: v[3] },
        { idx: 4, label: 'Ekstra (v4)', kind: 'number', val: v[4] },
      ];
    case 'container':
      return [
        { idx: 0, label: 'Kapasite (Weight Cap)', kind: 'number', val: v[0] },
        { idx: 1, label: 'Kap Bayrakları (Flags)', kind: 'text', val: v[1] },
        { idx: 2, label: 'Anahtar VNUM (Key)', kind: 'number', val: v[2] },
        { idx: 3, label: 'Maks. Eşya Ağırlığı', kind: 'number', val: v[3] },
        { idx: 4, label: 'Ağırlık Çarpanı (%)', kind: 'number', val: v[4] },
      ];
    case 'drink':
    case 'fountain':
      return [
        { idx: 0, label: 'Kapasite', kind: 'number', val: v[0] },
        { idx: 1, label: 'Mevcut Miktar', kind: 'number', val: v[1] },
        { idx: 2, label: 'Sıvı Türü (Liquid)', kind: 'select', options: LIQUIDS, val: v[2] },
        { idx: 3, label: 'Zehirli mi? (0/1)', kind: 'number', val: v[3] },
        { idx: 4, label: 'Ekstra (v4)', kind: 'number', val: v[4] },
      ];
    case 'wand':
    case 'staff':
      return [
        { idx: 0, label: 'Büyü Seviyesi', kind: 'number', val: v[0] },
        { idx: 1, label: 'Maks. Şarj', kind: 'number', val: v[1] },
        { idx: 2, label: 'Kalan Şarj', kind: 'number', val: v[2] },
        { idx: 3, label: 'Büyü (Spell)', kind: 'text', val: v[3] },
        { idx: 4, label: 'Ekstra (v4)', kind: 'number', val: v[4] },
      ];
    case 'potion':
    case 'pill':
    case 'scroll':
      return [
        { idx: 0, label: 'Büyü Seviyesi', kind: 'number', val: v[0] },
        { idx: 1, label: 'Büyü 1', kind: 'text', val: v[1] },
        { idx: 2, label: 'Büyü 2', kind: 'text', val: v[2] },
        { idx: 3, label: 'Büyü 3', kind: 'text', val: v[3] },
        { idx: 4, label: 'Büyü 4', kind: 'text', val: v[4] },
      ];
    case 'light':
      return [
        { idx: 0, label: 'Kullanılmayan (v0)', kind: 'number', val: v[0] },
        { idx: 1, label: 'Kullanılmayan (v1)', kind: 'number', val: v[1] },
        { idx: 2, label: 'Süre (-1 = Sonsuz)', kind: 'number', val: v[2] },
        { idx: 3, label: 'v3', kind: 'number', val: v[3] },
        { idx: 4, label: 'v4', kind: 'number', val: v[4] },
      ];
    case 'food':
      return [
        { idx: 0, label: 'Doyurma Süresi', kind: 'number', val: v[0] },
        { idx: 1, label: 'Açlık Değeri', kind: 'number', val: v[1] },
        { idx: 2, label: 'v2', kind: 'number', val: v[2] },
        { idx: 3, label: 'Zehirli mi? (0/1)', kind: 'number', val: v[3] },
        { idx: 4, label: 'v4', kind: 'number', val: v[4] },
      ];
    case 'portal':
      return [
        { idx: 0, label: 'Şarj (0 = Sınırsız)', kind: 'number', val: v[0] },
        { idx: 1, label: 'Çıkış Bayrakları', kind: 'text', val: v[1] },
        { idx: 2, label: 'Geçit Bayrakları', kind: 'text', val: v[2] },
        { idx: 3, label: 'Hedef Oda VNUM', kind: 'number', val: v[3] },
        { idx: 4, label: 'v4', kind: 'number', val: v[4] },
      ];
    case 'money':
      return [
        { idx: 0, label: 'Gümüş (Silver)', kind: 'number', val: v[0] },
        { idx: 1, label: 'Altın (Gold)', kind: 'number', val: v[1] },
        { idx: 2, label: 'v2', kind: 'number', val: v[2] },
        { idx: 3, label: 'v3', kind: 'number', val: v[3] },
        { idx: 4, label: 'v4', kind: 'number', val: v[4] },
      ];
    case 'furniture':
      return [
        { idx: 0, label: 'Maks. Kişi', kind: 'number', val: v[0] },
        { idx: 1, label: 'Maks. Ağırlık', kind: 'number', val: v[1] },
        { idx: 2, label: 'Mobilya Bayrakları', kind: 'text', val: v[2] },
        { idx: 3, label: 'YP Yenileme (%)', kind: 'number', val: v[3] },
        { idx: 4, label: 'Mana Yenileme (%)', kind: 'number', val: v[4] },
      ];
    default:
      return [0, 1, 2, 3, 4].map((idx) => ({
        idx,
        label: `Değer ${idx} (v${idx})`,
        kind: 'text',
        val: v[idx],
      }));
  }
}
