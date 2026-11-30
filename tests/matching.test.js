import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  extractHospitalCriteria,
  parseHospitalAnnouncement,
  hospitalAnnouncementMatches,
  matchBusAnnouncement,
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

test('Hospital matcher normalizes numeric and spoken English token formats', () => {
  const announcement = 'Patient with token forty-two, please come to the cardiology counter.';
  assert.equal(parseHospitalAnnouncement(announcement).token, '42');
  assert.equal(hospitalAnnouncementMatches(announcement, hospitalAlert), true);
  assert.equal(hospitalAnnouncementMatches('Token 42, proceed to neurology counter.', hospitalAlert), false);
});

test('Hospital matcher rejects unrelated tokens and conversations without a token', () => {
  assert.equal(hospitalAnnouncementMatches('Token number 24, please proceed.', hospitalAlert), false);
  assert.equal(hospitalAnnouncementMatches('Token 43, please proceed.', hospitalAlert), false);
  assert.equal(hospitalAnnouncementMatches('Please proceed to the cardiology counter.', hospitalAlert), false);
});

test('Hospital alert intent accepts a number word entered in its token field', () => {
  const criteria = extractHospitalCriteria({ token: 'forty-two', department: 'Cardiology' });
  assert.equal(criteria.token, '42');
  assert.equal(hospitalAnnouncementMatches('Token 42, cardiology department.', criteria), true);
});

test('exact Lilliput token 42 room 9 announcement matches the configured Hospital alert', () => {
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
    token: '42', room: '9', department: '', doctor: 'Lilliput',
  });
  assert.equal(hospitalAnnouncementMatches(transcript, alert), true);
  assert.equal(hospitalAnnouncementMatches([transcript, 'Token 42 is announced.'], alert), true);
  assert.equal(hospitalAnnouncementMatches([transcript, 'Token 42 with doctor Ada is announced to room 9.'], alert), false);
});

test('configured Hospital doctor and room reject incorrect spoken details', () => {
  const alert = extractHospitalCriteria({ token: '42', doctor: 'Dr. Lilliput', room: 'Room nine' });
  assert.equal(hospitalAnnouncementMatches(
    'Token 42 with the doctor name of Ada is announced to come to room number nine.', alert,
  ), false);
  assert.equal(hospitalAnnouncementMatches(
    'Token 42 with the doctor name of Lilliput is announced to come to room number eight.', alert,
  ), false);
  assert.equal(hospitalAnnouncementMatches(
    'Token 43 with the doctor name of Lilliput is announced to come to room number nine.', alert,
  ), false);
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

test('the exact final bus transcript carries Platform 3 through the existing notification field', () => {
  const transcript = 'Bus number sixty four going from Nellore to Tirupati is arriving on the platform three.';
  const parsed = matchBusAnnouncement(transcript, { bus: '64', from: 'Nellore', to: 'Tirupati' });
  assert.deepEqual(parsed, { bus: '64', from: 'Nellore', to: 'Tirupati', platform: '3', matched: true, uncertain: false });
  assert.match(appSource, /entry=\{\.\.\.item,\.\.\.parsed,environment:env/);
  assert.match(appSource, /alertEvent=\{\.\.\.entry,alertId:/);
  assert.ok(appSource.includes("<small>{alert.environment==='Hospital'?'CONSULTATION ROOM':'PLATFORM'}</small><b>{alert.environment==='Hospital'?(alert.room||'—'):(alert.platform||'—')}</b>"));
});

test('Bus matching extracts digit platforms and leaves missing platforms empty', () => {
  const preferences = { bus: '64', from: 'Nellore', to: 'Tirupati' };
  assert.equal(matchBusAnnouncement('Bus 64 from Nellore to Tirupati platform 3.', preferences).platform, '3');
  assert.equal(matchBusAnnouncement('Bus 64 from Nellore to Tirupati is arriving.', preferences).platform, '');
});

test('Bus matching rejects wrong buses and either wrong route endpoint', () => {
  const preferences = { bus: '64', from: 'Nellore', to: 'Tirupati' };
  assert.equal(matchBusAnnouncement('Bus 63 from Nellore to Tirupati platform 3.', preferences).matched, false);
  assert.equal(matchBusAnnouncement('Bus 64 from Chennai to Tirupati platform 3.', preferences).matched, false);
  assert.equal(matchBusAnnouncement('Bus 64 from Nellore to Vijayawada platform 3.', preferences).matched, false);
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
  assert.match(announcement, /if\(matched\)[\s\S]*claimNotificationEvent\(notifiedFinalEventsRef\.current,eventIdentity\)[\s\S]*setAlert\(alertEvent\);fireAlertSignals\(\)/);
  assert.match(appSource, /alert\.platform\|\|'—'/);
  assert.doesNotMatch(appSource.slice(acknowledgeStart, acknowledgeEnd), /endListeningSession\(/);
  assert.match(appSource, /function startAlertAlarm\(\)[\s\S]*setInterval\(/);
  assert.match(appSource, /function previewAlarmSound\(soundId\)[\s\S]*playAlarmPattern\(soundId\)/);
});
