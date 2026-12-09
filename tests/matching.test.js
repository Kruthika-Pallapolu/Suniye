import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  extractHospitalCriteria,
  parseHospitalAnnouncement,
  hospitalAnnouncementMatches,
  matchBusAnnouncement,
  isBusAlertConfigured,
  parseRailwayAnnouncement,
  matchRailwayAnnouncement,
  parseAirportAnnouncement,
  matchAirportAnnouncement,
  parseFinancialAnnouncement,
  matchFinancialAnnouncement,
  extractLocationDetails,
  extractAnnouncementDetails,
  isCriticalAnnouncement,
  claimNotificationEvent,
} from '../src/announcement-matching.js';

const appSource = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');

const hospitalAlert = extractHospitalCriteria({
  request: 'Alert me when token 42 is called in the cardiology department.',
});

test('Hospital token matches when announcement omits the department', () => {
  assert.deepEqual(hospitalAlert, { token: '42', room: '', department: 'cardiology', doctor: '' });
  assert.equal(hospitalAnnouncementMatches('Token number 42, please proceed.', hospitalAlert), true);
});

test('Hospital primary token matches despite missing or conflicting secondary details', () => {
  const announcement = 'Patient with token forty-two, please come to the cardiology counter.';
  assert.equal(parseHospitalAnnouncement(announcement).token, '42');
  assert.equal(hospitalAnnouncementMatches(announcement, hospitalAlert), true);
  assert.equal(hospitalAnnouncementMatches('Token 42, proceed to neurology counter.', hospitalAlert), true);
});

test('Hospital matcher rejects unrelated tokens and conversations without a token', () => {
  assert.equal(hospitalAnnouncementMatches('Token number 24, please proceed.', hospitalAlert), false);
  assert.equal(hospitalAnnouncementMatches('Token 43, please proceed.', hospitalAlert), false);
  assert.equal(hospitalAnnouncementMatches('Token 142, please proceed.', hospitalAlert), false);
  assert.equal(hospitalAnnouncementMatches('Please proceed to the cardiology counter.', hospitalAlert), false);
});

test('Hospital alert intent accepts a number word entered in its token field', () => {
  const criteria = extractHospitalCriteria({ token: 'forty-two', department: 'Cardiology' });
  assert.equal(criteria.token, '42');
  assert.equal(hospitalAnnouncementMatches('Token 42, cardiology department.', criteria), true);
});

test('exact Lilliput token 42 room 9 announcement matches by token even when doctor conflicts', () => {
  const alert = extractHospitalCriteria({
    request: 'Alert me when token 42 with doctor name of Lilliput is called in the Cardiology department at room 9.',
    token: 'Token 42',
    department: 'Cardiology Department',
    doctor: 'Dr. Lilliput',
    room: 'Room 9',
  });
  const transcript = 'Token number forty two with the doctor name of Lilliput is announced to come to the room number nine.';

  assert.deepEqual(alert, { token: '42', room: '9', department: 'cardiology', doctor: 'lilliput' });
  assert.deepEqual(parseHospitalAnnouncement(transcript), {
    token: '42', room: '9', counter: '', platform: '', department: '', doctor: 'Lilliput',
  });
  assert.equal(hospitalAnnouncementMatches(transcript, alert), true);
  assert.equal(hospitalAnnouncementMatches([transcript, 'Token 42 is announced.'], alert), true);
  assert.equal(hospitalAnnouncementMatches([transcript, 'Token 42 with doctor Ada is announced to room 9.'], alert), true);
});

test('Hospital token remains decisive when configured doctor or room differs', () => {
  const alert = extractHospitalCriteria({ token: '42', doctor: 'Dr. Lilliput', room: 'Room nine' });
  assert.equal(hospitalAnnouncementMatches(
    'Token 42 with the doctor name of Ada is announced to come to room number nine.', alert,
  ), true);
  assert.equal(hospitalAnnouncementMatches(
    'Token 42 with the doctor name of Lilliput is announced to come to room number eight.', alert,
  ), true);
  assert.equal(hospitalAnnouncementMatches(
    'Token 43 with the doctor name of Lilliput is announced to come to room number nine.', alert,
  ), false);
});

