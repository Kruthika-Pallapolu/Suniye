const numberWords = new Map([
  ['zero', 0], ['oh', 0], ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5],
  ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10], ['eleven', 11],
  ['twelve', 12], ['thirteen', 13], ['fourteen', 14], ['fifteen', 15], ['sixteen', 16],
  ['seventeen', 17], ['eighteen', 18], ['nineteen', 19], ['twenty', 20], ['thirty', 30],
  ['forty', 40], ['fourty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70],
  ['eighty', 80], ['ninety', 90],
]);

// Telugu counter announcements use both cardinal and ordinal forms. Keep these
// separate from token labels so a token number can never be mistaken for a counter.
const teluguNumberWords = new Map([
  ['సున్నా', 0], ['ఒకటి', 1], ['ఒకటో', 1], ['మొదటి', 1], ['మొదటో', 1],
  ['రెండు', 2], ['రెండో', 2], ['రెండవ', 2], ['మూడు', 3], ['మూడో', 3], ['మూడవ', 3],
  ['నాలుగు', 4], ['నాలుగో', 4], ['నాలుగవ', 4], ['ఐదు', 5], ['ఐదో', 5], ['ఐదవ', 5],
  ['ఆరు', 6], ['ఆరో', 6], ['ఆరవ', 6], ['ఏడు', 7], ['ఏడో', 7], ['ఏడవ', 7],
  ['ఎనిమిది', 8], ['ఎనిమిదో', 8], ['ఎనిమిదవ', 8], ['తొమ్మిది', 9], ['తొమ్మిదో', 9], ['తొమ్మిదవ', 9],
  ['పది', 10], ['పదో', 10], ['పదవ', 10], ['పదకొండు', 11], ['పదకొండో', 11], ['పన్నెండు', 12], ['పన్నెండో', 12],
  ['పదమూడు', 13], ['పదమూడో', 13], ['పద్నాలుగు', 14], ['పద్నాలుగో', 14], ['పదిహేను', 15], ['పదిహేనో', 15],
  ['పదహారు', 16], ['పదహారో', 16], ['పదిహేడు', 17], ['పదిహేడో', 17], ['పద్దెనిమిది', 18], ['పద్దెనిమిదో', 18],
  ['పంతొమ్మిది', 19], ['పంతొమ్మిదో', 19], ['ఇరవై', 20], ['ఇరవయ్యో', 20], ['ముప్పై', 30], ['ముప్పయ్యో', 30],
  ['నలభై', 40], ['నలభయ్యో', 40], ['యాభై', 50], ['యాభయ్యో', 50], ['అరవై', 60], ['అరవయ్యో', 60],
  ['డెబ్బై', 70], ['డెబ్బయ్యో', 70], ['ఎనభై', 80], ['ఎనభయ్యో', 80], ['తొంభై', 90], ['తొంభయ్యో', 90],
]);
const ordinalNumberWords = new Map([
  ['first', 1], ['second', 2], ['third', 3], ['fourth', 4], ['fifth', 5],
  ['sixth', 6], ['seventh', 7], ['eighth', 8], ['ninth', 9], ['tenth', 10],
]);

