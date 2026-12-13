/*
 * ATTENTION: The "eval" devtool has been used (maybe by default in mode: "development").
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/dom.js"
/*!********************!*\
  !*** ./src/dom.js ***!
  \********************/
(__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) {

eval("{__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   createDomRenderer: () => (/* binding */ createDomRenderer)\n/* harmony export */ });\nconst BOARD_SIZE = 10;\n\nfunction createDomRenderer({\n  playerBoardEl,\n  enemyBoardEl,\n  statusEl,\n  randomizeBtn,\n  startBtn,\n  onEnemyCellClick,\n  onRandomizeClick,\n  onStartBattleClick,\n}) {\n  if (randomizeBtn && onRandomizeClick) {\n    randomizeBtn.addEventListener('click', onRandomizeClick);\n  }\n  if (startBtn && onStartBattleClick) {\n    startBtn.addEventListener('click', onStartBattleClick);\n  }\n\n  function renderBoard(container, gameboard, { showShips, interactive }) {\n    container.innerHTML = '';\n    const missedSet = new Set(\n      gameboard.missedAttacks.map((c) => `${c.row},${c.col}`)\n    );\n    const hitSet = new Set(\n      (gameboard.hits || []).map((c) => `${c.row},${c.col}`)\n    );\n\n    for (let row = 0; row < BOARD_SIZE; row += 1) {\n      for (let col = 0; col < BOARD_SIZE; col += 1) {\n        const cell = document.createElement('button');\n        cell.type = 'button';\n        cell.className = 'cell';\n        cell.dataset.row = String(row);\n        cell.dataset.col = String(col);\n\n        const key = `${row},${col}`;\n        const ship = gameboard.getShipAt({ row, col });\n        const isHit = hitSet.has(key);\n        const isMissed = missedSet.has(key);\n\n        if (ship && showShips) {\n          cell.classList.add('has-ship');\n        }\n        if (isHit) {\n          cell.classList.add('hit');\n          cell.textContent = '✕';\n        } else if (isMissed) {\n          cell.classList.add('miss');\n          cell.textContent = '•';\n        }\n        if (interactive) {\n          cell.addEventListener('click', () => {\n            onEnemyCellClick({ row, col });\n          });\n        }\n\n        container.appendChild(cell);\n      }\n    }\n  }\n\n  function renderGame(game) {\n    const isPlacement = game.phase === 'placement';\n    statusEl.textContent = game.statusMessage;\n\n    if (randomizeBtn) {\n      randomizeBtn.disabled = !isPlacement;\n    }\n    if (startBtn) {\n      startBtn.disabled = !isPlacement;\n    }\n\n    renderBoard(playerBoardEl, game.human.gameboard, {\n      showShips: true,\n      interactive: false,\n    });\n    renderBoard(enemyBoardEl, game.computer.gameboard, {\n      showShips: false,\n      interactive: game.phase === 'battle' && game.currentTurn === 'human',\n    });\n  }\n\n  return { renderGame };\n}\n\n//# sourceURL=webpack://battleship/./src/dom.js?\n}");

/***/ },

/***/ "./src/game.controller.js"
/*!********************************!*\
  !*** ./src/game.controller.js ***!
  \********************************/
