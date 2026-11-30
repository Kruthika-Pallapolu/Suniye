const numberWords = new Map([
  ['zero', 0], ['oh', 0], ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5],
  ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10], ['eleven', 11],
  ['twelve', 12], ['thirteen', 13], ['fourteen', 14], ['fifteen', 15], ['sixteen', 16],
  ['seventeen', 17], ['eighteen', 18], ['nineteen', 19], ['twenty', 20], ['thirty', 30],
  ['forty', 40], ['fourty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70],
  ['eighty', 80], ['ninety', 90],
]);

function numberFromWords(words) {
  const tokens = String(words || '').toLocaleLowerCase().replace(/-/g, ' ').match(/[\p{L}\p{N}]+/gu) || [];
  if (!tokens.length) return '';
  if (/^\p{N}+$/u.test(tokens[0])) return String(Number(tokens[0]));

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

function numberAfterLabel(text, labelPattern) {
  const match = String(text || '').match(labelPattern);
  if (!match) return '';
  const tail = String(text).slice(match.index + match[0].length);
  const tokens = tail.toLocaleLowerCase().replace(/-/g, ' ').match(/[\p{L}\p{N}]+/gu) || [];
  if (!tokens.length) return '';
  if (/^\p{N}+$/u.test(tokens[0])) return String(Number(tokens[0]));
  const words = [];
  for (const token of tokens) {
    if (numberWords.has(token) || ['and', 'hundred', 'thousand'].includes(token)) words.push(token);
    else break;
  }
  return numberFromWords(words.join(' '));
}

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
  const token = numberAfterLabel(text, /\btoken(?:\s+number)?\s*(?:no\.?|#)?\s*/i);
  const room = numberAfterLabel(text, /\b(?:consultation\s+)?room\s*(?:number|no\.?|#)?\s*/i);
  const department = text.match(/\b([\p{L}-]+)\s+(?:department|counter|clinic|ward|desk)\b/iu)?.[1]
    || text.match(/\b(?:department|counter|clinic|ward|desk)\s+of\s+([\p{L}-]+)\b/iu)?.[1]
    || '';
  const doctor = personNameAfterLabel(text);
  return { token, room, department, doctor };
}

export function hospitalAnnouncementMatches(text, criteria = {}) {
  const texts = (Array.isArray(text) ? text : [text]).filter(value => typeof value === 'string' && value.trim());
  const normalizedTexts = texts.map(value => ` ${(value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(' ')} `);
  const contains = value => !value || normalizedTexts.some(normalized => normalized.includes(` ${(String(value).toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(' ')} `));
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
  const bus = numberAfterLabel(text, /\b(?:bus|route)\s*(?:number\s*)?(?:no\.?|#)?\s*/i);
  const platform = numberAfterLabel(text, /\bplatform\s*(?:number\s*)?(?:no\.?|#)?\s*/i);
  const from = text.match(/\bfrom\s+([\p{L} .'-]+?)(?:\s+to\b|[.,]|$)/iu)?.[1]?.trim() || '';
  const to = text.match(/\bto\s+([\p{L} .'-]+?)(?:\s+(?:is|arriving|at|will|depart)|[.,]|$)/iu)?.[1]?.trim() || '';
  return { bus, from, to, platform };
}

export function matchBusAnnouncement(text, preference = {}, analysisError = '') {
  const parsed = parseBusAnnouncement(text);
  const busMatch = Boolean(preference.bus && parsed.bus && preference.bus === parsed.bus);
  const originMismatch = Boolean(preference.from && parsed.from && !parsed.from.toLowerCase().includes(preference.from.toLowerCase()));
  const routeMismatch = Boolean(preference.to && parsed.to && !parsed.to.toLowerCase().includes(preference.to.toLowerCase()));
  const uncertain = Boolean(busMatch && !originMismatch && !routeMismatch && preference.to && !parsed.to || busMatch && analysisError);
  return { ...parsed, matched: busMatch && !originMismatch && !routeMismatch && !uncertain, uncertain };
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