// Common public-announcement number vocabulary across Suniye's supported
// interface languages. Map both cardinal and ordinal/inflected forms to values.
const localizedNumberWords = new Map([
  ['సున్నా', 0], ['ఒకటి', 1], ['మొదటి', 1], ['ఒకటో', 1], ['రెండు', 2], ['రెండో', 2], ['రెండవ', 2],
  ['మూడు', 3], ['మూడో', 3], ['మూడవ', 3], ['నాలుగు', 4], ['నాలుగో', 4], ['నాలుగవ', 4], ['ఐదు', 5], ['ఐదో', 5], ['ఐదవ', 5],
  ['ఆరు', 6], ['ఆరో', 6], ['ఆరవ', 6], ['ఏడు', 7], ['ఏడో', 7], ['ఏడవ', 7], ['ఎనిమిది', 8], ['ఎనిమిదో', 8], ['ఎనిమిదవ', 8],
  ['తొమ్మిది', 9], ['తొమ్మిదో', 9], ['తొమ్మిదవ', 9], ['పది', 10], ['పదో', 10], ['పదకొండు', 11], ['పన్నెండు', 12], ['పన్నెండో', 12],
  ['పదమూడు', 13], ['పద్నాలుగు', 14], ['పదిహేను', 15], ['పదహారు', 16], ['పదిహేడు', 17], ['పద్దెనిమిది', 18], ['పంతొమ్మిది', 19], ['ఇరవై', 20],
  ['ముప్పై', 30], ['నలభై', 40], ['యాభై', 50], ['అరవై', 60], ['డెబ్బై', 70], ['ఎనభై', 80], ['తొంభై', 90],
  ['शून्य', 0], ['एक', 1], ['पहला', 1], ['पहली', 1], ['पहले', 1], ['दो', 2], ['दूसरा', 2], ['दूसरी', 2], ['दूसरे', 2],
  ['तीन', 3], ['तीसरा', 3], ['तीसरी', 3], ['तीसरे', 3], ['चार', 4], ['चौथा', 4], ['चौथी', 4], ['पांच', 5], ['पाँच', 5], ['पांचवां', 5], ['पाँचवां', 5], ['पांचवी', 5], ['छह', 6], ['छः', 6], ['छठा', 6], ['छठी', 6], ['सात', 7], ['सातवां', 7], ['आठ', 8], ['आठवां', 8], ['नौ', 9], ['नौवां', 9], ['दस', 10], ['दसवां', 10], ['ग्यारह', 11], ['बारह', 12], ['तेरह', 13], ['चौदह', 14], ['पंद्रह', 15], ['पन्द्रह', 15], ['सोलह', 16], ['सत्रह', 17], ['अठारह', 18], ['उन्नीस', 19], ['बीस', 20], ['इक्कीस', 21], ['बाईस', 22], ['तेईस', 23], ['चौबीस', 24], ['पच्चीस', 25], ['छब्बीस', 26], ['सत्ताईस', 27], ['अट्ठाईस', 28], ['उनतीस', 29], ['तीस', 30], ['चालीस', 40], ['पचास', 50], ['साठ', 60], ['सत्तर', 70], ['अस्सी', 80], ['नब्बे', 90],
  ['एकवचन', 1], ['एकटा', 1], ['दोन', 2], ['दुसरा', 2], ['तिसरा', 3], ['तिसऱ्या', 3], ['तीन', 3], ['चौथा', 4], ['पाच', 5], ['पाचवा', 5], ['सहा', 6], ['सात', 7], ['आठ', 8], ['नऊ', 9], ['दहा', 10], ['अकरा', 11], ['बारा', 12], ['तेरा', 13], ['चौदा', 14], ['पंधरा', 15], ['सोळा', 16], ['सतरा', 17], ['अठरा', 18], ['एकोणीस', 19], ['वीस', 20], ['तीस', 30], ['चाळीस', 40], ['पन्नास', 50], ['साठ', 60], ['सत्तर', 70], ['ऐंशी', 80], ['नव्वद', 90],
  ['ஒன்று', 1], ['முதல்', 1], ['முதலாவது', 1], ['இரண்டு', 2], ['இரண்டாவது', 2], ['மூன்று', 3], ['மூன்றாவது', 3], ['மூன்றாம்', 3], ['நான்கு', 4], ['நான்காவது', 4], ['ஐந்து', 5], ['ஐந்தாவது', 5], ['ஐந்தாம்', 5], ['ஆறு', 6], ['ஆறாவது', 6], ['ஏழு', 7], ['ஏழாவது', 7], ['எட்டு', 8], ['எட்டாவது', 8], ['ஒன்பது', 9], ['ஒன்பதாவது', 9], ['பத்து', 10], ['பத்தாவது', 10], ['பதினொன்று', 11], ['பன்னிரண்டு', 12], ['பதின்மூன்று', 13], ['பதினான்கு', 14], ['பதினைந்து', 15], ['பதினாறு', 16], ['பதினேழு', 17], ['பதினெட்டு', 18], ['பத்தொன்பது', 19], ['இருபது', 20], ['முப்பது', 30], ['நாற்பது', 40], ['ஐம்பது', 50], ['அறுபது', 60], ['எழுபது', 70], ['எண்பது', 80], ['தொண்ணூறு', 90],
  ['ಒಂದು', 1], ['ಮೊದಲ', 1], ['ಮೊದಲನೇ', 1], ['ಎರಡು', 2], ['ಎರಡನೇ', 2], ['ಮೂರು', 3], ['ಮೂರನೇ', 3], ['ಮೂರನೆಯ', 3], ['ನಾಲ್ಕು', 4], ['ನಾಲ್ಕನೇ', 4], ['ಐದು', 5], ['ಐದನೇ', 5], ['ಆರು', 6], ['ಆರನೇ', 6], ['ಏಳು', 7], ['ಏಳನೇ', 7], ['ಎಂಟು', 8], ['ಎಂಟನೇ', 8], ['ಒಂಬತ್ತು', 9], ['ಒಂಬತ್ತನೇ', 9], ['ಹತ್ತು', 10], ['ಹತ್ತನೇ', 10], ['ಹನ್ನೊಂದು', 11], ['ಹನ್ನೆರಡು', 12], ['ಹದಿಮೂರು', 13], ['ಹದಿನಾಲ್ಕು', 14], ['ಹದಿನೈದು', 15], ['ಹದಿನಾರು', 16], ['ಹದಿನೇಳು', 17], ['ಹದಿನೆಂಟು', 18], ['ಹತ್ತೊಂಬತ್ತು', 19], ['ಇಪ್ಪತ್ತು', 20], ['ಮೂವತ್ತು', 30], ['ನಲವತ್ತು', 40], ['ಐವತ್ತು', 50], ['ಅರವತ್ತು', 60], ['ಎಪ್ಪತ್ತು', 70], ['ಎಂಬತ್ತು', 80], ['ತೊಂಬತ್ತು', 90],
  ['ഒന്ന്', 1], ['ഒന്നാം', 1], ['രണ്ട്', 2], ['രണ്ടാം', 2], ['മൂന്ന്', 3], ['മൂന്നാം', 3], ['നാല്', 4], ['നാലാം', 4], ['അഞ്ച്', 5], ['അഞ്ചാം', 5], ['ആറ്', 6], ['ആറാം', 6], ['ഏഴ്', 7], ['ഏഴാം', 7], ['എട്ട്', 8], ['എട്ടാം', 8], ['ഒമ്പത്', 9], ['ഒമ്പതാം', 9], ['പത്ത്', 10], ['പത്താം', 10], ['പതിനൊന്ന്', 11], ['പന്ത്രണ്ട്', 12], ['പതിമൂന്ന്', 13], ['പതിനാല്', 14], ['പതിനഞ്ച്', 15], ['പതിനാറ്', 16], ['പതിനേഴ്', 17], ['പതിനെട്ട്', 18], ['പത്തൊമ്പത്', 19], ['ഇരുപത്', 20], ['മുപ്പത്', 30], ['നാൽപ്പത്', 40], ['അൻപത്', 50], ['അറുപത്', 60], ['എഴുപത്', 70], ['എൺപത്', 80], ['തൊണ്ണൂറ്', 90],
]);
for (const [word, value] of localizedNumberWords) teluguNumberWords.set(word, value);
const ordinalNumberForms = new Set([
  'first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth',
  'మొదటి','మొదటో','ఒకటో','రెండో','రెండవ','మూడో','మూడవ','నాలుగో','నాలుగవ','ఐదో','ఐదవ','ఆరో','ఆరవ','ఏడో','ఏడవ','ఎనిమిదో','ఎనిమిదవ','తొమ్మిదో','తొమ్మిదవ','పదో','పదవ','పన్నెండో','పదమూడో','పద్నాలుగో','పదిహేనో','పదహారో','పదిహేడో','పద్దెనిమిదో','పంతొమ్మిదో','ఇరవయ్యో',
  'पहला','पहली','पहले','दूसरा','दूसरी','दूसरे','तीसरा','तीसरी','तीसरे','चौथा','चौथी','पांचवां','पाँचवां','पांचवी','छठा','छठी','सातवां','आठवां','नौवां','दसवां',
  'முதல்','முதலாவது','இரண்டாவது','மூன்றாவது','மூன்றாம்','நான்காவது','ஐந்தாவது','ஐந்தாம்','ஆறாவது','ஏழாவது','எட்டாவது','ஒன்பதாவது','பத்தாவது',
  'ಮೊದಲ','ಮೊದಲನೇ','ಎರಡನೇ','ಮೂರನೇ','ಮೂರನೆಯ','ನಾಲ್ಕನೇ','ಐದನೇ','ಆರನೇ','ಏಳನೇ','ಎಂಟನೇ','ಒಂಬತ್ತನೇ','ಹತ್ತನೇ',
  'ഒന്നാം','രണ്ടാം','മൂന്നാം','നാലാം','അഞ്ചാം','ആറാം','ഏഴാം','എട്ടാം','ഒമ്പതാം','പത്താം',
  'तिसरा','तिसऱ्या','दुसरा','पाचवा','पांचवा','सातवा',
]);

const indicDigitOffsets = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];
function normalizeNativeDigits(value) {
  return Array.from(String(value || ''), character => {
    const code = character.codePointAt(0);
    const offset = indicDigitOffsets.find(start => code >= start && code <= start + 9);
    return offset === undefined ? character : String(code - offset);
  }).join('');
}