test('Hospital notifications retain spoken counter and platform from the original transcript', () => {
  const counterTranscript = 'టోకెన్ నంబర్ 42, మూడో కౌంటర్ దగ్గరకు రండి.';
  const counterDetails = extractAnnouncementDetails(counterTranscript, 'Token 42, please come forward.', 'Hospital', 'te-IN');
  assert.equal(counterDetails.token, '42');
  assert.equal(counterDetails.counter, '3');
  assert.equal(counterDetails.provenance.counter, 'original');

  const platformTranscript = 'టోకెన్ నంబర్ 42, ప్లాట్‌ఫారమ్ నంబర్ ఐదు దగ్గరకు రండి.';
  const platformDetails = extractAnnouncementDetails(platformTranscript, '', 'Hospital', 'te-IN');
  assert.equal(platformDetails.platform, '5');
  assert.equal(platformDetails.provenance.platform, 'original');

  const original = 'Token 42, room four, counter three, and platform five.';
  const conflictingTranslation = 'Token 42, room nine, counter eight, and platform seven.';
  const conflictingDetails = extractAnnouncementDetails(original, conflictingTranslation, 'Hospital', 'en-IN');
  assert.equal(conflictingDetails.room, '4');
  assert.equal(conflictingDetails.counter, '3');
  assert.equal(conflictingDetails.platform, '5');
  assert.equal(conflictingDetails.provenance.room, 'original');
  assert.equal(conflictingDetails.provenance.counter, 'original');
  assert.equal(conflictingDetails.provenance.platform, 'original');

  const translationOnlyLocation = extractAnnouncementDetails(
    'Token 42 is being called.',
    'Token 42, proceed to room nine, counter eight, and platform seven.',
    'Hospital',
    'te-IN',
  );
  assert.equal(translationOnlyLocation.room, '9');
  assert.equal(translationOnlyLocation.counter, '8');
  assert.equal(translationOnlyLocation.platform, '7');
  assert.equal(translationOnlyLocation.provenance.room, 'translation');
  assert.equal(translationOnlyLocation.provenance.counter, 'translation');
  assert.equal(translationOnlyLocation.provenance.platform, 'translation');

  assert.match(appSource, /locationValue=item\.room\|\|item\.counter\|\|item\.platform\|\|'—'/);
  assert.match(appSource, /locationLabel=item\.room\?'CONSULTATION ROOM':item\.counter\?'COUNTER':item\.platform\?'PLATFORM'/);
  assert.match(appSource, /room:structuredDetails\.room\|\|extracted\.room,counter:structuredDetails\.counter\|\|extracted\.counter,platform:structuredDetails\.platform\|\|extracted\.platform/);
});

test('Bus 64 route matches spoken platform three and extracts Platform 3', () => {
  const preferences = { bus: '64', from: 'Nellore', to: 'Tirupati' };
  const result = matchBusAnnouncement(
    'Bus number sixty four going from Nellore to Tirupati is arriving on the platform three.', preferences,
  );
  assert.deepEqual(result, {
    bus: '64', from: 'Nellore', to: 'Tirupati', platform: '3', matched: true, uncertain: false,
  });
});

test('Bus Station Continue requires bus and destination but accepts an optional origin', () => {
  const withoutOrigin = { bus: '64', from: '', to: 'Tirupati' };
  const withOrigin = { bus: '64', from: 'Nellore', to: 'Tirupati' };
  assert.equal(isBusAlertConfigured(withoutOrigin), true);
  assert.equal(isBusAlertConfigured(withOrigin), true);
  assert.equal(isBusAlertConfigured({ bus: '', from: '', to: 'Tirupati' }), false);
  assert.equal(isBusAlertConfigured({ bus: '64', from: '', to: '' }), false);
  assert.match(appSource, /if\(env==='Bus Station'&&!isBusAlertConfigured\(pref\)\)/);
  assert.match(appSource, /setStep\(3\);void startListeningSession\(\)/);
});

test('Bus matching uses the bus number even when route information is missing or conflicts', () => {
  const transcript = 'Bus number sixty four to Tirupati is arriving on platform three.';
  const withoutOrigin = matchBusAnnouncement(transcript, { bus: '64', from: '', to: 'Tirupati' });
  assert.equal(withoutOrigin.matched, true);
  assert.equal(withoutOrigin.platform, '3');
  assert.equal(matchBusAnnouncement(transcript, { bus: '64', from: 'Nellore', to: 'Tirupati' }).matched, true);
  assert.equal(matchBusAnnouncement(transcript, { bus: '64', from: '', to: 'Chennai' }).matched, true);
  assert.match(appSource, /isBusAlertConfigured\(pref\)/);
});

