// Complete Mangus .are parser mirroring mangus/src/db.c and mangus/src/db2.c
import { itemTypeNameById, parseFlagToBigInt } from './mangusTables.js';

class AreReader {
  constructor(text) {
    this.text = text;
    this.pos = 0;
    this.len = this.text.length;
  }

  eof() {
    return this.pos >= this.len;
  }

  peek() {
    return this.pos < this.len ? this.text[this.pos] : '';
  }

  getc() {
    if (this.pos >= this.len) return null;
    const ch = this.text[this.pos++];
    if (ch !== '\r') return ch;
    if (this.text[this.pos] === '\n') this.pos++;
    return '\n';
  }

  ungetc() {
    if (this.pos > 0) this.pos--;
    if (this.text[this.pos] === '\n' && this.text[this.pos - 1] === '\r') this.pos--;
  }

  isSpace(ch) {
    return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\v' || ch === '\f';
  }

  skipSpaces() {
    while (this.pos < this.len && this.isSpace(this.text[this.pos])) {
      this.pos++;
    }
  }

  freadLetter() {
    this.skipSpaces();
    return this.getc();
  }

  freadWord() {
    this.skipSpaces();
    if (this.eof()) return null;
    const first = this.getc();
    if (first === "'" || first === '"') {
      const quote = first;
      let out = '';
      while (!this.eof()) {
        const c = this.getc();
        if (c === quote) break;
        out += c;
      }
      return out;
    }
    let out = first;
    while (!this.eof()) {
      const c = this.getc();
      if (this.isSpace(c)) {
        this.ungetc();
        break;
      }
      out += c;
    }
    return out;
  }

  // Reads a word or pipe-joined token like "128|8192" or "ABJKWe" or "-1"
  freadTokenRaw() {
    this.skipSpaces();
    if (this.eof()) return '';
    let out = '';
    while (!this.eof()) {
      const c = this.getc();
      if (this.isSpace(c)) {
        this.ungetc();
        break;
      }
      out += c;
    }
    return out;
  }

  freadNumber() {
    this.skipSpaces();
    if (this.eof()) return 0;
    let sign = 1;
    let c = this.getc();
    if (c === '+') {
      c = this.getc();
    } else if (c === '-') {
      sign = -1;
      c = this.getc();
    }
    let numStr = '';
    while (c !== null && c >= '0' && c <= '9') {
      numStr += c;
      c = this.getc();
    }
    if (!numStr) throw new Error(`Satır ${this.text.slice(0, this.pos).split('\n').length}: sayı bekleniyordu.`);
    let num = Number(numStr) * sign;
    if (c === '|') {
      num += this.freadNumber();
    } else if (c !== null && c !== ' ') {
      this.ungetc();
    }
    return num;
  }

  freadFlagRaw() {
    // Reads a flag token (e.g., "ABTVe", "0", "128|8192", "4|8|16")
    return this.freadTokenRaw();
  }

  freadString() {
    this.skipSpaces();
    if (this.eof()) return '';
    let c = this.getc();
    if (c === '~') return '';
    let out = '';
    while (c !== null) {
      if (c === '~') {
        return out;
      }
      out += c;
      c = this.getc();
    }
    throw new Error('Metnin sonunda ~ eksik.');
  }

  freadStringEol() {
    this.skipSpaces();
    if (this.eof()) return '';
    let out = '';
    while (!this.eof()) {
      const c = this.getc();
      if (c === '\n') break;
      out += c;
    }
    return out;
  }

  freadToEol() {
    let rest = '';
    while (!this.eof()) {
      const c = this.getc();
      if (c === '\n') break;
      rest += c;
    }
    return rest;
  }
}

export function createEmptyArea(filename = 'yeni_bolge.are') {
  return {
    filename,
    sectionOrder: ['AREADATA', 'NEW_MOBILES', 'NEW_OBJECTS', 'ROOMS', 'RESETS', 'SHOPS', 'SPECIALS'],
    areaData: {
      Filename: filename,
      Name: 'Yeni Bölge',
      Builder: 'Mangus',
      Translator: '',
      Language: 'Türkçe',
      Lowlevel: 1,
      Highlevel: 100,
      Minvnum: 10000,
      Maxvnum: 10099,
      Path: '',
      Yonelim_iyi: 33,
      Yonelim_yansiz: 34,
      Yonelim_kem: 33,
      extraKeys: [],
    },
    areaFlag: null,
    resetMessage: null,
    helps: [],
    socials: [],
    mobiles: [],
    objectSectionKind: 'NEW_OBJECTS',
    objects: [],
    rooms: [],
    resets: [],
    shops: [],
    specials: [],
    omprogs: [],
    practicers: [],
    olimits: [],
    warnings: [],
  };
}