function numberFromWords(words) {
  const tokens = normalizeNativeDigits(words).toLocaleLowerCase().replace(/-/g, ' ').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  if (!tokens.length) return '';
  if (tokens.length === 1 && (teluguNumberWords.has(tokens[0]) || ordinalNumberWords.has(tokens[0]))) {
    return String(teluguNumberWords.get(tokens[0]) ?? ordinalNumberWords.get(tokens[0]));
  }
  if (/^\p{N}+$/u.test(tokens[0])) {
    const digitGroups = [];
    for (const token of tokens) {
      if (!/^\p{N}+$/u.test(token)) break;
      digitGroups.push(token);
    }
    return String(Number(digitGroups.join('')));
  }
  // Announcement identifiers are often dictated as digit groups, e.g.
  // "one twenty three" for train 123. Preserve that spoken grouping before
  // applying ordinary additive number-word parsing.
  if (tokens.length >= 2 && tokens.length <= 3
      && numberWords.has(tokens[0]) && numberWords.get(tokens[0]) > 0 && numberWords.get(tokens[0]) < 10
      && numberWords.has(tokens[1]) && numberWords.get(tokens[1]) >= 20 && numberWords.get(tokens[1]) <= 90
      && (tokens.length === 2 || (numberWords.has(tokens[2]) && numberWords.get(tokens[2]) > 0 && numberWords.get(tokens[2]) < 10))) {
    return `${numberWords.get(tokens[0])}${numberWords.get(tokens[1]) + (tokens[2] ? numberWords.get(tokens[2]) : 0)}`;
  }
  const valueFor = token => numberWords.get(token) ?? teluguNumberWords.get(token);
  if (tokens.length > 1 && tokens.every(token => valueFor(token) !== undefined && valueFor(token) < 10)) {
    return tokens.map(valueFor).join('').replace(/^0+(?=\d)/, '');
  }
  if (tokens.length === 2 && valueFor(tokens[0]) >= 20 && valueFor(tokens[0]) <= 90 && valueFor(tokens[1]) > 0 && valueFor(tokens[1]) < 10) {
    return String(valueFor(tokens[0]) + valueFor(tokens[1]));
  }

  let total = 0;
  let current = 0;
  let consumed = 0;
  for (const token of tokens) {
    if (token === 'and') {
      consumed++;
      continue;
    }
    if (numberWords.has(token)) {
      current += numberWords.get(token);
      consumed++;
      continue;
    }
    if (token === 'hundred') {
      current = Math.max(current, 1) * 100;
      consumed++;
      continue;
    }
    if (token === 'thousand') {
      total += Math.max(current, 1) * 1000;
      current = 0;
      consumed++;
      continue;
    }
    break;
  }
  return consumed ? String(total + current) : '';
}

export function normalizeSpokenNumber(value) {
  return numberFromWords(value);
}

function numberAfterLabel(text, labelPattern) {
  const match = String(text || '').match(labelPattern);
  if (!match) return '';
  const tail = String(text).slice(match.index + match[0].length);
  const tokens = normalizeNativeDigits(tail).toLocaleLowerCase().replace(/-/g, ' ').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  if (!tokens.length) return '';
  if (/^\p{N}+$/u.test(tokens[0])) {
    const digitGroups = [];
    for (const token of tokens) {
      if (!/^\p{N}+$/u.test(token)) break;
      digitGroups.push(token);
    }
    return String(Number(digitGroups.join('')));
  }
  const words = [];
  for (const token of tokens) {
    if (words.length && ordinalNumberForms.has(token)) break;
    if (numberWords.has(token) || teluguNumberWords.has(token) || localizedNumberWords.has(token) || ordinalNumberWords.has(token) || ['and', 'hundred', 'thousand'].includes(token)) words.push(token);
    else break;
  }
  return numberFromWords(words.join(' '));
}

function numberBeforeCounter(text) {
  const numberWordsPattern = [...new Set([...teluguNumberWords.keys(), ...ordinalNumberWords.keys(), ...numberWords.keys()])]
    .sort((left, right) => right.length - left.length).join('|');
  const match = String(text || '').match(new RegExp(`(?:^|[^\\p{L}\\p{N}])(${numberWordsPattern})\\s+(?:bank\\s+)?(?:counter|కౌంటర్|కౌంటరు)(?=\\s|కు|కి|లో|దగ్గర|వద్ద|[,.!?]|$)`, 'iu'));
  if (!match) return '';
  return numberWordValue(match[1]);
}

function numberWordValue(word) {
  const normalized = String(word || '').toLocaleLowerCase();
  const value = teluguNumberWords.get(normalized) ?? ordinalNumberWords.get(normalized) ?? numberWords.get(normalized);
  return value === undefined ? numberFromWords(normalized) : String(value);
}

function numberAfterTeluguCounterLabel(text) {
  const numberWordsPattern = [...teluguNumberWords.keys()].sort((left, right) => right.length - left.length).join('|');
  const match = String(text || '').match(new RegExp(`(?:కౌంటర్|కౌంటరు)\\s*(?:(?:నంబర్|నం\\.?|సంఖ్య)\\s*)?([\\p{N}]+|${numberWordsPattern})(?=\\s|$|[,.])`, 'u'));
  if (!match) return '';
  return /^\p{N}+$/u.test(match[1]) ? String(Number(match[1])) : numberWordValue(match[1]);
}

const locationTerms = {
  platform: ['platform', 'ప్లాట్‌ఫారమ్', 'ప్లాట్ఫారమ్', 'ప్లాట్ ఫారమ్', 'ప్లాట్‌ఫాం', 'వేదిక', 'प्लेटफॉर्म', 'प्लेटफ़ॉर्म', 'प्लैटफॉर्म', 'प्लॅटफॉर्म', 'फलाट', 'நடைமேடை', 'நடைமேடையில்', 'பிளாட்பாரம்', 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್', 'ಪ್ಲಾಟ್‌ಫಾರಂ', 'ಪ್ಲಾಟ್‌ಫಾರ್ಮಿನಲ್ಲಿ', 'പ്ലാറ്റ്ഫോം', 'പ്ലാറ്റ്ഫോമിൽ'],
  gate: ['gate', 'గేట్', 'गेट', 'கேட்', 'கேட்டில்', 'நுழைவாயில்', 'ಗೇಟ್', 'ಗೇಟಿನಲ್ಲಿ', 'ഗേറ്റ്', 'ഗേറ്റിൽ'],
  counter: ['counter', 'కౌంటర్', 'కౌంటరు', 'కౌంటర్‌కి', 'काउंटर', 'काउंटरवर', 'काउंटरला', 'கவுண்டர்', 'கவுண்ட்டர்', 'கவுண்டரில்', 'ಕೌಂಟರ್', 'ಕೌಂಟರಿನಲ್ಲಿ', 'ಕೌಂಟರ್‌ಗೆ', 'ಕೌಂಟರ್‌ನಲ್ಲಿ', 'കൗണ്ടർ', 'കൗണ്ടറിൽ', 'काऊंटर'],
  room: ['room', 'గది', 'గదిలో', 'గదిలోకి', 'రూమ్', 'రూములో', 'రూములోకి', 'कमरा', 'कमरे', 'कक्ष', 'रूम', 'அறை', 'அறையில்', 'ಕೊಠಡಿ', 'ಕೊಠಡಿಯಲ್ಲಿ', 'ಕೋಣೆ', 'മുറി', 'മുറിയിൽ', 'खोली', 'खोलीत'],
};
const locationNumberAliases = [...new Set([...numberWords.keys(), ...ordinalNumberWords.keys(), ...teluguNumberWords.keys()])]
  .sort((left, right) => right.length - left.length);
const locationWordToken = `(?:${locationNumberAliases.join('|')})`;
const locationNumberExpression = `(?:[\\p{N}]+(?:[\\s-]+[\\p{N}]+){0,2}|${locationWordToken}(?:[\\s-]+${locationWordToken}){0,2})`;
const locationTens = [...new Set([...numberWords, ...teluguNumberWords].filter(([, value]) => value >= 20 && value % 10 === 0).map(([word]) => word))]
  .sort((left, right) => right.length - left.length).join('|');
const locationUnits = [...new Set([...numberWords, ...teluguNumberWords].filter(([, value]) => value > 0 && value < 10).map(([word]) => word))]
  .sort((left, right) => right.length - left.length).join('|');
const locationBeforeNumberExpression = `(?:[\\p{N}]+|${locationWordToken}|(?:${locationTens})(?:[\\s-]+(?:${locationUnits}))?)`;
const numberMarkers = '(?:number|no\\.?|#|नंबर|क्रमांक|संख्या|எண்|நம்பர்|ನಂಬರ್|ಸಂಖ್ಯೆ|నంబర్|నం\\.?|సంఖ్య|നമ്പർ|നമ്പര്|ക്രമം)';

function locationPattern(terms, direction) {
  const labels = terms.slice().sort((left, right) => right.length - left.length).join('|');
  if (direction === 'after') {
    return new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}])(?:${labels})(?:\\s*(?:${numberMarkers})\\s*|\\s*)(${locationNumberExpression})(?=$|[^\\p{L}\\p{M}\\p{N}])`, 'iu');
  }
  return new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}])(${locationBeforeNumberExpression})\\s+(?:${labels})(?=$|[^\\p{L}\\p{M}\\p{N}])`, 'iu');
}

