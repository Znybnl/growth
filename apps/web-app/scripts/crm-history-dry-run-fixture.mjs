import { planHistoricalBridge } from '../src/lib/crm-history-dry-run.mjs';

// Hard-coded synthetic fixtures only. No inputs, secrets, database or production access.
const associations = [{workspaceId:'fixture-workspace',locationId:'fixture-site',scopeId:'fixture-scope',validFrom:'2020-01-01T00:00:00Z',validUntil:null,verified:true}];
const facts = [
  {id:'fixture-1',workspaceId:'fixture-workspace',locationId:'fixture-site',occurredAt:'2026-01-01T00:00:00Z',email:'Alice@example.test',deleted:false,archived:false,test:false},
  {id:'fixture-2',workspaceId:'fixture-workspace',locationId:'fixture-site',occurredAt:'2026-01-01T00:00:00Z',email:'alice@example.test',deleted:false,archived:false,test:false},
  {id:'fixture-3',workspaceId:'fixture-workspace',locationId:'fixture-site',occurredAt:'2026-01-01T00:00:00Z',email:'bob@example.test',deleted:false,archived:false,test:false},
];
process.stdout.write(`${JSON.stringify(planHistoricalBridge({facts,associations}).counts)}\n`);