function parseAreaData(reader, warnings) {
  const data = {
    Filename: '',
    Name: '',
    Builder: '',
    Translator: '',
    Language: '',
    Lowlevel: 0,
    Highlevel: 0,
    Minvnum: 0,
    Maxvnum: 0,
    Path: '',
    Yonelim_iyi: 33,
    Yonelim_yansiz: 34,
    Yonelim_kem: 33,
    extraKeys: [],
  };
  const strKeys = new Set(['Filename', 'Name', 'Builder', 'Translator', 'Language', 'Path']);
  const numKeys = new Set(['Lowlevel', 'Highlevel', 'Minvnum', 'Maxvnum', 'Yonelim_iyi', 'Yonelim_yansiz', 'Yonelim_kem']);

  while (!reader.eof()) {
    const word = reader.freadWord();
    if (!word || word.toUpperCase() === 'END') break;

    const canonical =
      [...strKeys, ...numKeys].find((k) => k.toLowerCase() === word.toLowerCase()) || null;

    if (canonical && strKeys.has(canonical)) {
      data[canonical] = reader.freadString();
    } else if (canonical && numKeys.has(canonical)) {
      data[canonical] = reader.freadNumber();
    } else {
      const rest = reader.freadToEol().trim();
      warnings.push(`AREADATA bilinmeyen anahtar: ${word} ${rest}`);
      data.extraKeys.push({ key: word, raw: rest });
    }
  }
  return data;
}

function parseHelps(reader) {
  const helps = [];
  while (!reader.eof()) {
    const level = reader.freadNumber();
    const keyword = reader.freadString();
    if (keyword.startsWith('$')) break;
    const text = reader.freadString();
    helps.push({ level, keyword, text });
  }
  return helps;
}

function parseSocials(reader) {
  const socials = [];
  const fields = [
    'charNoArg',
    'othersNoArg',
    'charFound',
    'othersFound',
    'victFound',
    'charNotFound',
    'charAuto',
    'othersAuto',
  ];
  while (!reader.eof()) {
    const name = reader.freadWord();
    if (!name || name === '#0') break;
    const restHeader = reader.freadToEol().trim();
    const social = {
      name,
      headerExtra: restHeader,
      charNoArg: '',
      othersNoArg: '',
      charFound: '',
      othersFound: '',
      victFound: '',
      charNotFound: '',
      charAuto: '',
      othersAuto: '',
      fieldCount: 8,
      earlyStop: false,
    };
    let count = 0;
    for (let i = 0; i < fields.length; i++) {
      const line = reader.freadStringEol();
      if (line === '#') {
        social.earlyStop = true;
        break;
      }
      social[fields[i]] = line;
      count++;
    }
    social.fieldCount = count;
    socials.push(social);
  }
  return socials;
}

function parseVnumHeader(reader) {
  const letter = reader.freadLetter();
  if (letter !== '#') {
    throw new Error(`Beklenen '#' yerine '${letter}' okundu.`);
  }
  const start = reader.pos - 1;
  const vnum = reader.freadNumber();
  reader.section?.records.push({ start, vnum });
  return vnum;
}

function parseNewMobiles(reader) {
  const mobiles = [];
  while (!reader.eof()) {
    const vnum = parseVnumHeader(reader);
    if (vnum === 0) break;
    const keywords = reader.freadString();
    const shortDescr = reader.freadString();
    const longDescr = reader.freadString();
    const description = reader.freadString();
    const race = reader.freadString();
    const actFlags = reader.freadFlagRaw();
    const affectedFlags = reader.freadFlagRaw();
    const level = reader.freadNumber();
    mobiles.push({
      vnum,
      keywords,
      shortDescr,
      longDescr,
      description,
      race,
      actFlags,
      affectedFlags,
      level,
    });
  }
  return mobiles;
}