function normalizeExtractedNumber(value) {
  const normalized = normalizeNativeDigits(value);
  if (/^\p{N}+$/u.test(normalized)) return String(Number(normalized));
  return numberFromWords(normalized);
}

function extractLabeledLocation(text, kind) {
  const raw = String(text || '');
  const after = raw.match(locationPattern(locationTerms[kind], 'after'));
  if (after) return normalizeExtractedNumber(after[1]);
  const before = raw.match(locationPattern(locationTerms[kind], 'before'));
  return before ? normalizeExtractedNumber(before[1]) : '';
}

export function extractLocationDetails(text) {
  return {
    platform: extractLabeledLocation(text, 'platform'),
    gate: extractLabeledLocation(text, 'gate'),
    counter: extractLabeledLocation(text, 'counter'),
    room: extractLabeledLocation(text, 'room'),
  };
}

const extractLocations = extractLocationDetails;

function numberValue(value, label) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const labelled = numberAfterLabel(raw, label === 'room'
    ? /\b(?:consultation\s+)?room\s*(?:number|no\.?|#)?\s*/i
    : /\btoken(?:\s+number)?\s*(?:no\.?|#)?\s*/i);
  return labelled || numberFromWords(raw) || raw;
}

function personNameAfterLabel(text) {
  const match = String(text || '').match(/\b(?:doctor|dr\.?)\b\s*/iu);
  if (!match) return '';
  const tail = String(text).slice(match.index + match[0].length);
  const tokens = tail.match(/[\p{L}][\p{L}.'-]*/gu) || [];
  const ignored = new Set(['the', 'name', 'of', 'is', 'called', 'named', 'with', 'to']);
  const stop = new Set(['is', 'was', 'will', 'announced', 'announcement', 'come', 'proceed', 'please', 'room', 'number', 'token', 'in', 'at', 'on', 'and']);
  const name = [];
  for (const token of tokens) {
    const normalized = token.toLocaleLowerCase().replace(/\.$/, '');
    if (!name.length && ignored.has(normalized)) continue;
    if (stop.has(normalized)) break;
    name.push(token);
    if (name.length === 3) break;
  }
  return name.join(' ');
}

function normalizeDoctor(value) {
  return String(value || '').toLocaleLowerCase()
    .replace(/\b(?:doctor|dr\.?)\b/giu, ' ')
    .replace(/\bname\s+of\b/giu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/^the\s+/u, '')
    .trim();
}

function normalizeDepartment(value) {
  return String(value || '').toLocaleLowerCase()
    .replace(/\bdepartment\b/giu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function extractHospitalCriteria(preferences = {}) {
  const request = preferences.request || '';
  const token = numberValue(preferences.token, 'token') || numberAfterLabel(request, /\btoken(?:\s+number)?\s*(?:no\.?|#)?\s*/i);
  const room = numberValue(preferences.room, 'room') || numberAfterLabel(request, /\b(?:consultation\s+)?room\s*(?:number|no\.?|#)?\s*/i);
  const department = preferences.department || request.match(/\b(?:for|in)\s+(?:the\s+)?([\p{L}-]+)(?:\s+department)?/iu)?.[1] || '';
  const doctor = preferences.doctor || personNameAfterLabel(request);
  return {
    token: String(token || '').trim(),
    room: String(room || '').trim(),
    department: normalizeDepartment(department),
    doctor: normalizeDoctor(doctor),
  };
}

export function parseHospitalAnnouncement(text) {
  const token = numberAfterLabel(text, /\btoken(?:\s+number)?\s*(?:no\.?|#)?\s*|टोकन(?:\s*(?:नंबर|क्रमांक))?\s*|టోకెన్(?:\s*(?:నంబర్|నం\.?))?\s*|ಟೋಕನ್(?:\s*(?:ನಂಬರ್|ಸಂಖ್ಯೆ))?\s*|ടോക്കൺ(?:\s*(?:നമ്പർ|നമ്പര്))?\s*/iu);
  const room = extractLocations(text).room || numberAfterLabel(text, /\b(?:consultation\s+)?room\s*(?:number|no\.?|#)?\s*/i);
  const department = text.match(/\b([\p{L}-]+)\s+(?:department|counter|clinic|ward|desk)\b/iu)?.[1]
    || text.match(/\b(?:department|counter|clinic|ward|desk)\s+of\s+([\p{L}-]+)\b/iu)?.[1]
    || '';
  const doctor = personNameAfterLabel(text);
  return { token, room, department, doctor };
}

export function hospitalAnnouncementMatches(text, criteria = {}) {
  const texts = (Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim());
  const normalizedTexts = texts.map(value => ` ${(value.toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).join(' ')} `);
  const contains = value => !value || normalizedTexts.some(normalized => normalized.includes(` ${(String(value).toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).join(' ')} `));
  const hasCriteria = Boolean(criteria.token || criteria.room || criteria.department || criteria.doctor);
  if (!hasCriteria) return false;

  const announcements = texts.map(parseHospitalAnnouncement);
  const sameNumber = (actual, expected) => !expected || Boolean(actual && Number(actual) === Number(expected));
  const tokenValues = announcements.map(item => item.token).filter(Boolean);
  const roomValues = announcements.map(item => item.room).filter(Boolean);
  const tokenMatch = !criteria.token || tokenValues.some(value => sameNumber(value, criteria.token))
    && tokenValues.every(value => sameNumber(value, criteria.token));
  const roomMatch = !criteria.room || roomValues.some(value => sameNumber(value, criteria.room))
    && roomValues.every(value => sameNumber(value, criteria.room));
  const normalizedDoctor = normalizeDoctor(criteria.doctor);
  const announcedDoctors = announcements.map(item => normalizeDoctor(item.doctor)).filter(Boolean);
  const doctorMatch = !normalizedDoctor || contains(normalizedDoctor)
    && announcedDoctors.every(value => value === normalizedDoctor);
  // Department is a useful disambiguator when spoken, but announcements often omit it.
  // In that case a matching configured token remains sufficient. Explicit other departments do not match.
  const normalizedDepartment = normalizeDepartment(criteria.department);
  const announcedDepartments = announcements.map(item => normalizeDepartment(item.department)).filter(Boolean);
  const departmentMatch = !normalizedDepartment || contains(normalizedDepartment) || !announcedDepartments.length;
  const departmentHasConflict = Boolean(normalizedDepartment && announcedDepartments.some(value => value !== normalizedDepartment));
  return tokenMatch && roomMatch && departmentMatch && !departmentHasConflict && doctorMatch;
}

export function parseBusAnnouncement(text) {
  const raw = String(text || '');
  const bus = numberAfterLabel(raw, /\b(?:bus|route)\s*(?:number\s*)?(?:no\.?|#)?\s*|బస్సు(?:\s*(?:నంబర్|సంఖ్య))?\s*|बस(?:\s*(?:नंबर|क्रमांक))?\s*|பேருந்து(?:\s*எண்)?\s*|ಬಸ್(?:\s*ನಂಬರ್)?\s*|ಬಸ್ಸு(?:\s*ನಂಬರ್)?\s*|ബസ്(?:\s*നമ്പർ)?\s*/iu);
  const { platform } = extractLocations(raw);
  const from = raw.match(/\bfrom\s+([\p{L} .'-]+?)(?:\s+to\b|[.,]|$)/iu)?.[1]?.trim() || '';
  const to = raw.match(/\bto\s+([\p{L} .'-]+?)(?:\s+(?:is|arriving|at|will|depart)|[.,]|$)/iu)?.[1]?.trim() || '';
  return { bus, from, to, platform };
}

export function matchBusAnnouncement(text, preference = {}, analysisError = '') {
  const transcripts = [...new Set((Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim()))];
  const candidates = transcripts.map(parseBusAnnouncement);
  const first = (key) => candidates.find(candidate => candidate[key])?.[key] || '';
  const parsed = { bus: first('bus'), from: first('from'), to: first('to'), platform: first('platform') };
  const busValues = candidates.map(candidate => candidate.bus).filter(Boolean);
  const expectedBus = normalizeIdentifier(preference.bus, /bus/i);
  const busMatch = Boolean(expectedBus && parsed.bus === expectedBus && busValues.every(value => value === expectedBus));
  const fromValues = candidates.map(candidate => candidate.from).filter(Boolean);
  const toValues = candidates.map(candidate => candidate.to).filter(Boolean);
  const originMismatch = Boolean(preference.from && fromValues.length && fromValues.some(value => !exactOrUnspecifiedPreference(preference.from, value)));
  const routeMismatch = Boolean(preference.to && toValues.some(value => !exactOrUnspecifiedPreference(preference.to, value)));
  const uncertain = Boolean(busMatch && !originMismatch && !routeMismatch && preference.to && !toValues.length || busMatch && analysisError);
  return { ...parsed, matched: busMatch && !originMismatch && !routeMismatch && !uncertain, uncertain };
}

export function isBusAlertConfigured(preference = {}) {
  return Boolean(String(preference.bus || '').trim() && String(preference.to || '').trim());
}

function normalizedWords(value) {
  const normalized = String(value || '').toLocaleLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu)?.join(' ') || '';
  return normalized.replace(/\bbengaluru\b/g, 'bangalore');
}

function normalizeIdentifier(value, labelPattern) {
  const raw = String(value || '').trim();
  const label = raw.match(/^\s*(?:train|application|file|case|token)\s*(?:number|no\.?|#)?\s*/i);
  const valueWithoutLabel = label ? raw.slice(label[0].length) : raw;
  return numberFromWords(valueWithoutLabel) || (/^\d+$/.test(valueWithoutLabel) ? String(Number(valueWithoutLabel)) : valueWithoutLabel);
}

function labeledNumberValues(text, labelPattern) {
  const matches = [...String(text || '').matchAll(new RegExp(labelPattern.source, `${labelPattern.flags.replace('g', '')}g`))];
  return matches.map(match => {
    const tail = String(text).slice(match.index + match[0].length);
    const tokens = normalizeNativeDigits(tail).toLocaleLowerCase().replace(/-/g, ' ').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    if (!tokens.length) return '';
    if (/^\p{N}+$/u.test(tokens[0])) {
      const digitGroups = [];
      for (const token of tokens) {
        if (!/^\p{N}+$/u.test(token)) break;
        digitGroups.push(token);
      }
      return String(Number(digitGroups.join('')));
    }
    const words = [];
    for (const token of tokens) {
      if (numberWords.has(token) || teluguNumberWords.has(token) || localizedNumberWords.has(token) || ordinalNumberWords.has(token) || ['and', 'hundred', 'thousand'].includes(token)) words.push(token);
      else break;
    }
    return numberFromWords(words.join(' '));
  }).filter(Boolean);
}

function exactOrUnspecifiedPreference(expected, actual) {
  if (!expected) return true;
  if (!actual) return false;
  const left = normalizedWords(expected), right = normalizedWords(actual);
  return left === right || right.includes(left);
}

function parsedRoute(text, destinationPattern = /\b(?:to\s+|destination\s+(?:is|:)\s+)([\p{L}\p{N}][\p{L}\p{N} .'-]*?)(?=\s+(?:will|is|arriv|depart|board|please|proceed|at|on|from|with|name(?:d)?|platform)\b|[,.]|$)/iu) {
  const origin = String(text || '').match(/\bfrom\s+([\p{L}\p{N}][\p{L}\p{N} .'-]*?)(?=\s+to\b|[,.]|$)/iu)?.[1]?.trim() || '';
  const destination = String(text || '').match(destinationPattern)?.[1]?.trim() || '';
  return { origin, destination };
}

export function parseRailwayAnnouncement(text) {
  const trainNumber = numberAfterLabel(text, /\btrain\s*(?:number|no\.?|#)?\s*|ट्रेन(?:\s*(?:नंबर|क्रमांक))?\s*|రైలు(?:\s*(?:నంబర్|సంఖ్య))?\s*|ரயில்(?:\s*(?:எண்|நம்பர்))?\s*|ರೈಲು(?:\s*(?:ನಂಬರ್|ಸಂಖ್ಯೆ))?\s*|ട്രെയിൻ(?:\s*(?:നമ്പർ|നമ്പര്))?\s*/iu);
  const trainName = String(text || '').match(/\b(?:train\s+(?:named|name(?:d)?\s+as)|with\s+(?:the\s+)?name\s+of)\s+([\p{L}][\p{L} .'-]*?)(?=\s+(?:from|to|will|is|arriv|depart|platform|please|on)\b|[,.]|$)/iu)?.[1]?.trim() || '';
  const { origin, destination } = parsedRoute(text);
  const platform = extractLocations(text).platform;
  const lower = String(text || '').toLocaleLowerCase();
  const status = /\bcancel(?:led|ed|lation)?\b/.test(lower) ? 'cancelled'
    : /\b(delay|delayed|late)\b/.test(lower) ? 'delayed'
      : /\bplatform\b/.test(lower) ? 'platform-update'
        : /\b(boarding|board now|proceed to board)\b/.test(lower) ? 'boarding'
          : /\bdepart(?:ure|ed|ing)?\b/.test(lower) || /(?:ప్రయాణం ప్రారంభ|బయలుదేర|प्रस्थान|रवाना|புறப்பட|ಹೊರಡ|ನಿರ್ಗಮ|പുറപ്പെട|निघत)/u.test(String(text || '')) ? 'departure'
            : /\barriv(?:al|ed|ing|es)?\b|\b(?:landed|landing)\b/.test(lower) || /(?:చేరుకుంట|చేరింది|వస్తోంది|आगमन|पहुंच|வருகிறது|வந்தடை|ಆಗಮನ|ಬರುತ್ತಿದೆ|എത്തുന്നു|പോ‌ഹോച്|पोहोच)/u.test(String(text || '')) ? 'arrival' : 'instruction';
  return { trainNumber, trainName, origin, destination, platform, status };
}

export function matchRailwayAnnouncement(text, preferences = {}) {
  const transcripts = [...new Set((Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim()))];
  const parsedCandidates = transcripts.map(transcript => ({ transcript, parsed: parseRailwayAnnouncement(transcript) }));
  const fields = ['trainNumber', 'trainName', 'origin', 'destination', 'platform'];
  const parsed = Object.fromEntries(fields.map(field => [field, parsedCandidates.find(candidate => candidate.parsed[field])?.parsed[field] || '']));
  parsed.status = parsedCandidates.find(candidate => candidate.parsed.status !== 'instruction')?.parsed.status || 'instruction';
  const expectedNumber = normalizeIdentifier(preferences.trainNumber, /train/i);
  const expectedName = normalizedWords(preferences.trainName);
  const trainNumberPattern = /\btrain\s*(?:number|no\.?|#)?\s*|ट्रेन(?:\s*(?:नंबर|क्रमांक))?\s*|రైలు(?:\s*(?:నంబర్|సంఖ్య))?\s*|ரயில்(?:\s*(?:எண்|நம்பர்))?\s*|ರೈಲು(?:\s*(?:ನಂಬರ್|ಸಂಖ್ಯೆ))?\s*|ട്രെയിൻ(?:\s*(?:നമ്പർ|നമ്പര്))?\s*/iu;
  const trainNumbers = parsedCandidates.flatMap(candidate => [candidate.parsed.trainNumber, ...labeledNumberValues(candidate.transcript, trainNumberPattern)]).filter(Boolean);
  const destinationValues = parsedCandidates.map(candidate => candidate.parsed.destination).filter(Boolean);
  const originValues = parsedCandidates.map(candidate => candidate.parsed.origin).filter(Boolean);
  const nameValues = parsedCandidates.map(candidate => candidate.parsed.trainName).filter(Boolean);
  const platformValues = parsedCandidates.map(candidate => candidate.parsed.platform).filter(Boolean);
  const identifierExpected = Boolean(expectedNumber || expectedName);
  const numberMatch = !expectedNumber || Boolean(trainNumbers.length && trainNumbers.every(value => value === expectedNumber));
  const nameMatch = !expectedName || Boolean(nameValues.length && nameValues.every(value => normalizedWords(value) === expectedName));
  const destinationMatch = !preferences.destination || Boolean(destinationValues.length && destinationValues.every(value => exactOrUnspecifiedPreference(preferences.destination, value)));
  const stationMatch = !preferences.boardingStation || !originValues.length || originValues.every(value => exactOrUnspecifiedPreference(preferences.boardingStation, value));
  const platformMatch = !preferences.platform || Boolean(platformValues.length && platformValues.every(value => value === numberValue(preferences.platform, 'room')));
  const relevantNotice = parsedCandidates.some(candidate => candidate.parsed.status !== 'instruction');
  const matched = relevantNotice && identifierExpected && numberMatch && nameMatch && destinationMatch && stationMatch && platformMatch;
  return { ...parsed, matched, reason: matched ? 'train-and-route-match' : 'train-or-route-mismatch' };
}

function normalizeFlightCode(value) {
  return String(value || '').toLocaleUpperCase().normalize('NFKD').replace(/[^A-Z0-9]/g, '');
}

export function parseAirportAnnouncement(text) {
  const raw = String(text || '');
  const flightLabel = /(?:\bflight|విమానం|విమాన|उड़ान|फ्लाइट|விமானம்|ವಿಮಾನ|വിമാനം)\s*(?:(?:number|no\.?|#|నంబర్|నెం\.?|नंबर|क्रमांक|எண்|ನಂಬರ್|നമ്പർ)\s*)?/iu;
  const label = raw.match(new RegExp(`${flightLabel.source}(.+?)(?=\\s+(?:going\\s+to|to|from|is|will|depart|arriv|please|has|at|on)\\b|[,.]|$)`, flightLabel.flags))?.[1]?.trim() || '';
  const compactCode = label.match(/^([A-Z]{2}|[A-Z]\s+[A-Z])\s*(\d{1,4})$/i);
  const spokenCode = label.match(/^([A-Z]{2}|[A-Z]\s+[A-Z])\s+([\p{L}\p{N} -]+)$/iu);
  const prefix = compactCode?.[1] || spokenCode?.[1] || '';
  const numberText = compactCode?.[2] || spokenCode?.[2] || label;
  const spokenNumber = numberFromWords(numberText);
  const localizedNumber = numberAfterLabel(raw, flightLabel);
  const flightNumber = normalizeFlightCode(spokenNumber ? `${prefix}${spokenNumber}` : localizedNumber || '');
  const airline = raw.match(/\b(?:on|by|airline)\s+(Air\s+India|IndiGo|Vistara|SpiceJet|Akasa\s+Air|AirAsia|Emirates|Qatar\s+Airways|Etihad|Lufthansa|British\s+Airways)\b/iu)?.[1]?.trim()
    || raw.match(/\b(Air\s+India|IndiGo|Vistara|SpiceJet|Akasa\s+Air|AirAsia|Emirates|Qatar\s+Airways|Etihad|Lufthansa|British\s+Airways)\s+flight\b/iu)?.[1]?.trim() || '';
  const destination = raw.match(/\bto\s+([\p{L}][\p{L} .'-]*?)(?=\s+(?:please|proceed|at|from|boarding|final|is|will|flight|gate|platform)\b|[,.]|$)/iu)?.[1]?.trim()
    || raw.match(/\barriv(?:al|ed|ing|es)?\s+(?:in|at)\s+([\p{L}][\p{L} .'-]*?)(?=\s+(?:please|from|on|at|gate|terminal)\b|[,.]|$)/iu)?.[1]?.trim() || '';
  const { gate, platform } = extractLocations(raw);
  const lower = raw.toLocaleLowerCase();
  const departureNotice = /\b(?:depart(?:ed|ing|ure)?|taking\s+off|takeoff|leaving)\b/.test(lower)
    || /(?:బయలుదేర|ప్రయాణం ప్రారంభ|నిష్క్రమణ|प्रस्थान|रवाना|उड़ान भर|புறப்பட|கிளம்ப|ನಿರ್ಗಮ|ಹೊರಡ|പുറപ്പെട|निघत|उड्डाण)/u.test(raw);
  const arrivalNotice = /\barriv(?:al|ed|ing|es)?\b|\b(?:landed|landing)\b/.test(lower)
    || /(?:చేరుకుంట|చేరింది|వస్తోంది|ఆగమన|पहुंच|पहुँच|आगमन|उतर रही|வந்தடை|வருகிறது|இறங்க|ಆಗಮನ|ಬರುತ್ತಿದೆ|എത്തുന്നു|എത്തി|पोहोच|येणार)/u.test(raw);
  const status = /\b(?:baggage|baggage reclaim|luggage|baggage collection)\b/.test(lower) ? 'baggage'
    : /\bfinal\s+boarding\b/.test(lower) ? 'final-boarding'
    : /\bboard(?:ing)?\b/.test(lower) ? 'boarding'
      : /\bcancel(?:led|ed|lation)?\b/.test(lower) ? 'cancelled'
        : /\b(delay|delayed|late)\b/.test(lower) ? 'delayed'
          : departureNotice ? 'departure'
            : arrivalNotice ? 'arrival'
              : /\b(?:gate\s+(?:change|changed|update|updated)|new\s+gate|proceed\s+to\s+gate)\b/.test(lower) ? 'gate-update'
                : /\bgate\b/.test(lower) ? 'gate-update' : 'instruction';
  return { flightNumber, airline, destination, gate, platform, status };
}

export function matchAirportAnnouncement(text, preferences = {}) {
  const transcripts = [...new Set((Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim()))];
  const candidates = transcripts.map(transcript => ({ transcript, parsed: parseAirportAnnouncement(transcript) }));
  const fields = ['flightNumber', 'airline', 'destination', 'gate', 'platform'];
  const parsed = Object.fromEntries(fields.map(field => [field, candidates.find(candidate => candidate.parsed[field])?.parsed[field] || '']));
  parsed.status = candidates.find(candidate => candidate.parsed.status !== 'instruction')?.parsed.status || 'instruction';
  const expectedFlight = normalizeFlightCode(preferences.flightNumber);
  const mentionedFlights = candidates.map(candidate => candidate.parsed.flightNumber).filter(Boolean);
  const flightMatch = Boolean(expectedFlight && mentionedFlights.length && mentionedFlights.every(value => value === expectedFlight));
  const destinations = candidates.map(candidate => candidate.parsed.destination).filter(Boolean);
  const destinationMatch = !preferences.destination || Boolean(destinations.length && destinations.every(value => exactOrUnspecifiedPreference(preferences.destination, value)));
  const airlineExpected = normalizedWords(preferences.airline), airlineActual = normalizedWords(parsed.airline);
  const airlineCodes = { 'air india': 'AI', indigo: '6E', vistara: 'UK', spicejet: 'SG', 'akasa air': 'QP', airasia: 'I5', emirates: 'EK', 'qatar airways': 'QR', etihad: 'EY', lufthansa: 'LH', 'british airways': 'BA' };
  const airlineMatch = !airlineExpected || (airlineActual
    ? airlineActual === airlineExpected
    : Boolean(airlineCodes[airlineExpected] && parsed.flightNumber.startsWith(airlineCodes[airlineExpected])));
  const context = String(preferences.context || 'any').toLowerCase();
  const contextMatch = context === 'any' || (context === 'arrival'
    ? ['arrival', 'baggage'].includes(parsed.status)
    : ['boarding', 'final-boarding', 'gate-update', 'departure', 'delayed', 'cancelled'].includes(parsed.status));
  const relevantNotice = parsed.status !== 'instruction';
  const matched = relevantNotice && flightMatch && destinationMatch && airlineMatch && contextMatch;
  return { ...parsed, matched, reason: matched ? 'flight-and-destination-match' : 'flight-or-destination-mismatch' };
}

export function parseFinancialAnnouncement(text, kind = 'bank') {
  const transcripts = [...new Set((Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim()))];
  const candidates = transcripts.map(transcript => parseFinancialAnnouncementText(transcript, kind));
  if (!candidates.length) return parseFinancialAnnouncementText('', kind);
  // Preserve fields found in the original-language transcript even when a
  // translation omits or rewrites them (and vice versa).
  const fields = ['token', 'applicationNumber', 'counter', 'platform', 'gate', 'room', 'department', 'service'];
  const merged = Object.fromEntries(fields.map(field => [field, candidates.find(candidate => candidate[field])?.[field] || '']));
  merged.status = candidates.find(candidate => candidate.status !== 'instruction')?.status || 'instruction';
  return merged;
}

function parseFinancialAnnouncementText(text, kind) {
  const government = kind === 'government';
  const idPattern = government
    ? /\b(?:application|file|case|token)(?:\s+(?:number|no\.?|#))?\s*|टोकन(?:\s*(?:नंबर|क्रमांक))?\s*|आवेदन(?:\s*(?:संख्या|नंबर))?\s*|దరఖాస్తు(?:\s*(?:నంబర్|సంఖ్య))?\s*|விண்ணப்ப(?:\s*எண்)?\s*|ಅರ್ಜಿ(?:\s*(?:ಸಂಖ್ಯೆ|ನಂಬರ್))?\s*|അപേക്ഷ(?:\s*(?:നമ്പർ|നമ്പര്))?\s*/iu
    : /\btoken(?:\s+(?:number|no\.?|#))?\s*|टोकन(?:\s*(?:नंबर|क्रमांक))?\s*|టోకెన్(?:\s*(?:నంబర్|నం\.?))?\s*|டோக்கன்(?:\s*(?:எண்|நம்பர்))?\s*|ಟೋಕನ್(?:\s*(?:ನಂಬರ್|ಸಂಖ್ಯೆ))?\s*|ടോക്കൺ(?:\s*(?:നമ്പർ|നമ്പര്))?\s*/iu;
  const number = numberAfterLabel(text, idPattern);
  const locations = extractLocations(text);
  const counterAfterLabel = numberAfterLabel(text, /\bcounter\s*(?:(?:is|number|no\.?|#)\s*){0,2}/i)
    || numberAfterTeluguCounterLabel(text) || extractLabeledLocation(text, 'counter');
  const counter = counterAfterLabel || numberBeforeCounter(text);
  const room = locations.room || numberAfterLabel(text, /\b(?:office\s+)?room\s*(?:number|no\.?|#)?\s*/i);
  const departmentPrefix = String(text || '').match(/\b([\p{L}][\p{L} -]*?)\s+(?:department|office)\b/iu)?.[1]?.trim() || '';
  const department = departmentPrefix
    ? departmentPrefix.split(/\s+/).filter(word => !/^(please|report|proceed|come|to|the|at|in|and|for)$/i.test(word)).slice(-3).join(' ')
    : String(text || '').match(/\bdepartment\s+of\s+([\p{L}][\p{L} -]*)/iu)?.[1]?.trim() || '';
  const service = String(text || '').match(/\b(?:for\s+|service(?:\s+type)?\s*(?:is|:)?\s*)(account\s+services|cash\s+withdrawal|cash\s+deposit|loan\s+services|document\s+verification|pension|registration|licen[cs]e|tax)\b/iu)?.[1]?.trim() || '';
  const lower = String(text || '').toLocaleLowerCase();
  const callNotice = /\b(?:please\s+)?(?:proceed|report|come|called|calling|next|now\s+serving|being\s+called)\b/.test(lower)
    || /(?:రావాల్సిందిగా|రావలసిందిగా|దగ్గరకు\s+రావాలి|రండి|పిలుస్తున్నాం|आइए|आइये|आएं|आएँ|आ जाइए|बुलाया जाता|बुला रहे|आने का अनुरोध|வரவும்|வருக|வருமாறு|அழைக்கப்பட|அழைக்கிறோம்|அணுகவும்|ಬನ್ನಿ|ಬರಬೇಕು|ಬರಲು|ಕರೆಯಲಾಗಿದೆ|ಕರೆಯಲಾಗುತ್ತಿದೆ|ವರೆಗೆ ಬನ್ನಿ|വരിക|വരുക|എത്തുക|വിളിക്കുന്നു|വിളിക്കപ്പെടുന്നു|यावे|बोलावले|बोलावत|कृपया\s+या)/u.test(String(text || ''));
  const status = callNotice ? 'call'
    : /\bverification\b/.test(lower) ? 'document-verification'
      : /\b(?:status|approved|rejected|ready)\b/.test(lower) ? 'application-status'
        : /\b(?:change|moved|now at)\b/.test(lower) ? 'counter-update' : 'instruction';
  return { token: government ? '' : number, applicationNumber: government ? number : '', counter, platform: locations.platform, gate: locations.gate, room, department, service, status };
}

export function matchFinancialAnnouncement(text, preferences = {}, kind = 'bank') {
  const parsed = parseFinancialAnnouncement(text, kind);
  const transcripts = [...new Set((Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim()))];
  const candidates = transcripts.map(transcript => parseFinancialAnnouncementText(transcript, kind));
  const government = kind === 'government';
  const actualNumber = government ? parsed.applicationNumber : parsed.token;
  const expectedNumber = normalizeIdentifier(government ? preferences.applicationNumber || preferences.token : preferences.token, /token/i);
  const numberPattern = government
    ? /\b(?:application|file|case|token)(?:\s+(?:number|no\.?|#))?\s*/i
    : /\btoken(?:\s+(?:number|no\.?|#))?\s*/i;
  const foundNumbers = candidates.map(candidate => government ? candidate.applicationNumber : candidate.token).filter(Boolean);
  const labeledNumbers = transcripts.flatMap(transcript => labeledNumberValues(transcript, numberPattern));
  const identifierValues = [...foundNumbers, ...labeledNumbers];
  const identifierMatch = Boolean(expectedNumber && actualNumber === expectedNumber && identifierValues.length && identifierValues.every(value => value === expectedNumber));
  const departmentExpected = normalizedWords(preferences.department), departmentValues = candidates.map(candidate => normalizedWords(candidate.department)).filter(Boolean);
  const serviceExpected = normalizedWords(preferences.service), serviceValues = candidates.map(candidate => normalizedWords(candidate.service)).filter(Boolean);
  const departmentMatch = !departmentExpected || !departmentValues.length || departmentValues.every(value => value === departmentExpected || value.includes(departmentExpected));
  const serviceMatch = !serviceExpected || !serviceValues.length || serviceValues.every(value => value === serviceExpected || value.includes(serviceExpected));
  const counterValues = candidates.map(candidate => candidate.counter).filter(Boolean);
  const platformValues = candidates.map(candidate => candidate.platform).filter(Boolean);
  const roomValues = candidates.map(candidate => candidate.room).filter(Boolean);
  const counterExpected = preferences.counter ? numberValue(preferences.counter, 'room') : '';
  const roomExpected = preferences.room ? numberValue(preferences.room, 'room') : '';
  const counterMatch = !counterExpected || Boolean(counterValues.length && counterValues.every(value => value === counterExpected));
  const roomMatch = !roomExpected || Boolean(roomValues.length && roomValues.every(value => value === roomExpected));
  const relevantNotice = parsed.status !== 'instruction';
  const matched = relevantNotice && identifierMatch && departmentMatch && serviceMatch && counterMatch && roomMatch;
  return { ...parsed, matched, reason: matched ? 'identifier-and-service-match' : 'identifier-or-service-mismatch' };
}

/**
 * Shared, original-first structured extraction for every supported environment.
 * The original transcript has precedence; translated text fills only fields the
 * original parser could not resolve. Per-field provenance stays with the entry.
 */
export function extractAnnouncementDetails(originalTranscript, translatedTranscript = '', environment = '', languageCode = '') {
  const transcripts = [...new Set([originalTranscript, translatedTranscript]
    .filter(value => typeof value === 'string' && value.trim()))];
  const parser = environment === 'Bus Station' ? parseBusAnnouncement
    : environment === 'Railway Station' ? parseRailwayAnnouncement
      : environment === 'Airport' ? parseAirportAnnouncement
        : environment === 'Hospital' ? parseHospitalAnnouncement
          : environment === 'Bank' ? transcript => parseFinancialAnnouncement(transcript, 'bank')
            : environment === 'Government Office' ? transcript => parseFinancialAnnouncement(transcript, 'government')
              : () => ({});
  const candidates = transcripts.map((transcript, index) => ({
    source: index === 0 ? 'original' : 'translation',
    transcript,
    parsed: parser(transcript),
  }));
  const fields = [...new Set(candidates.flatMap(candidate => Object.keys(candidate.parsed)))].filter(field => field !== 'matched' && field !== 'reason');
  const details = {};
  const provenance = {};
  for (const field of fields) {
    const candidate = candidates.find(entry => entry.parsed[field] !== undefined && entry.parsed[field] !== null && entry.parsed[field] !== '');
    if (candidate) {
      details[field] = candidate.parsed[field];
      provenance[field] = candidate.source;
    }
  }
  if (candidates.some(candidate => candidate.parsed.status && candidate.parsed.status !== 'instruction')) {
    const candidate = candidates.find(entry => entry.parsed.status && entry.parsed.status !== 'instruction');
    details.status = candidate.parsed.status;
    provenance.status = candidate.source;
  }
  details.languageCode = languageCode || '';
  details.provenance = provenance;
  return details;
}

export function isCriticalAnnouncement(text) {
  const normalized = String(text || '').toLocaleLowerCase();
  if (/\b(?:false alarm|fire drill|evacuation drill|no emergency)\b/.test(normalized)) return false;
  return /\b(?:emergency evacuation|please evacuate|evacuate (?:the\s+)?(?:building|terminal|station|area)|fire alarm|medical emergency|security emergency|security alert|bomb threat|shelter in place)\b/.test(normalized);
}

export function notificationEventKey(item) {
  const segmentId = item.segmentId ?? item.id;
  if (segmentId === undefined || segmentId === null) return null;
  return `${item.sessionId ?? 'local'}:${item.sessionRunId ?? 'none'}:${segmentId}`;
}

export function claimNotificationEvent(seenEvents, item) {
  const key = notificationEventKey(item);
  if (!key || seenEvents.has(key)) return false;
  seenEvents.add(key);
  if (seenEvents.size > 1000) seenEvents.delete(seenEvents.values().next().value);
  return true;
}
