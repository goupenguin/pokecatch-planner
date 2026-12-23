/**
 * Poke'Catch Planner v4.0.0 — Unified Optimal Solvers Barrel
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./team-legality.js'),
      require('./underground.js'),
      require('./raid-boss.js'),
      require('./pokeblock.js'),
      require('./candy-factory.js'),
      require('./battle-tower.js'),
      require('./forecast.js'),
      require('./cultivation.js'),
      require('./shiny-snipe.js'),
      require('../stats-candy.js'),
      require('../casino-slot-planner.js')
    );
  } else {
    root.PCP_SOLVERS = factory(
      root.PCP_TEAM_LEGALITY,
      root.PCP_SOLVER_UNDERGROUND,
      root.PCP_SOLVER_RAID_BOSS,
      root.PCP_SOLVER_POKEBLOCK,
      root.PCP_SOLVER_CANDY,
      root.PCP_SOLVER_TOWER,
      root.PCP_SOLVER_FORECAST,
      root.PCP_SOLVER_CULTIVATION,
      root.PCP_SOLVER_SHINY_SNIPE,
      root.PCP_STATS_CANDY,
      root.PCP_SLOT_PLANNER
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (
  teamLegality,
  underground,
  raidBoss,
  pokeblock,
  candyFactory,
  battleTower,
  forecast,
  cultivation,
  shinySnipe,
  statsCandy,
  slotPlanner
) {
  'use strict';

  return Object.freeze({
    teamLegality,
    underground,
    raidBoss,
    pokeblock,
    candyFactory,
    battleTower,
    forecast,
    cultivation,
    shinySnipe,
    statsCandy,
    slotPlanner
  });
});