test('the exact final bus transcript carries Platform 3 through the existing notification field', () => {
  const transcript = 'Bus number sixty four going from Nellore to Tirupati is arriving on the platform three.';
  const parsed = matchBusAnnouncement(transcript, { bus: '64', from: 'Nellore', to: 'Tirupati' });
  assert.deepEqual(parsed, { bus: '64', from: 'Nellore', to: 'Tirupati', platform: '3', matched: true, uncertain: false });
  assert.match(appSource, /matchBusAnnouncement\(\[item\.text,matchingText\],pref,analysisError\)/);
  assert.match(appSource, /useState\(\{bus:'',from:'',to:''\}\)/);
  assert.match(appSource, /alertEvent=\{\.\.\.entry,alertId:/);
  assert.match(appSource, /locationValue=item\.platform\|\|'—'/);
  assert.match(appSource, /activeAlertPresentation\.locationValue/);
});

test('Bus matching extracts digit platforms and leaves missing platforms empty', () => {
  const preferences = { bus: '64', from: 'Nellore', to: 'Tirupati' };
  assert.equal(matchBusAnnouncement('Bus 64 from Nellore to Tirupati platform 3.', preferences).platform, '3');
  assert.equal(matchBusAnnouncement('Bus 64 from Nellore to Tirupati is arriving.', preferences).platform, '');
});

test('Bus matching rejects a wrong primary bus number but ignores route conflicts', () => {
  const preferences = { bus: '64', from: 'Nellore', to: 'Tirupati' };
  assert.equal(matchBusAnnouncement('Bus 63 from Nellore to Tirupati platform 3.', preferences).matched, false);
  assert.equal(matchBusAnnouncement('Bus 64 from Chennai to Tirupati platform 3.', preferences).matched, true);
  assert.equal(matchBusAnnouncement('Bus 64 from Nellore to Vijayawada platform 3.', preferences).matched, true);
  assert.equal(matchBusAnnouncement('Bus 164 from Nellore to Tirupati platform 3.', preferences).matched, false);
});

test('same finalized bus event dedupes once, but a new identical final event can alert again', () => {
  const seenEvents = new Set();
  const firstFinal = { sessionId: 4, sessionRunId: 2, segmentId: 101, text: 'Bus 64 to Tirupati platform 3.' };
  const repeatedDispatch = { ...firstFinal };
  const secondSpokenFinal = { ...firstFinal, segmentId: 102 };
  assert.equal(claimNotificationEvent(seenEvents, firstFinal), true);
  assert.equal(claimNotificationEvent(seenEvents, repeatedDispatch), false);
  assert.equal(claimNotificationEvent(seenEvents, secondSpokenFinal), true);
});

test('only final Saaras transcripts reach matching and a true match invokes the existing alert and alarm', () => {
  const partialStart = appSource.indexOf("if(event.event==='transcript.partial')");
  const finalStart = appSource.indexOf("if(event.event==='transcript.final')", partialStart);
  const errorStart = appSource.indexOf("if(event.event==='error')", finalStart);
  const partial = appSource.slice(partialStart, finalStart);
  const final = appSource.slice(finalStart, errorStart);
  const announcementStart = appSource.indexOf('async function processAnnouncement(item)');
  const announcementEnd = appSource.indexOf('function stop(){', announcementStart);
  const announcement = appSource.slice(announcementStart, announcementEnd);
  const acknowledgeStart = appSource.indexOf('function acknowledgeAlert(');
  const acknowledgeEnd = appSource.indexOf('async function startListeningSession(', acknowledgeStart);

  assert.doesNotMatch(partial, /processAnnouncement|hospitalAnnouncementMatches|setAlert\(/);
  assert.match(final, /processAnnouncement\(\{text:transcript/);
  assert.match(announcement, /if\(matched\)[\s\S]*claimNotificationEvent\(notifiedFinalEventsRef\.current,eventIdentity\)[\s\S]*setAlert\(alertEvent\);void fireAlertSignals\(alertEvent\.alertId\)/);
  assert.match(appSource, /locationValue=item\.platform\|\|'—'/);
  assert.doesNotMatch(appSource.slice(acknowledgeStart, acknowledgeEnd), /endListeningSession\(/);
  assert.match(appSource, /function startAlertAlarm\(\)[\s\S]*setInterval\(/);
  assert.match(appSource, /function previewAlarmSound\(soundId\)[\s\S]*playAlarmPattern\(soundId\)/);
  assert.match(appSource, /function playAlertAlarmPattern\(\)[\s\S]*playAlarmPattern\(alarmSoundId\)/);
  assert.match(appSource, /if\(wasEmpty\)\{setAlert\(alertEvent\);void fireAlertSignals\(alertEvent\.alertId\)\}/);
  assert.match(appSource, /async function fireAlertSignals\(alertId=[\s\S]*await unlockAlertAudio\(\);const activeAlert=alertQueueRef\.current\[0\];if\(!activeAlert\)return/);
  assert.match(appSource, /alarm target advanced alert=/);
  assert.match(appSource, /scheduleSelectedAlarmPattern\(alertAudioContextRef\.current,ALARM_SOUNDS,soundId\)/);
  assert.match(appSource, /onClick=\{\(\)=>previewingAlarm===sound\.id\?stopAlarmPreview\(\):void previewAlarmSound\(sound\.id\)\}/);
  const previewStart = appSource.indexOf('async function previewAlarmSound(soundId)');
  const previewEnd = appSource.indexOf('function selectAlarmSound(', previewStart);
  assert.doesNotMatch(appSource.slice(previewStart, previewEnd), /state==='listening'|state==='starting'/);
  assert.match(appSource, /previewError&&<div className="error-msg settings-error"/);
  assert.match(appSource, /disabled=\{!soundEnabled\|\|\(Boolean\(previewingAlarm\)&&previewingAlarm!==sound\.id\)\}/);
  assert.match(appSource, /localStorage\.setItem\('suniye\.alarm-sound',alarmSoundId\)/);
});

test('Railway primary train number matches without route or platform requirements', () => {
  const alert = { trainNumber: '12603', boardingStation: 'Nellore', destination: 'Chennai' };
  const announcement = 'Train number 12603 to Chennai will arrive on platform number 2.';
  assert.deepEqual(parseRailwayAnnouncement(announcement), {
    trainNumber: '12603', trainName: '', origin: '', destination: 'Chennai', platform: '2', status: 'platform-update',
  });
  assert.equal(matchRailwayAnnouncement(announcement, alert).matched, true);
  assert.equal(matchRailwayAnnouncement('Train number 12604 to Chennai platform 2.', alert).matched, false);
  assert.equal(parseRailwayAnnouncement('Train number one two six zero three to Chennai will arrive on platform two.').trainNumber, '12603');
  assert.equal(matchRailwayAnnouncement('A conversation mentioned train 12603 to Chennai.', alert).matched, true);
  assert.equal(matchRailwayAnnouncement('Train number 12603 to Bengaluru platform 2.', alert).matched, true);
  assert.equal(matchRailwayAnnouncement('Train number 12603 from Vijayawada to Chennai platform 2.', alert).matched, true);
  assert.equal(matchRailwayAnnouncement('Train number 12603 to Chennai platform 3.', { ...alert, platform: '2' }).matched, true);
  assert.equal(matchRailwayAnnouncement('Train number 126030 to Chennai platform 2.', alert).matched, false);
});

test('Railway matches the reported spoken train number, aliased city, route, name, and platform', () => {
  const alert = { trainNumber: '123', trainName: '', boardingStation: '', destination: 'Bangalore', platform: '' };
  const announcement = 'The train number one twenty three going from Nellore to Bangalore with the name of Fast Express is arriving on the platform number three.';
  assert.deepEqual(parseRailwayAnnouncement(announcement), {
    trainNumber: '123', trainName: 'Fast Express', origin: 'Nellore', destination: 'Bangalore', platform: '3', status: 'platform-update',
  });
  assert.equal(matchRailwayAnnouncement(announcement, alert).matched, true);
  assert.equal(matchRailwayAnnouncement(announcement, { ...alert, destination: 'Bengaluru' }).matched, true);
  assert.equal(matchRailwayAnnouncement(announcement, { ...alert, trainNumber: '124' }).matched, false);
  assert.equal(matchRailwayAnnouncement(announcement, { ...alert, trainName: 'Other Express' }).matched, true);
  assert.equal(matchRailwayAnnouncement(announcement, { ...alert, boardingStation: 'Vijayawada' }).matched, true);
  assert.equal(matchRailwayAnnouncement('Train number 1 2 3 to Bengaluru is arriving on platform 3.', alert).matched, true);
});

test('Railway exact Telugu-translation session transcript matches Train 123 to Chennai and extracts platform five', () => {
  const alert = { trainNumber: '123', trainName: '', boardingStation: '', destination: 'Chennai', platform: '' };
  const transcript = 'The train one two three, which destination is Chennai, is arriving on the platform five.';
  assert.deepEqual(parseRailwayAnnouncement(transcript), {
    trainNumber: '123', trainName: '', origin: '', destination: 'Chennai', platform: '5', status: 'platform-update',
  });
  assert.equal(matchRailwayAnnouncement(transcript, alert).matched, true);
  assert.equal(matchRailwayAnnouncement('The train one two three, which destination is Bengaluru, is arriving on the platform five.', alert).matched, true);
  assert.equal(matchRailwayAnnouncement('The train one two four, which destination is Chennai, is arriving on the platform five.', alert).matched, false);
  assert.equal(matchRailwayAnnouncement(['The train one two three, which destination is Chennai, is arriving on the platform five.', 'రైలు చెన్నైకి చేరుకుంటోంది'], alert).matched, true);
});

test('Railway repeated finalized matching announcements remain eligible as new events', () => {
  const alert = { trainNumber: '123', destination: 'Chennai' };
  const transcript = 'The train one two three, which destination is Chennai, is arriving on the platform five.';
  assert.equal(matchRailwayAnnouncement(transcript, alert).matched, true);
  const seen = new Set();
  const first = { sessionId: 9, sessionRunId: 1, segmentId: 40 };
  assert.equal(claimNotificationEvent(seen, first), true);
  assert.equal(claimNotificationEvent(seen, first), false);
  assert.equal(claimNotificationEvent(seen, { ...first, segmentId: 41 }), true);
});

test('Airport primary flight matches despite secondary detail conflicts and rejects a wrong flight', () => {
  const alert = { flightNumber: 'AI 563', airline: 'Air India', destination: 'Hyderabad', context: 'departure' };
  const announcement = 'Passengers travelling on Air India flight AI 563 to Hyderabad, please proceed to boarding gate number 5.';
  assert.deepEqual(parseAirportAnnouncement(announcement), {
    flightNumber: 'AI563', airline: 'Air India', destination: 'Hyderabad', gate: '5', platform: '', status: 'boarding',
  });
  assert.equal(matchAirportAnnouncement(announcement, alert).matched, true);
  assert.equal(matchAirportAnnouncement('Flight AI five six three to Hyderabad is boarding at gate five.', alert).matched, true);
  assert.equal(matchAirportAnnouncement('Flight AI 563 to Chennai, proceed to gate 5.', alert).matched, true);
  assert.equal(matchAirportAnnouncement('Flight AI 564 to Hyderabad, proceed to gate 5.', alert).matched, false);
  assert.equal(matchAirportAnnouncement(announcement, { ...alert, airline: 'Emirates' }).matched, true);
  assert.equal(matchAirportAnnouncement('Flight AI 563 to Hyderabad has arrived.', { ...alert, context: 'arrival' }).matched, true);
  const baggage = 'Passengers on flight AI 563 to Hyderabad may collect their baggage at carousel 4.';
  assert.equal(parseAirportAnnouncement(baggage).status, 'baggage');
  assert.equal(matchAirportAnnouncement(baggage, { ...alert, context: 'arrival' }).matched, true);
  assert.equal(matchAirportAnnouncement(baggage, alert).matched, true);
  assert.equal(matchAirportAnnouncement(announcement, { ...alert, context: 'arrival' }).matched, true);
  assert.equal(matchAirportAnnouncement('Flight AI 5630 to Hyderabad is boarding.', alert).matched, false);
});

test('Airport matches CL two to Bangalore by default without treating a platform as a gate', () => {
  const alert = { flightNumber: 'CL 2', destination: 'Bangalore', airline: '' };
  const announcement = 'The flight CL two going to Bangalore is arriving on the platform number three.';
  assert.deepEqual(parseAirportAnnouncement(announcement), {
    flightNumber: 'CL2', airline: '', destination: 'Bangalore', gate: '', platform: '3', status: 'arrival',
  });
  assert.equal(matchAirportAnnouncement(announcement, alert).matched, true);
  assert.equal(matchAirportAnnouncement('The flight CL 2 going to Bangalore is arriving.', alert).matched, true);
  assert.equal(matchAirportAnnouncement('The flight C L two going to Bangalore is arriving.', alert).matched, true);
  assert.equal(matchAirportAnnouncement('The flight C L 2 going to Bangalore is arriving.', alert).matched, true);
  assert.equal(matchAirportAnnouncement('The flight CL three going to Bangalore is arriving.', alert).matched, false);
  assert.equal(matchAirportAnnouncement('The flight CL two going to Hyderabad is arriving.', alert).matched, true);
  assert.equal(matchAirportAnnouncement('The flight CL two going to Bangalore is arriving.', { ...alert, destination: 'Bengaluru' }).matched, true);
  assert.equal(matchAirportAnnouncement('The flight CL two going to Bengaluru is arriving.', alert).matched, true);
  assert.equal(matchAirportAnnouncement([announcement, 'విమానం బెంగళూరుకు చేరుకుంటోంది'], alert).matched, true);
  assert.equal(matchAirportAnnouncement(announcement, { ...alert, context: 'departure' }).matched, true);
  assert.equal(matchAirportAnnouncement('The flight CL two going to Bangalore is arriving at gate number five.', alert).gate, '5');
  assert.match(appSource, /\{flightNumber:'',airline:'',destination:'',context:'any'\}/);
  assert.match(appSource, /matchAirportAnnouncement\(\[item\.text,matchingText\],airportPrefs\)/);
});

test('Airport independently finalized repeats remain eligible for separate alerts', () => {
  const announcement = 'The flight CL two going to Bangalore is arriving on the platform number three.';
  const alert = { flightNumber: 'CL 2', destination: 'Bangalore' };
  assert.equal(matchAirportAnnouncement(announcement, alert).matched, true);
  const seen = new Set();
  const first = { sessionId: 12, sessionRunId: 3, segmentId: 88 };
  assert.equal(claimNotificationEvent(seen, first), true);
  assert.equal(claimNotificationEvent(seen, first), false);
  assert.equal(claimNotificationEvent(seen, { ...first, segmentId: 89 }), true);
});

test('primary identifiers match exactly without secondary details or substring collisions', () => {
  assert.equal(matchBusAnnouncement('Bus 64 is announced.', { bus: '64', from: 'Nellore', to: 'Tirupati' }).matched, true);
  assert.equal(matchBusAnnouncement('Bus 164 is announced.', { bus: '64' }).matched, false);

  assert.equal(matchRailwayAnnouncement('Train one two six zero three.', { trainNumber: '12603', destination: 'Chennai', platform: '2' }).matched, true);
  assert.equal(matchRailwayAnnouncement('Train 126030.', { trainNumber: '12603' }).matched, false);

  assert.equal(matchAirportAnnouncement('Flight AI six zero two.', { flightNumber: 'AI 602', airline: 'Air India', destination: 'Chennai', context: 'departure' }).matched, true);
  assert.equal(matchAirportAnnouncement('Flight AI 6020.', { flightNumber: 'AI602' }).matched, false);

  assert.equal(hospitalAnnouncementMatches('Token forty-two.', { request: 'Alert me for token 42 in cardiology, with Dr. Lee in room 9.' }), true);
  assert.equal(hospitalAnnouncementMatches('Token 142.', { token: '42' }), false);

  assert.equal(matchFinancialAnnouncement('Application two hundred five.', { applicationNumber: '205', department: 'Revenue', counter: '3' }, 'government').matched, true);
  assert.equal(matchFinancialAnnouncement('Application 1205.', { applicationNumber: '205' }, 'government').matched, false);
});

test('Airport departure wording is extracted while context does not gate a matching flight', () => {
  const alert = { flightNumber: 'CL 2', destination: 'Bangalore' };
  const phrases = ['is departing', 'has departed', 'is taking off', 'is leaving', 'is being departed from the platform five'];
  for (const phrase of phrases) {
    const text = `Flight CL two going to Bangalore ${phrase}.`;
    assert.equal(parseAirportAnnouncement(text).status, 'departure', text);
    assert.equal(matchAirportAnnouncement(text, { ...alert, context: 'any' }).matched, true, text);
    assert.equal(matchAirportAnnouncement(text, { ...alert, context: 'departure' }).matched, true, text);
    assert.equal(matchAirportAnnouncement(text, { ...alert, context: 'arrival' }).matched, true, text);
  }
  const platformText = 'Flight CL two going to Bangalore is being departed from the platform five.';
  assert.equal(parseAirportAnnouncement(platformText).gate, '');
  assert.equal(parseAirportAnnouncement('Flight CL two going to Bangalore is departing from gate number five.').gate, '5');
});

test('Airport preserves platform, gate, status and flight details from the original transcript', () => {
  const announcement = 'Flight fifty six going to Bangalore is being departed from platform sixty six.';
  const parsed = matchAirportAnnouncement([announcement, 'Flight 56 to Bangalore is departing.'], {
    flightNumber: '56', destination: 'Bangalore', context: 'departure',
  });
  assert.equal(parsed.matched, true);
  assert.equal(parsed.flightNumber, '56');
  assert.equal(parsed.destination, 'Bangalore');
  assert.equal(parsed.status, 'departure');
  assert.equal(parsed.platform, '66');
  assert.equal(parsed.gate, '');
  const both = parseAirportAnnouncement('Flight 56 to Bangalore is arriving at gate 21 and platform 66.');
  assert.equal(both.platform, '66');
  assert.equal(both.gate, '21');
  assert.equal(parseAirportAnnouncement('Flight 56 to Bangalore is landing at gate 21.').status, 'arrival');
  assert.match(appSource, /item\.platform&&item\.gate\?'PLATFORM · GATE'/);
});

test('Bank token is decisive despite missing or conflicting optional details', () => {
  const alert = { token: 'forty two', service: 'Account Services' };
  const announcement = 'Token number forty-two for Account Services, please proceed to counter number six.';
  assert.deepEqual(parseFinancialAnnouncement(announcement, 'bank'), {
    token: '42', applicationNumber: '', counter: '6', platform: '', gate: '', room: '', department: '', service: 'Account Services', status: 'call',
  });
  assert.equal(matchFinancialAnnouncement(announcement, alert, 'bank').matched, true);
  assert.equal(matchFinancialAnnouncement('Token number 24, please proceed to counter 6.', alert, 'bank').matched, false);
  assert.equal(parseFinancialAnnouncement('Token four two, please proceed to counter six.', 'bank').token, '42');
  assert.equal(matchFinancialAnnouncement('Token 42 was mentioned during a meeting.', alert, 'bank').matched, true);
  assert.equal(matchFinancialAnnouncement('Token 42 for Loan Services, proceed to counter 6.', alert, 'bank').matched, true);
  assert.equal(matchFinancialAnnouncement('Token 42 for Account Services, proceed to counter 7.', { ...alert, counter: '6' }, 'bank').matched, true);
  assert.equal(parseFinancialAnnouncement('Token 42, proceed to counter is number three.', 'bank').counter, '3');
  const source = 'Token 42, please proceed to counter number six.';
  const translationWithoutCounter = 'Token 42, please come forward.';
  const translatedMatch = matchFinancialAnnouncement([source, translationWithoutCounter], { token: '42' }, 'bank');
  assert.equal(translatedMatch.matched, true);
  assert.equal(translatedMatch.counter, '6');
  assert.equal(matchFinancialAnnouncement([source, translationWithoutCounter], { token: '42', counter: '5' }, 'bank').matched, true);
  assert.equal(parseFinancialAnnouncement('Token 42, proceed to counter six.', 'bank').counter, '6');
});

test('Bank Telugu counter words are extracted from the original transcript and kept distinct from the token', () => {
  const original = 'బ్యాంక్ టోకెన్ నంబర్ 56 గల వ్యక్తులు మూడో కౌంటర్ దగ్గరికి రావాల్సిందిగా కోరుతున్నాం.';
  const parsed = parseFinancialAnnouncement(original, 'bank');
  assert.equal(parsed.token, '56');
  assert.equal(parsed.counter, '3');
  assert.equal(matchFinancialAnnouncement(original, { token: '56', counter: '3' }, 'bank').matched, true);
  assert.equal(matchFinancialAnnouncement(original, { token: '55', counter: '3' }, 'bank').matched, false);
  assert.equal(matchFinancialAnnouncement(original, { token: '56', counter: '4' }, 'bank').matched, true);
  assert.equal(matchFinancialAnnouncement('టోకెన్ 156 ప్రకటించారు.', { token: '56' }, 'bank').matched, false);

  const variants = [
    ['కౌంటర్ నంబర్ మూడు', '3'],
    ['మూడు కౌంటర్ దగ్గరకు', '3'],
    ['మూడవ కౌంటర్.', '3'],
    ['మొదటి కౌంటర్', '1'],
    ['రెండో కౌంటర్', '2'],
    ['నాలుగో కౌంటర్', '4'],
    ['ఐదో కౌంటర్', '5'],
    ['ఆరవ కౌంటర్', '6'],
    ['ఏడో కౌంటర్', '7'],
    ['ఎనిమిదో కౌంటర్', '8'],
    ['తొమ్మిదో కౌంటర్', '9'],
    ['పదో కౌంటర్', '10'],
    ['counter third', '3'],
    ['counter number 3', '3'],
  ];
  for (const [phrase, expected] of variants) {
    assert.equal(parseFinancialAnnouncement(`Token 56, ${phrase}.`, 'bank').counter, expected, phrase);
  }

  const translationWithoutCounter = 'Token 56, please come forward.';
  const bothTranscripts = parseFinancialAnnouncement([original, translationWithoutCounter], 'bank');
  assert.equal(bothTranscripts.token, '56');
  assert.equal(bothTranscripts.counter, '3');
  assert.match(appSource, /locationValue=item\.counter\|\|item\.platform\|\|'—'/);
});

test('Bank announced platform is distinct from counter and the original location survives translation changes', () => {
  const platformAnnouncement = 'Bank token number two is being called to the platform number five.';
  const platform = matchFinancialAnnouncement([platformAnnouncement, 'Token number 2 is called.'], { token: '2' }, 'bank');
  assert.equal(platform.matched, true);
  assert.equal(platform.token, '2');
  assert.equal(platform.platform, '5');
  assert.equal(platform.counter, '');
  const platformAndToken = parseFinancialAnnouncement('Token 2, please proceed to platform 5.', 'bank');
  assert.equal(platformAndToken.token, '2');
  assert.equal(platformAndToken.platform, '5');
  assert.equal(platformAndToken.counter, '');
  const counterAnnouncement = 'Token 56, please proceed to counter number three.';
  const counter = matchFinancialAnnouncement([counterAnnouncement, 'Token 56, please come forward.'], { token: '56' }, 'bank');
  assert.equal(counter.counter, '3');
  assert.equal(counter.platform, '');
  assert.match(appSource, /locationLabel=item\.counter\?'COUNTER':item\.platform\?'PLATFORM'/);
});

test('shared location extraction recognizes supported native-script cardinal and ordinal forms', () => {
  const samples = [
    ['Telugu cardinal', 'కౌంటర్ నంబర్ మూడు', 'counter', '3'],
    ['Telugu ordinal', 'ఐదో ప్లాట్‌ఫారమ్', 'platform', '5'],
    ['Hindi number marker', 'प्लेटफॉर्म नंबर पांच', 'platform', '5'],
    ['Hindi ordinal', 'तीसरे काउंटर पर', 'counter', '3'],
    ['Tamil ordinal', 'ஐந்தாவது நடைமேடை', 'platform', '5'],
    ['Tamil counter', 'மூன்றாவது கவுண்டர்', 'counter', '3'],
    ['Kannada ordinal', 'ಐದನೇ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್', 'platform', '5'],
    ['Kannada counter', 'ಮೂರನೇ ಕೌಂಟರ್', 'counter', '3'],
    ['Malayalam ordinal', 'അഞ്ചാം പ്ലാറ്റ്ഫോം', 'platform', '5'],
    ['Malayalam counter', 'മൂന്നാം കൗണ്ടർ', 'counter', '3'],
    ['Marathi number marker', 'प्लॅटफॉर्म क्रमांक पाच', 'platform', '5'],
    ['Marathi counter inflection', 'तिसऱ्या काउंटरवर', 'counter', '3'],
    ['Numeric digits', 'gate 21', 'gate', '21'],
    ['Native Devanagari digits', 'गेट २१', 'gate', '21'],
    ['Number beside another identifier', 'टोकन नंबर दो पांचवां प्लेटफॉर्म', 'platform', '5'],
  ];
  for (const [name, transcript, field, expected] of samples) {
    assert.equal(extractLocationDetails(transcript)[field], expected, name);
  }
  assert.deepEqual(extractLocationDetails('Flight 56 arrives soon.'), { platform: '', gate: '', counter: '', room: '' });
});

test('shared extraction uses original fields first and translations only to fill missing details in all environments', () => {
  const bank = extractAnnouncementDetails('టోకెన్ నంబర్ 56 మూడో కౌంటర్', 'Token 56, please come forward.', 'Bank', 'te-IN');
  assert.equal(bank.token, '56');
  assert.equal(bank.counter, '3');
  assert.equal(bank.provenance.counter, 'original');
  const tamilBank = extractAnnouncementDetails('டோக்கன் எண் இரண்டு ஐந்தாவது நடைமேடை', 'Token 2, please come forward.', 'Bank', 'ta-IN');
  assert.equal(tamilBank.token, '2');
  assert.equal(tamilBank.platform, '5');
  assert.equal(tamilBank.provenance.platform, 'original');
  const bus = extractAnnouncementDetails('బస్సు నంబర్ 64 ప్లాట్‌ఫారమ్ నంబర్ ఐదు', 'Bus 64 from Nellore to Tirupati platform 5.', 'Bus Station', 'te-IN');
  assert.equal(bus.bus, '64');
  assert.equal(bus.platform, '5');
  assert.equal(bus.provenance.platform, 'original');
  const rail = extractAnnouncementDetails('Train 123 is arriving.', 'Train 123 is arriving at platform 5 in Chennai.', 'Railway Station', 'en-IN');
  assert.equal(rail.platform, '5');
  assert.equal(rail.provenance.platform, 'translation');
  const airport = extractAnnouncementDetails('Flight 56 departing from platform 66.', 'Flight 56 to Bangalore is departing.', 'Airport', 'en-IN');
  assert.equal(airport.platform, '66');
  const hospital = extractAnnouncementDetails('టోకెన్ నంబర్ 42 మూడో గదిలోకి రండి', 'Token 42, proceed to room 3.', 'Hospital', 'te-IN');
  assert.equal(hospital.token, '42');
  assert.equal(hospital.room, '3');
  const office = extractAnnouncementDetails('దరఖాస్తు నంబర్ 205 కౌంటర్ నంబర్ మూడు', 'Application 205, report to counter 3.', 'Government Office', 'te-IN');
  assert.equal(office.applicationNumber, '205');
  assert.equal(office.counter, '3');
});

test('Government application number is primary; department and counter remain display details', () => {
  const alert = { applicationNumber: 'two hundred five', department: 'Revenue', counter: '3' };
  const announcement = 'Application number 205, please report to the Revenue Department, counter number 3.';
  assert.deepEqual(parseFinancialAnnouncement(announcement, 'government'), {
    token: '', applicationNumber: '205', counter: '3', platform: '', gate: '', room: '', department: 'Revenue', service: '', status: 'call',
  });
  assert.equal(matchFinancialAnnouncement(announcement, alert, 'government').matched, true);
  assert.equal(matchFinancialAnnouncement('Application number 206, Revenue Department, counter 3.', alert, 'government').matched, false);
  assert.equal(parseFinancialAnnouncement('Application two zero five, please report to Revenue Department counter three.', 'government').applicationNumber, '205');
  assert.equal(matchFinancialAnnouncement('Application 205, Transport Department, counter 3.', alert, 'government').matched, true);
  assert.equal(matchFinancialAnnouncement('Application 205, Revenue Department, counter 4.', alert, 'government').matched, true);
  assert.equal(matchFinancialAnnouncement('Application 1205, Revenue Department, counter 3.', alert, 'government').matched, false);
  assert.equal(matchFinancialAnnouncement('Application 205, please report to the Revenue Department, room 9, counter 3.', { ...alert, room: '9' }, 'government').matched, true);
});

test('critical instructions are surfaced separately while drills and false alarms are suppressed', () => {
  assert.equal(isCriticalAnnouncement('Please evacuate the terminal immediately.'), true);
  assert.equal(isCriticalAnnouncement('Fire alarm in the building.'), true);
  assert.equal(isCriticalAnnouncement('This is only a fire drill.'), false);
  assert.equal(isCriticalAnnouncement('That was a false alarm.'), false);
});

test('History stores every processed transcript and preserves extracted details across environments', () => {
  assert.match(appSource, /localStorage\.getItem\('suniye\.announcement-history'/);
  assert.match(appSource, /localStorage\.setItem\('suniye\.announcement-history',JSON\.stringify\(announcementHistory\.slice\(0,250\)\)\)/);
  assert.match(appSource, /setAnnouncementHistory\(current=>\[capturedEntry/);
  assert.match(appSource, /setAnnouncementHistory\(current=>current\.some\(existing=>existing\.id===activityId\)/);
  assert.match(appSource, /matchRailwayAnnouncement\(\[item\.text,matchingText\],railwayPrefs\)/);
  assert.match(appSource, /matchAirportAnnouncement\(\[item\.text,matchingText\],airportPrefs\)/);
  assert.match(appSource, /matchFinancialAnnouncement\(\[item\.text,matchingText\],env==='Bank'\?bankPrefs:governmentPrefs/);
});
