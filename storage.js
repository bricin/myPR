import {mergeRecords,validate} from './core.js';
const KEY = 'pr-pocket.records.v1';
export function loadRecords() {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw Error('Device storage is damaged. Export the original browser data before clearing storage.');
  return mergeRecords(parsed);
}
export async function storeRecords(incoming) {
  const write = () => {
    const records = mergeRecords(loadRecords(), incoming);
    localStorage.setItem(KEY, JSON.stringify(records));
    return records;
  };
  // Web Locks prevents lost updates across tabs; older browsers should use one tab.
  return navigator.locks ? navigator.locks.request('pr-pocket-records', write) : write();
}
export function loadPreferences() {
  try { return JSON.parse(localStorage.getItem('pr-pocket.preferences.v1') || '{}'); } catch { return {}; }
}
export function storePreferences(prefs) { localStorage.setItem('pr-pocket.preferences.v1', JSON.stringify(prefs)); }

export async function updateRecord(original,changes) {
  const write=()=>{
    const records=loadRecords(),current=records.find(record=>record.id===original.id);
    if(!current||JSON.stringify(current)!==JSON.stringify(validate(original)))throw Error('This entry changed in another tab or restore. Cancel editing and open the latest entry.');
    const edited=validate({...current,lift:changes.lift,weight:changes.weight,sets:changes.sets,reps:changes.reps,performedOn:changes.performedOn,
      revision:(current.revision||0)+1,updatedAt:new Date().toISOString()});
    const next=mergeRecords(records,[edited]);
    localStorage.setItem(KEY,JSON.stringify(next));return next;
  };
  return navigator.locks?navigator.locks.request('pr-pocket-records',write):write();
}
