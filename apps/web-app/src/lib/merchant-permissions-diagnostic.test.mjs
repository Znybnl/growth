import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("#1019 diagnostic agrégé en lecture seule : anomalies et droits historiques", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create table merchant_users(id text, merchant_id text);
      create table merchant_workspace_memberships(id text, merchant_user_id text, workspace_id text, status text, role text);
      create table merchant_membership_locations(membership_id text, merchant_id text);
      create table merchants(id text, workspace_id text, location_status text);
      insert into merchant_users values ('ok','s1'),('missing','s1'),('suspended','s1'),('no_site','s1'),('bad_role','s1'),('archived','old'),('cross','other'),('alternate','s1');
      insert into merchants values ('s1','a','active'),('old','a','archived'),('other','b','active'),('s2','a','active');
      insert into merchant_workspace_memberships values
        ('ok','ok','a','active','owner'),('suspended','suspended','a','suspended','owner'),
        ('no_site','no_site','a','active','manager'),('bad_role','bad_role','a','active',null),
        ('archived','archived','a','active','owner'),('cross','cross','a','active','owner'),
        ('alternate','alternate','a','active','owner');
      insert into merchant_membership_locations values
        ('ok','s1'),('suspended','s1'),('bad_role','s1'),('archived','old'),('cross','other'),('alternate','s2');
    `);
    const sql = readFileSync(new URL("../../../../scripts/diagnostic-merchant-permissions-1019.sql", import.meta.url), "utf8");
    const result = await db.exec(sql);
    const rows = result.find(r => r.rows.length)?.rows;
    assert.deepEqual(Object.fromEntries(Object.entries(rows[0]).map(([key,value])=>[key,Number(value)])), {
      comptes:8, sans_adhesion_active:2, avec_suspension:1, sans_site_valide:6,
      droits_non_etablis_a_analyser:6, acces_historique_a_verifier:7, donnees_incoherentes:2, adhesion_sans_site_valide:3, notifications_sites_implicites_a_verifier:4,
    });
    assert.equal(Number((await db.query("select count(*) n from merchant_users")).rows[0].n),8);
  } finally { await db.close(); }
});
