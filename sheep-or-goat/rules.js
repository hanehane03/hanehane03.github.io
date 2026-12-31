'use strict';

const QuizRules = (() => {
  // Six 10-second stages. Use absolute boundaries so frame delays never accumulate.
  const stages = [3, 4, 5, 7, 9, 12];
  const slots = stages.flatMap((count, stage) =>
    Array.from({length:count}, (_, i) => ({
      start: (stage + i / count) * 10000,
      end: (stage + (i + 1) / count) * 10000,
      stage
    })));
  const total = slots.length;
  const duration = slots.at(-1).end;

  function shuffle(list) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function deck(photos) {
    // Each level has a separate pool. Split each pool evenly between species.
    return [6,8,6].flatMap((n, level) => {
      const picks = ['s','g'].flatMap(kind => {
        const pool = photos.filter(p => p.kind === kind && p.level === level);
        if (pool.length < n) throw new Error('画像が足りません');
        return shuffle(pool).slice(0,n);
      });
      return shuffle(picks);
    });
  }

  class Round {
    constructor(cards) {
      this.cards = cards;
      this.answers = [];
      this.index = 0;
      this.score = 0;
      this.combo = 0;
      this.longest = 0;
      this.elapsed = 0;
    }
    get slot() { return slots[this.index]; }
    get card() { return this.cards[this.index]; }
    get finished() { return this.index >= total; }
    get locked() { return this.finished || this.answers.length > this.index; }
    advance(ms) {
      this.elapsed = Math.max(this.elapsed, Math.min(ms,duration));
      while (!this.finished && this.elapsed >= this.slot.end) {
        if (!this.locked) {
          this.answers.push(null);
          this.combo = 0;
        }
        ++this.index;
      }
    }
    // Exactly one answer per displayed card. Ignore late events on a changed card.
    choose(kind, ms) {
      const shown = this.index;
      this.advance(ms);
      if (shown !== this.index || this.locked || ms < this.slot.start ||
          (kind !== 's' && kind !== 'g')) return null;
      this.answers.push(kind);
      const hit = kind === this.card.kind;
      if (hit) {
        ++this.score;
        ++this.combo;
        this.longest = Math.max(this.combo,this.longest);
      } else this.combo = 0;
      return hit;
    }
  }

  function ranking(rows) {
    if (!Array.isArray(rows)) return [];
    return rows.filter(x => x && Number.isInteger(x.score) && x.score >= 0 && x.score <= total &&
      Number.isInteger(x.combo) && x.combo >= (x.score ? 1 : 0) && x.combo <= x.score &&
      Number.isSafeInteger(x.time) && x.time > 0 && x.time < 8640000000000000)
      .map(({score,combo,time}) => ({score,combo,time}))
      .sort((a,b) => b.score-a.score || b.combo-a.combo || b.time-a.time).slice(0,5);
  }
  return {slots, total, duration, Round, deck, ranking};
})();
if (typeof module !== 'undefined') module.exports = QuizRules;