function parseObjTail(reader, allowF) {
  const affects = [];
  const extraDescr = [];
  while (!reader.eof()) {
    const letter = reader.freadLetter();
    if (!letter) break;
    if (letter === 'A') {
      const location = reader.freadNumber();
      const modifier = reader.freadNumber();
      affects.push({ kind: 'A', where: null, location, modifier, bitvector: '0' });
    } else if (letter === 'F' && allowF) {
      const where = reader.freadLetter();
      const location = reader.freadNumber();
      const modifier = reader.freadNumber();
      const bitvector = reader.freadFlagRaw();
      affects.push({ kind: 'F', where, location, modifier, bitvector });
    } else if (letter === 'E') {
      const keyword = reader.freadString();
      const description = reader.freadString();
      extraDescr.push({ keyword, description });
    } else {
      reader.ungetc();
      break;
    }
  }
  return { affects, extraDescr };
}

function parseNewObjects(reader, sectionKind) {
  const objects = [];
  while (!reader.eof()) {
    const vnum = parseVnumHeader(reader);
    if (vnum === 0) break;
    const keywords = reader.freadString();
    const shortDescr = reader.freadString();
    const description = reader.freadString();
    const material = reader.freadString();
    const itemTypeRaw = reader.freadWord();
    const itemType = itemTypeRaw?.toLowerCase();
    const extraFlags = reader.freadFlagRaw();
    const wearFlags = reader.freadFlagRaw();

    const values = [];
    for (let i = 0; i < 5; i++) {
      // Mangus reads the capacities numerically, even when the liquid follows without a space.
      const isCapacity = (itemType === 'drink' || itemType === 'fountain') && i < 2;
      values.push(isCapacity ? String(reader.freadNumber()) : reader.freadWord());
    }

    const level = reader.freadNumber();
    const weight = reader.freadNumber();
    const cost = reader.freadNumber();
    const condition = reader.freadLetter() || 'P';
    const { affects, extraDescr } = parseObjTail(reader, true);

    objects.push({
      vnum,
      format: 'new',
      randomObject: sectionKind === 'NEW_OBJECTS',
      keywords,
      shortDescr,
      description,
      actionDescr: '',
      material,
      itemType,
      extraFlags,
      wearFlags,
      values,
      level,
      weight,
      cost,
      costPerDay: 0,
      condition,
      affects,
      extraDescr,
    });
  }
  return objects;
}

function parseOldObjects(reader, sectionKind) {
  const objects = [];
  while (!reader.eof()) {
    const vnum = parseVnumHeader(reader);
    if (vnum === 0) break;
    const keywords = reader.freadString();
    const shortDescr = reader.freadString();
    const description = reader.freadString();
    const actionDescr = reader.freadString();
    const itemTypeNum = reader.freadNumber();
    const itemType = itemTypeNameById(itemTypeNum);
    const extraFlags = reader.freadFlagRaw();
    const wearFlags = reader.freadFlagRaw();

    const values = [
      String(reader.freadNumber()),
      String(reader.freadNumber()),
      String(reader.freadNumber()),
      String(reader.freadNumber()),
      '0',
    ];

    const weight = reader.freadNumber();
    const cost = reader.freadNumber();
    const costPerDay = reader.freadNumber();
    const { affects, extraDescr } = parseObjTail(reader, false);

    objects.push({
      vnum,
      format: 'old',
      randomObject: sectionKind === 'NEW_OBJOLD',
      keywords,
      shortDescr,
      description,
      actionDescr,
      material: '',
      itemType,
      extraFlags,
      wearFlags,
      values,
      level: 0,
      weight,
      cost,
      costPerDay,
      condition: 'P',
      affects,
      extraDescr,
    });
  }
  return objects;
}

