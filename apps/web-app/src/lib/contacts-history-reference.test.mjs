import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceHistoricalGroups, referenceHistoricalPage } from './contacts-history-reference.mjs';

const fact = (id, name, date, overrides = {}) => ({ id, workspaceId: 'w1', locationId: 'site1', email: ' person@EXAMPLE.test ', firstName: name, occurredAt: date, ...overrides });

test('regroupe les participations autorisées et conserve la dernière valeur renseignée et tous les faits', () => {
  const rows = [fact('1','Jean','2026-01-12T10:00:00Z'), fact('2','Jean-Pierre','2026-02-18T10:00:00Z'), fact('3','JP','2026-03-25T10:00:00Z'), fact('4','Jean','2026-04-08T10:00:00Z'), fact('5','  ','2026-04-09T10:00:00Z')];
  const [group] = referenceHistoricalGroups(rows);
  assert.equal(group.email, 'person@example.test');
  assert.equal(group.displayName, 'Jean');
  assert.equal(group.participationCount, 5);
  assert.deepEqual(group.events.map(row => row.firstName), ['  ', 'Jean', 'JP', 'Jean-Pierre', 'Jean']);
});

test('recherche sur ancien prénom et agrégats calculés avant pagination', () => {
  const rows = [fact('1','Jean-Pierre','2026-01-01T00:00:00Z',{lastName:'Ancien'}), fact('2','Jean','2026-02-01T00:00:00Z'), fact('3','Jean-Pierre','2026-03-01T00:00:00Z',{email:'autre@example.test'})];
  const result = referenceHistoricalPage(rows, { query:'jean-pierre', pageSize:1 });
  assert.equal(result.totalGroups, 2);
  assert.equal(result.totalParticipations, 3);
  assert.equal(result.rows.length, 1);
  assert.equal(referenceHistoricalPage(rows,{query:'jean-pierre', page:2, pageSize:1}).rows[0].displayName,'Jean');
  const ancien = referenceHistoricalPage(rows,{query:'ancien'}).rows[0];
  assert.equal(ancien.displayName,'Jean');
  assert.equal(ancien.displayLastName,null);
});

test('volume synthétique : dix participations par adresse, sans changement du nombre de faits', () => {
  const rows = Array.from({length: 10000}, (_, i) => fact(String(i),'Test','2026-01-01T00:00:00Z',{email:`u${Math.floor(i/10)}@example.test`}));
  const result = referenceHistoricalPage(rows,{pageSize:25});
  assert.equal(result.totalGroups,1000);
  assert.equal(result.totalParticipations,10000);
  assert.equal(result.rows.length,25);
  assert.ok(result.rows.every(group => group.participationCount===10));
});

test('pas de rapprochement intersite, intercommerce, adresse invalide ou variante locale', () => {
  const rows = [fact('a','A','2026-01-01T00:00:00Z'), fact('b','B','2026-01-01T00:00:00Z',{locationId:'site2'}), fact('c','C','2026-01-01T00:00:00Z',{workspaceId:'w2'}), fact('d','D','2026-01-01T00:00:00Z',{email:'invalid'}), fact('e','E','2026-01-01T00:00:00Z',{email:'invalid'}), fact('f','F','2026-01-01T00:00:00Z',{email:'Person@example.test'}), fact('g','G','2026-01-01T00:00:00Z',{email:'person+tag@example.test'}), fact('h','H','2026-01-01T00:00:00Z',{email:'per.son@example.test'})];
  assert.equal(referenceHistoricalGroups(rows).length, 8);
  assert.equal(referenceHistoricalGroups([fact('i','I','2026-01-01T00:00:00Z',{email:'\tperson@example.test\u00a0'}), fact('j','J','2026-01-01T00:00:00Z')]).length, 1);
});

test('ordre déterministe pour des événements simultanés et refus des sources incomplètes', () => {
  const rows = [fact('a','Ancien','2026-01-01T00:00:00Z'),fact('b','Récent','2026-01-01T00:00:00Z')];
  assert.equal(referenceHistoricalGroups(rows)[0].displayName, 'Récent');
  assert.equal(referenceHistoricalGroups(rows.reverse())[0].displayName, 'Récent');
  assert.throws(() => referenceHistoricalGroups([fact('a','A','bad date')]));
  assert.throws(() => referenceHistoricalGroups([fact('a','A','2026-01-01T00:00:00Z',{locationId:''})]));
  assert.throws(() => referenceHistoricalGroups([rows[0],rows[0]]));
  assert.equal(referenceHistoricalGroups([fact('z','Plus ancien','2026-01-01T00:00:00.123001Z'),fact('a','Plus récent','2026-01-01T00:00:00.123999Z')])[0].displayName, 'Plus récent');
});
