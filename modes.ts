// Match modes. The numbers are part of the wire protocol and the lobby
// <select> order in index.html, so never renumber an existing mode.
export const Mode = Object.freeze({
  Classic: 0,
  Mayhem: 1,
  Crown: 2,
  Rush: 3,
  Heist: 4,
  Siege: 5,
  GunGame: 6,
  Infection: 7,
  CaptureFlag: 8,
  LastStanding: 9,
  Hunt: 10,
});

// Display names, indexed by mode number.
export const modeNames = [
  "Classic Riot",
  "Total Mayhem",
  "Crown Chase",
  "Rift Rush",
  "Core Heist",
  "Core Siege",
  "Gun Game",
  "Infection",
  "Capture the Flag",
  "Last Pilot Standing",
  "Island Hunt",
];

// Modes that split pilots into two sides.
export const teamModes: readonly number[] = [
  Mode.Siege,
  Mode.Infection,
  Mode.CaptureFlag,
  Mode.Hunt,
];