(__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) {

eval("{__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   createGameController: () => (/* binding */ createGameController)\n/* harmony export */ });\n/* harmony import */ var _player_js__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./player.js */ \"./src/player.js\");\n\n\nconst BOARD_SIZE = 10;\nconst FLEET_LENGTHS = [5, 4, 3, 3, 2];\nconst DEFAULT_HUMAN_FLEET = [\n  { length: 5, start: { row: 0, col: 0 }, orientation: 'horizontal' },\n  { length: 4, start: { row: 2, col: 1 }, orientation: 'horizontal' },\n  { length: 3, start: { row: 4, col: 3 }, orientation: 'vertical' },\n  { length: 3, start: { row: 6, col: 6 }, orientation: 'horizontal' },\n  { length: 2, start: { row: 8, col: 0 }, orientation: 'horizontal' },\n];\n\nfunction generateRandomFleet(lengths = FLEET_LENGTHS) {\n  const tempBoard = (0,_player_js__WEBPACK_IMPORTED_MODULE_0__.createPlayer)('human').gameboard;\n  const placed = [];\n\n  for (const length of lengths) {\n    let placedShip = null;\n    for (let attempt = 0; attempt < 200; attempt += 1) {\n      const orientation = Math.random() < 0.5 ? 'horizontal' : 'vertical';\n      const maxRow = orientation === 'vertical' ? BOARD_SIZE - length : BOARD_SIZE - 1;\n      const maxCol = orientation === 'horizontal' ? BOARD_SIZE - length : BOARD_SIZE - 1;\n      const start = {\n        row: Math.floor(Math.random() * (maxRow + 1)),\n        col: Math.floor(Math.random() * (maxCol + 1)),\n      };\n\n      try {\n        tempBoard.placeShip(length, start, orientation);\n        placedShip = { length, start, orientation };\n        break;\n      } catch {\n        // Retry on overlap\n      }\n    }\n\n    if (!placedShip) {\n      return generateRandomFleet(lengths);\n    }\n    placed.push(placedShip);\n  }\n\n  return placed;\n}\n\nfunction createGameController(lengths = FLEET_LENGTHS) {\n  const human = (0,_player_js__WEBPACK_IMPORTED_MODULE_0__.createPlayer)('human');\n  const computer = (0,_player_js__WEBPACK_IMPORTED_MODULE_0__.createPlayer)('computer');\n\n  function applyFleet(player, fleetSpecs) {\n    for (const spec of fleetSpecs) {\n      player.gameboard.placeShip(spec.length, spec.start, spec.orientation);\n    }\n  }\n\n  applyFleet(human, DEFAULT_HUMAN_FLEET);\n  applyFleet(computer, generateRandomFleet(lengths));\n\n  let phase = 'placement'; // 'placement' | 'battle' | 'gameover'\n  let currentTurn = 'human';\n  let winner = null;\n  let statusMessage =\n    'Place or randomize your fleet, then click Start Battle.';\n\n  function randomizeHumanFleet() {\n    if (phase !== 'placement') {\n      return false;\n    }\n    const freshHuman = (0,_player_js__WEBPACK_IMPORTED_MODULE_0__.createPlayer)('human');\n    applyFleet(freshHuman, generateRandomFleet(lengths));\n    human.gameboard = freshHuman.gameboard;\n    statusMessage = 'Randomized your fleet. Click Start Battle when ready.';\n    return true;\n  }\n\n  function startBattle() {\n    if (phase !== 'placement') {\n      return false;\n    }\n    phase = 'battle';\n    currentTurn = 'human';\n    statusMessage = 'Battle started — your turn! Click an enemy coordinate.';\n    return true;\n  }\n\n  function checkGameOver() {\n    if (computer.gameboard.allShipsSunk()) {\n      phase = 'gameover';\n      winner = 'human';\n      currentTurn = null;\n      statusMessage = 'Victory! All enemy ships have been sunk.';\n      return true;\n    }\n\n    if (human.gameboard.allShipsSunk()) {\n      phase = 'gameover';\n      winner = 'computer';\n      currentTurn = null;\n      statusMessage = 'Defeat! All your ships have been sunk.';\n      return true;\n    }\n\n    return false;\n  }\n\n  function playTurn(coord) {\n    if (phase !== 'battle' || winner || currentTurn !== 'human') {\n      return { ok: false, reason: 'not-battle-human-turn' };\n    }\n\n    let humanResult;\n    try {\n      humanResult = human.attack(computer.gameboard, coord);\n    } catch {\n      return { ok: false, reason: 'invalid-move' };\n    }\n\n    if (checkGameOver()) {\n      return { ok: true, humanResult, computerResult: null, winner };\n    }\n\n    currentTurn = 'computer';\n    const computerResult = computer.randomAttack(human.gameboard);\n\n    if (checkGameOver()) {\n      return { ok: true, humanResult, computerResult, winner };\n    }\n\n    currentTurn = 'human';\n    statusMessage = `You scored a ${humanResult}; computer scored a ${computerResult}. Your turn.`;\n\n    return { ok: true, humanResult, computerResult, winner: null };\n  }\n\n  return {\n    get human() {\n      return human;\n    },\n    get computer() {\n      return computer;\n    },\n    get phase() {\n      return phase;\n    },\n    get currentTurn() {\n      return currentTurn;\n    },\n    get winner() {\n      return winner;\n    },\n    get statusMessage() {\n      return statusMessage;\n    },\n    randomizeHumanFleet,\n    startBattle,\n    playTurn,\n  };\n}\n\n//# sourceURL=webpack://battleship/./src/game.controller.js?\n}");

/***/ },

