import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRecords,storeRecords} from '../storage.js';
const data=new Map();
globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
Object.defineProperty(globalThis,'navigator',{value:{locks:{request:async(name,fn)=>fn()}},configurable:true});
const r={id:'test-storage-1',lift:'Bench',weight:100,sets:1,reps:1,createdAt:'2026-11-23T12:00:00.000Z'};
test('writes merge latest durable data rather than stale UI state',async()=>{
  data.clear();await storeRecords([r]);await storeRecords([{...r,id:'test-storage-2'}]);assert.equal(loadRecords().length,2);
});
test('corrupt storage is never silently overwritten',async()=>{
  data.set('pr-pocket.records.v1','broken');await assert.rejects(storeRecords([r]));assert.equal(data.get('pr-pocket.records.v1'),'broken');data.clear();
});
test('quota failures leave prior history intact',async()=>{
  await storeRecords([r]);const original=localStorage.setItem;localStorage.setItem=()=>{throw Error('Quota exceeded');};
  try{await assert.rejects(storeRecords([{...r,id:'test-storage-3'}]),/Quota/);assert.equal(loadRecords().length,1);}finally{localStorage.setItem=original;}
});

test('editing updates one record in place and older backups cannot revert it',async()=>{
  const {updateRecord}=await import('../storage.js');data.clear();
  const other={...r,id:'other-record'};await storeRecords([r,other]);
  const updated=await updateRecord(r,{lift:'Bench press',weight:105,sets:2,reps:3,performedOn:'2026-11-01'});
  assert.equal(updated.length,2);const edited=updated.find(record=>record.id===r.id);
  assert.equal(edited.lift,'Bench press');assert.equal(edited.revision,1);assert.equal(edited.createdAt,r.createdAt);assert.equal(edited.performedOn,'2026-11-01');
  await storeRecords([r]);assert.equal(loadRecords().find(record=>record.id===r.id).lift,'Bench press');
  await assert.rejects(updateRecord(r,{lift:'Stale name',weight:100,sets:1,reps:1}),/changed/);
  assert.equal(loadRecords().find(record=>record.id===other.id).lift,other.lift);
});
test('invalid edits and failed writes leave the original intact',async()=>{
  const {updateRecord}=await import('../storage.js');data.clear();await storeRecords([r]);
  await assert.rejects(updateRecord(r,{lift:'',weight:100,sets:1,reps:1}));assert.deepEqual(loadRecords(),[r]);
  const original=localStorage.setItem;localStorage.setItem=()=>{throw Error('Quota exceeded');};
  try{await assert.rejects(updateRecord(r,{lift:'Bench press',weight:100,sets:1,reps:1}),/Quota/);assert.deepEqual(loadRecords(),[r]);}finally{localStorage.setItem=original;}
});
