var VIETNAM_AHEAD_OF_UTC_MS = 7 * 60 * 60 * 1000;
var ONE_DAY_MS = 24 * 60 * 60 * 1000;
var SPREADING_MULTIPLIER = 2654435761;

export function vietnamDayNumber(instantMs) {
  return Math.floor((instantMs + VIETNAM_AHEAD_OF_UTC_MS) / ONE_DAY_MS);
}

export function dishOfDayIndex(instantMs, dishCount) {
  return (Math.imul(vietnamDayNumber(instantMs), SPREADING_MULTIPLIER) >>> 0) % dishCount;
}

export function anotherDishIndex(showingIndex, dishCount, randomBelowOne) {
  var stepsAhead = 1 + Math.floor(randomBelowOne * (dishCount - 1));
  return (showingIndex + stepsAhead) % dishCount;
}