/***/ "./src/gameboard.js"
/*!**************************!*\
  !*** ./src/gameboard.js ***!
  \**************************/
(__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) {

eval("{__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   createGameboard: () => (/* binding */ createGameboard)\n/* harmony export */ });\n/* harmony import */ var _ship_js__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./ship.js */ \"./src/ship.js\");\n\n\nconst BOARD_SIZE = 10;\n\nfunction isInsideBoard({ row, col }) {\n  return (\n    Number.isInteger(row) &&\n    Number.isInteger(col) &&\n    row >= 0 &&\n    row < BOARD_SIZE &&\n    col >= 0 &&\n    col < BOARD_SIZE\n  );\n}\n\nfunction getCoordinates(length, start, orientation) {\n  if (orientation !== 'horizontal' && orientation !== 'vertical') {\n    throw new Error('Orientation must be \"horizontal\" or \"vertical\"');\n  }\n\n  const coords = [];\n  for (let i = 0; i < length; i += 1) {\n    const next =\n      orientation === 'horizontal'\n        ? { row: start.row, col: start.col + i }\n        : { row: start.row + i, col: start.col };\n\n    if (!isInsideBoard(next)) {\n      throw new Error('Ship placement is out of bounds');\n    }\n    coords.push(next);\n  }\n  return coords;\n}\n\nfunction createGameboard() {\n  const placements = [];\n  const missedAttacks = [];\n  const attackedKeys = new Set();\n\n  const keyOf = ({ row, col }) => `${row},${col}`;\n\n  function getShipAt(coord) {\n    const match = placements.find((entry) =>\n      entry.coords.some((c) => c.row === coord.row && c.col === coord.col)\n    );\n    return match ? match.ship : null;\n  }\n\n  return {\n    placeShip(length, start, orientation = 'horizontal') {\n      const coords = getCoordinates(length, start, orientation);\n      const overlaps = coords.some((c) => getShipAt(c) !== null);\n      if (overlaps) {\n        throw new Error('Ship placement overlaps an existing ship');\n      }\n\n      const ship = (0,_ship_js__WEBPACK_IMPORTED_MODULE_0__.createShip)(length);\n      placements.push({ ship, coords });\n      return ship;\n    },\n\n    receiveAttack(coord) {\n      if (!isInsideBoard(coord)) {\n        throw new Error('Attack coordinate is out of bounds');\n      }\n\n      const key = keyOf(coord);\n      if (attackedKeys.has(key)) {\n        throw new Error('Coordinate has already been attacked');\n      }\n      attackedKeys.add(key);\n\n      const ship = getShipAt(coord);\n      if (ship) {\n        ship.hit();\n        return 'hit';\n      }\n\n      missedAttacks.push({ row: coord.row, col: coord.col });\n      return 'miss';\n    },\n\n    get missedAttacks() {\n      return missedAttacks.map((c) => ({ ...c }));\n    },\n\n    getShipAt,\n\n    allShipsSunk() {\n      return placements.length > 0 && placements.every(({ ship }) => ship.isSunk());\n    },\n  };\n}\n\n//# sourceURL=webpack://battleship/./src/gameboard.js?\n}");

/***/ },

/***/ "./src/index.js"
/*!**********************!*\
  !*** ./src/index.js ***!
  \**********************/
(__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) {

eval("{__webpack_require__.r(__webpack_exports__);\n/* harmony import */ var _game_controller_js__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./game.controller.js */ \"./src/game.controller.js\");\n/* harmony import */ var _dom_js__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! ./dom.js */ \"./src/dom.js\");\n\n\n\n\n\nconst game = (0,_game_controller_js__WEBPACK_IMPORTED_MODULE_0__.createGameController)();\n\nconst renderer = (0,_dom_js__WEBPACK_IMPORTED_MODULE_1__.createDomRenderer)({\n  playerBoardEl: document.querySelector('#player-board'),\n  enemyBoardEl: document.querySelector('#enemy-board'),\n  statusEl: document.querySelector('#status'),\n  onEnemyCellClick(coord) {\n    const outcome = game.playTurn(coord);\n    if (outcome.ok) {\n      renderer.renderGame(game);\n    }\n  },\n});\n\nrenderer.renderGame(game);\n\n//# sourceURL=webpack://battleship/./src/index.js?\n}");

/***/ },

