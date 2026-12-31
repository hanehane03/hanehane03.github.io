'use strict';

// Single device only. Keep persistence apart from the round and UI.
function localRecords(getStorage = () => window.localStorage) {
  const key = 'hitsujiyagi.v1';
  let saved = {rows:[], sound:true};
  let persistent = true;
  try {
    const data = JSON.parse(getStorage().getItem(key) || '{}');
    saved = {rows:QuizRules.ranking(data?.rows), sound:data?.sound !== false};
  } catch { persistent = false; }
  function commit() {
    try {
      getStorage().setItem(key,JSON.stringify(saved));
      persistent = true;
    } catch { persistent = false; }
  }
  return {
    get best() { return saved.rows[0]?.score || 0; },
    get rows() { return saved.rows.slice(); },
    get persistent() { return persistent; },
    get sound() { return saved.sound; },
    set sound(enabled) { saved.sound = enabled; commit(); },
    record(round) {
      if (!round.finished) return;
      const entry = {score:round.score, combo:round.longest, time:Date.now()};
      saved.rows = QuizRules.ranking([entry,...saved.rows]);
      commit();
    }
  };
}
