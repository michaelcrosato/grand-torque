// src/director/timingTrack.ts
function markChanges(w, book) {
  for (const [i, c] of w.cars.entries()) {
    const { armed, lap, lapStart, rank: rank3, valid, clean, penalty, finish } = c.timing;
    const row2 = book[i], old = row2[row2.length - 1];
    if (old && old.armed === armed && old.lap === lap && old.lapStart === lapStart && old.rank === rank3 && old.valid === valid && old.clean === clean && old.penalty === penalty && old.finish === finish) continue;
    let at3 = w.time;
    if (old) {
      if (finish >= 0 && old.finish < 0) at3 = finish - penalty;
      else if (armed && (!old.armed || lap !== old.lap)) at3 = lapStart;
      at3 = clamp(at3, Math.max(old.at, w.time - DT), w.time);
    }
    if (old && old.rank !== rank3 && at3 < w.time - 1e-9) {
      row2.push({ at: at3, armed, lap, lapStart, rank: old.rank, valid, clean, penalty, finish });
      at3 = w.time;
    }
    row2.push({ at: at3, armed, lap, lapStart, rank: rank3, valid, clean, penalty, finish });
  }
}
function cursor(row2, now) {
  let lo = 0, hi = row2.length;
  while (lo + 1 < hi) {
    const i = lo + hi >>> 1;
    if (row2[i].at <= now + 1e-9) lo = i;
    else hi = i;
  }
  return lo;
}
var pageFrom = (row2, at3) => row2.slice(cursor(row2, at3));
function validMarks(book, grid7, offset) {
  if (!Array.isArray(book) || book.length !== grid7) return false;
  for (const row2 of book) {
    if (!Array.isArray(row2) || row2.length < 1 || !(row2[0]?.at <= offset + 1e-8)) return false;
    let prev = -Infinity;
    for (const m of row2) {
      if (!m || !Number.isFinite(m.at) || m.at < prev || !Number.isSafeInteger(m.lap) || m.lap < 0 || !Number.isFinite(m.lapStart) || !Number.isSafeInteger(m.rank) || m.rank < 1 || m.rank > grid7 || !Number.isFinite(m.penalty) || m.penalty < 0 || !Number.isFinite(m.finish) || m.finish < 0 && m.finish !== -1 || typeof m.armed !== "boolean" || typeof m.clean !== "boolean" || typeof m.valid !== "boolean") return false;
      prev = m.at;
    }
  }
  return true;
}
function followClock(tape, now, c, i) {
  const row2 = tape.timing?.[i], t2 = c.timing;
  if (row2) {
    const m = row2[cursor(row2, now)];
    t2.armed = m.armed;
    t2.lap = m.lap;
    t2.lapStart = m.lapStart;
    t2.clean = m.clean;
    t2.valid = m.valid;
    t2.penalty = m.penalty;
    t2.finish = m.finish;
    t2.rank = m.rank;
  } else {
    const laps = tape.laps[i], points = tape.events, until = now + 1e-8, id = c.entry.id;
    let lap = 0;
    while (lap < laps.length && laps[lap].end <= until) lap++;
    t2.lap = lap;
    t2.rank = c.now.place || 1;
    t2.finish = -1;
    t2.penalty = 0;
    t2.clean = t2.valid = true;
    t2.armed = lap > 0 || c.entry.station >= 0;
    t2.lapStart = lap ? laps[lap - 1].end : 0;
    for (const e2 of points) {
      if (e2.t > until || e2.actor !== id) continue;
      if (e2.kind === "gate" && e2.value === 0 && !lap) {
        t2.armed = true;
        t2.lapStart = e2.t;
        t2.valid = true;
      }
      if (e2.kind === "rail" || e2.kind === "reset" || e2.kind === "cut") {
        if (e2.t >= t2.lapStart) t2.valid = false;
        t2.clean = false;
      }
      if (e2.kind === "reset" && ["race", "team", "versus"].includes(tape.spec.rule) && !tape.spec.online) t2.penalty += defaults.penalty;
      if (e2.kind === "finish") {
        t2.finish = e2.value;
        t2.penalty = Math.max(0, e2.value - e2.t);
      }
    }
  }
  t2.prior = t2.rank;
  c.now.place = t2.rank;
}