function parseRooms(reader) {
  const rooms = [];
  while (!reader.eof()) {
    const vnum = parseVnumHeader(reader);
    if (vnum === 0) break;
    const name = reader.freadString();
    const description = reader.freadString();
    const areaNumber = reader.freadNumber();
    const roomFlags = reader.freadFlagRaw();
    const sectorType = reader.freadNumber();

    const room = {
      vnum,
      name,
      description,
      areaNumber,
      roomFlags,
      sectorType,
      healRate: 100,
      manaRate: 100,
      owner: '',
      exits: [],
      extraDescr: [],
    };

    while (!reader.eof()) {
      const letter = reader.freadLetter();
      if (!letter || letter === 'S') break;
      if (letter === 'H') {
        room.healRate = reader.freadNumber();
      } else if (letter === 'M') {
        room.manaRate = reader.freadNumber();
      } else if (letter === 'D') {
        const dir = reader.freadNumber();
        const exitDesc = reader.freadString();
        const keyword = reader.freadString();
        const locks = reader.freadNumber();
        const key = reader.freadNumber();
        const toVnum = reader.freadNumber();
        room.exits.push({
          dir,
          description: exitDesc,
          keyword,
          locks,
          key,
          toVnum,
        });
      } else if (letter === 'E') {
        const keyword = reader.freadString();
        const edDesc = reader.freadString();
        room.extraDescr.push({ keyword, description: edDesc });
      } else if (letter === 'O') {
        room.owner = reader.freadString();
      }
    }

    rooms.push(room);
  }
  return rooms;
}

function extractInlineComment(restOfLine) {
  const idx = restOfLine.indexOf('*');
  if (idx === -1) return '';
  return restOfLine.slice(idx + 1).trim();
}

function parseResets(reader) {
  const resets = [];
  while (!reader.eof()) {
    const letter = reader.freadLetter();
    if (!letter || letter === 'S') break;
    if (letter === '*') {
      const text = reader.freadToEol().trim();
      resets.push({ command: '*', comment: text });
      continue;
    }
    const ifFlag = reader.freadNumber();
    const arg1 = reader.freadNumber();
    const arg2 = reader.freadNumber();
    const arg3 = letter === 'G' || letter === 'R' ? 0 : reader.freadNumber();
    const arg4 = letter === 'P' || letter === 'M' ? reader.freadNumber() : 0;
    const tail = reader.freadToEol();
    const comment = extractInlineComment(tail);
    resets.push({ command: letter, ifFlag, arg1, arg2, arg3, arg4, comment });
  }
  return resets;
}

function parseShops(reader) {
  const shops = [];
  while (!reader.eof()) {
    const keeper = reader.freadNumber();
    if (keeper === 0) break;
    const buyTypes = [];
    for (let i = 0; i < 5; i++) buyTypes.push(reader.freadNumber());
    const profitBuy = reader.freadNumber();
    const profitSell = reader.freadNumber();
    const openHour = reader.freadNumber();
    const closeHour = reader.freadNumber();
    const tail = reader.freadToEol();
    shops.push({
      keeper,
      buyTypes,
      profitBuy,
      profitSell,
      openHour,
      closeHour,
      comment: extractInlineComment(tail),
    });
  }
  return shops;
}

function parseDirectives(reader, validLetters) {
  const items = [];
  while (!reader.eof()) {
    const letter = reader.freadLetter();
    if (!letter || letter === 'S') break;
    if (letter === '*') {
      const comment = reader.freadToEol().trim();
      items.push({ letter: '*', comment });
      continue;
    }
    if (!validLetters.includes(letter)) {
      reader.freadToEol();
      continue;
    }
    const vnum = reader.freadNumber();
    const word1 = reader.freadWord();
    const word2 = validLetters === 'OM' ? reader.freadWord() : null;
    const tail = reader.freadToEol();
    items.push({
      letter,
      vnum,
      arg1: word1,
      arg2: word2,
      comment: extractInlineComment(tail),
    });
  }
  return items;
}

function parseOlimits(reader) {
  const limits = [];
  while (!reader.eof()) {
    const letter = reader.freadLetter();
    if (!letter || letter === 'S') break;
    if (letter === '*') {
      limits.push({ letter: '*', comment: reader.freadToEol().trim() });
      continue;
    }
    const vnum = reader.freadNumber();
    const limit = reader.freadNumber();
    const tail = reader.freadToEol();
    limits.push({ letter, vnum, limit, comment: extractInlineComment(tail) });
  }
  return limits;
}