/***/ "./src/player.js"
/*!***********************!*\
  !*** ./src/player.js ***!
  \***********************/
(__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) {

eval("{__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   createPlayer: () => (/* binding */ createPlayer)\n/* harmony export */ });\n/* harmony import */ var _gameboard_js__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./gameboard.js */ \"./src/gameboard.js\");\n\n\nconst BOARD_SIZE = 10;\n\nfunction createPlayer(type = 'human') {\n  if (type !== 'human' && type !== 'computer') {\n    throw new Error('Player type must be \"human\" or \"computer\"');\n  }\n\n  const gameboard = (0,_gameboard_js__WEBPACK_IMPORTED_MODULE_0__.createGameboard)();\n  const attackedTargets = new Set();\n\n  function trackAndAttack(enemyBoard, coord) {\n    const key = `${coord.row},${coord.col}`;\n    if (attackedTargets.has(key)) {\n      throw new Error('Coordinate already targeted by this player');\n    }\n\n    const result = enemyBoard.receiveAttack(coord);\n    attackedTargets.add(key);\n    return result;\n  }\n\n  return {\n    get type() {\n      return type;\n    },\n    gameboard,\n    attack(enemyBoard, coord) {\n      return trackAndAttack(enemyBoard, coord);\n    },\n    randomAttack(enemyBoard) {\n      const available = [];\n      for (let row = 0; row < BOARD_SIZE; row += 1) {\n        for (let col = 0; col < BOARD_SIZE; col += 1) {\n          const key = `${row},${col}`;\n          if (!attackedTargets.has(key)) {\n            available.push({ row, col });\n          }\n        }\n      }\n\n      if (available.length === 0) {\n        throw new Error('No remaining coordinates available to attack');\n      }\n\n      const pick = available[Math.floor(Math.random() * available.length)];\n      return trackAndAttack(enemyBoard, pick);\n    },\n  };\n}\n\n//# sourceURL=webpack://battleship/./src/player.js?\n}");

/***/ },

/***/ "./src/ship.js"
/*!*********************!*\
  !*** ./src/ship.js ***!
  \*********************/
(__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) {

eval("{__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   createShip: () => (/* binding */ createShip)\n/* harmony export */ });\nfunction createShip(length) {\n  if (!Number.isInteger(length) || length < 1) {\n    throw new Error('Ship length must be a positive integer');\n  }\n\n  let hits = 0;\n\n  return {\n    get length() {\n      return length;\n    },\n    get hits() {\n      return hits;\n    },\n    hit() {\n      if (!this.isSunk()) {\n        hits += 1;\n      }\n      return hits;\n    },\n    isSunk() {\n      return hits >= length;\n    },\n  };\n}\n\n//# sourceURL=webpack://battleship/./src/ship.js?\n}");

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	const __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		const cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		const module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		if (!(moduleId in __webpack_modules__)) {
/******/ 			delete __webpack_module_cache__[moduleId];
/******/ 			const e = new Error("Cannot find module '" + moduleId + "'");
/******/ 			e.code = 'MODULE_NOT_FOUND';
/******/ 			throw e;
/******/ 		}
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/define property getters */
/******/ 	// define getter/value functions for harmony exports
/******/ 	__webpack_require__.d = (exports, definition) => {
/******/ 		for(var key in definition) {
/******/ 			if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 				Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 			}
/******/ 		}
/******/ 	};
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop));
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	// define __esModule on exports
/******/ 	__webpack_require__.r = (exports) => {
/******/ 		Object.defineProperties(exports, { [Symbol.toStringTag]: { value: 'Module' }, __esModule: { value: true } });
/******/ 	};
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module can't be inlined because the eval devtool is used.
/******/ 	let __webpack_exports__ = __webpack_require__("./src/index.js");
/******/ 	
/******/ })()
;