export function parseAreFile(content, filename = 'unknown.are', sections) {
  const reader = new AreReader(content);
  const warnings = [];
  const parsed = createEmptyArea(filename);
  parsed.areaData = null;
  parsed.sectionOrder = [];
  parsed.warnings = warnings;
  parsed.objectSectionKind = null;

  let terminated = false;
  while (!reader.eof()) {
    const ch = reader.freadLetter();
    if (ch === null) break;
    if (ch !== '#') {
      throw new Error(`${filename}: Bölüm başlangıcı '#' beklenirken '${ch}' bulundu.`);
    }
    const start = reader.pos - 1;
    const section = reader.freadWord()?.toUpperCase();
    if (sections) {
      reader.section = { name: section, start, records: [] };
      sections.push(reader.section);
    }
    if (section === '$') {
      terminated = true;
      break;
    }
    if (!section) throw new Error('Bölüm adı eksik.');

    const upper = section.toUpperCase();
    parsed.sectionOrder.push(upper);

    switch (upper) {
      case 'AREADATA':
        parsed.areaData = parseAreaData(reader, warnings);
        break;
      case 'FLAG':
        parsed.areaFlag = reader.freadFlagRaw();
        break;
      case 'RESETMESSAGE':
        parsed.resetMessage = reader.freadString();
        break;
      case 'HELPS':
        parsed.helps.push(...parseHelps(reader));
        break;
      case 'SOCIALS':
        parsed.socials.push(...parseSocials(reader));
        break;
      case 'NEW_MOBILES':
        parsed.mobiles.push(...parseNewMobiles(reader));
        break;
      case 'OBJECTS':
      case 'NEW_OBJECTS':
        parsed.objectSectionKind = upper;
        parsed.objects.push(...parseNewObjects(reader, upper));
        break;
      case 'OBJOLD':
      case 'NEW_OBJOLD':
        parsed.objectSectionKind = upper;
        parsed.objects.push(...parseOldObjects(reader, upper));
        break;
      case 'ROOMS':
        parsed.rooms.push(...parseRooms(reader));
        break;
      case 'RESETS':
        parsed.resets.push(...parseResets(reader));
        break;
      case 'SHOPS':
        parsed.shops.push(...parseShops(reader));
        break;
      case 'SPECIALS':
        for (const item of parseDirectives(reader, 'M')) {
          if (item.letter === '*') {
            parsed.specials.push({ isComment: true, comment: item.comment });
          } else {
            parsed.specials.push({
              isComment: false,
              vnum: item.vnum,
              specFun: item.arg1,
              comment: item.comment,
            });
          }
        }
        break;
      case 'OMPROGS':
        for (const item of parseDirectives(reader, 'OM')) {
          if (item.letter === '*') {
            parsed.omprogs.push({ isComment: true, comment: item.comment });
          } else {
            parsed.omprogs.push({
              isComment: false,
              kind: item.letter,
              vnum: item.vnum,
              progType: item.arg1,
              progName: item.arg2,
              comment: item.comment,
            });
          }
        }
        break;
      case 'PRACTICERS':
        for (const item of parseDirectives(reader, 'M')) {
          if (item.letter === '*') {
            parsed.practicers.push({ isComment: true, comment: item.comment });
          } else {
            parsed.practicers.push({
              isComment: false,
              vnum: item.vnum,
              group: item.arg1,
              comment: item.comment,
            });
          }
        }
        break;
      case 'OLIMITS':
        for (const item of parseOlimits(reader)) {
          if (item.letter === '*') {
            parsed.olimits.push({ isComment: true, comment: item.comment });
          } else {
            parsed.olimits.push({
              isComment: false,
              vnum: item.vnum,
              limit: item.limit,
              comment: item.comment,
            });
          }
        }
        break;
      default:
        throw new Error(`Bilinmeyen bölüm: #${section}`);
    }
  }

  if (!terminated) throw new Error(`${filename}: Dosya sonu (#$) eksik.`);

  // Ensure default objectSectionKind if empty
  if (!parsed.objectSectionKind) {
    parsed.objectSectionKind = 'NEW_OBJECTS';
  }

  return parsed;
}

export function normalizeFlagMask(flagStr) {
  return parseFlagToBigInt(flagStr);
}
