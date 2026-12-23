/**
 * In-memory real-time multiplayer game rooms scoped per restaurant (cafe).
 * Supports two scopes:
 *  - 'table': only guests at the same tableNumber can see & join
 *  - 'cafe':  anyone inside the same cafe who scanned the QR can see & join
 *
 * Supported games:
 *  - 'tictactoe': Turn-based 3x3 X vs O
 *  - 'rps':       Simultaneous Rock / Paper / Scissors
 */

const roomsByRestaurant = new Map() // Map<restaurantId, Map<roomId, Room>>

const TTT_WINS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function getRestaurantRooms(restaurantId) {
  const key = String(restaurantId)
  if (!roomsByRestaurant.has(key)) {
    roomsByRestaurant.set(key, new Map())
  }
  return roomsByRestaurant.get(key)
}

function generateRoomCode() {
  return Math.random().toString(36).slice(2, 7).toUpperCase()
}

function checkTttWinner(board) {
  for (const [a, b, c] of TTT_WINS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] }
    }
  }
  if (board.every(Boolean)) {
    return { winner: 'draw', line: null }
  }
  return { winner: null, line: null }
}

function resolveRps(c0, c1) {
  if (c0 === c1) return 'draw'
  if (
    (c0 === 'rock' && c1 === 'scissors') ||
    (c0 === 'paper' && c1 === 'rock') ||
    (c0 === 'scissors' && c1 === 'paper')
  ) {
    return 0
  }
  return 1
}

function serializeRoom(room, includeSecrets = false) {
  const base = {
    id: room.id,
    gameType: room.gameType,
    scope: room.scope,
    hostTable: room.hostTable,
    status: room.status,
    players: room.players.map((p, idx) => ({
      socketId: p.socketId,
      name: p.name,
      tableNumber: p.tableNumber,
      score: p.score,
      symbol: idx === 0 ? 'X' : 'O',
    })),
    createdAt: room.createdAt,
  }

  if (room.gameType === 'tictactoe') {
    base.board = room.state.board
    base.turnIndex = room.state.turnIndex
    base.winner = room.state.winner
    base.winLine = room.state.winLine
  } else if (room.gameType === 'rps') {
    base.round = room.state.round
    base.winnerIndex = room.state.winnerIndex
    base.lastChoices = room.state.revealed ? room.state.choices : [null, null]
    base.hasPicked = [Boolean(room.state.choices[0]), Boolean(room.state.choices[1])]
    base.revealed = room.state.revealed
    if (includeSecrets) {
      base.choices = room.state.choices
    }
  }

  return base
}

function emitLobby(io, restaurantId) {
  const restKey = String(restaurantId)
  const rooms = getRestaurantRooms(restKey)
  const list = Array.from(rooms.values())
    .filter((r) => r.players.length > 0)
    .map((r) => serializeRoom(r))
    .sort((a, b) => b.createdAt - a.createdAt)
  io.to(`public:${restKey}`).emit('game:lobby_update', { rooms: list })
}

function emitRoom(io, restaurantId, room) {
  io.to(`game:${restaurantId}:${room.id}`).emit('game:state', {
    room: serializeRoom(room),
  })
}

function createInitialState(gameType) {
  if (gameType === 'rps') {
    return {
      round: 1,
      choices: [null, null],
      revealed: false,
      winnerIndex: null, // 0, 1, or 'draw'
    }
  }
  return {
    board: Array(9).fill(null),
    turnIndex: 0,
    winner: null, // 'X', 'O', 'draw'
    winLine: null,
  }
}

export function registerGameHandlers(io, socket) {
  const getCtx = () => ({
    restaurantId: socket.customerRestaurantId,
    tableNumber: String(socket.customerTableNumber || '').trim() || '1',
  })

  const cleanupPlayerFromRooms = () => {
    const { restaurantId } = getCtx()
    if (!restaurantId) return
    const rooms = getRestaurantRooms(restaurantId)
    let changed = false
    for (const [id, room] of rooms.entries()) {
      const idx = room.players.findIndex((p) => p.socketId === socket.id)
      if (idx !== -1) {
        room.players.splice(idx, 1)
        socket.leave(`game:${restaurantId}:${id}`)
        changed = true
        if (room.players.length === 0) {
          rooms.delete(id)
        } else {
          room.status = 'waiting'
          room.state = createInitialState(room.gameType)
          emitRoom(io, restaurantId, room)
        }
      }
    }
    if (changed) emitLobby(io, restaurantId)
  }

  socket.on('game:list', () => {
    const { restaurantId } = getCtx()
    if (!restaurantId) return
    const rooms = getRestaurantRooms(restaurantId)
    const list = Array.from(rooms.values())
      .filter((r) => r.players.length > 0)
      .map((r) => serializeRoom(r))
      .sort((a, b) => b.createdAt - a.createdAt)
    socket.emit('game:lobby_update', { rooms: list })
  })

  socket.on('game:create', (payload = {}, ack) => {
    const { restaurantId, tableNumber } = getCtx()
    if (!restaurantId) return ack?.({ ok: false, message: 'Join cafe first' })

    const gameType = payload.gameType === 'rps' ? 'rps' : 'tictactoe'
    const scope = payload.scope === 'table' ? 'table' : 'cafe'
    const name = String(payload.name || '').trim().slice(0, 20) || `Table ${tableNumber}`

    cleanupPlayerFromRooms()

    const rooms = getRestaurantRooms(restaurantId)
    let roomId = generateRoomCode()
    while (rooms.has(roomId)) roomId = generateRoomCode()

    const room = {
      id: roomId,
      gameType,
      scope,
      hostTable: tableNumber,
      status: 'waiting',
      players: [{ socketId: socket.id, name, tableNumber, score: 0 }],
      state: createInitialState(gameType),
      createdAt: Date.now(),
    }

    rooms.set(roomId, room)
    socket.join(`game:${restaurantId}:${roomId}`)
    emitLobby(io, restaurantId)
    emitRoom(io, restaurantId, room)
    ack?.({ ok: true, room: serializeRoom(room) })
  })

  socket.on('game:join', (payload = {}, ack) => {
    const { restaurantId, tableNumber } = getCtx()
    if (!restaurantId) return ack?.({ ok: false, message: 'Join cafe first' })

    const roomId = String(payload.roomId || '').trim().toUpperCase()
    const name = String(payload.name || '').trim().slice(0, 20) || `Table ${tableNumber}`
    const rooms = getRestaurantRooms(restaurantId)
    const room = rooms.get(roomId)

    if (!room) return ack?.({ ok: false, message: 'Room not found' })
    if (room.scope === 'table' && room.hostTable !== tableNumber) {
      return ack?.({ ok: false, message: `This game is only for Table ${room.hostTable}` })
    }
    if (room.players.some((p) => p.socketId === socket.id)) {
      return ack?.({ ok: true, room: serializeRoom(room) })
    }
    if (room.players.length >= 2) {
      return ack?.({ ok: false, message: 'Room is already full' })
    }

    cleanupPlayerFromRooms()

    room.players.push({ socketId: socket.id, name, tableNumber, score: 0 })
    room.status = 'playing'
    room.state = createInitialState(room.gameType)
    socket.join(`game:${restaurantId}:${roomId}`)
    emitLobby(io, restaurantId)
    emitRoom(io, restaurantId, room)
    ack?.({ ok: true, room: serializeRoom(room) })
  })

  socket.on('game:move', (payload = {}) => {
    const { restaurantId } = getCtx()
    if (!restaurantId) return
    const roomId = String(payload.roomId || '').trim().toUpperCase()
    const room = getRestaurantRooms(restaurantId).get(roomId)
    if (!room || room.status !== 'playing') return

    const playerIdx = room.players.findIndex((p) => p.socketId === socket.id)
    if (playerIdx === -1) return

    if (room.gameType === 'tictactoe') {
      const cell = Number(payload.cell)
      if (room.state.winner) return
      if (room.state.turnIndex !== playerIdx) return
      if (!Number.isInteger(cell) || cell < 0 || cell > 8) return
      if (room.state.board[cell]) return

      room.state.board[cell] = playerIdx === 0 ? 'X' : 'O'
      const result = checkTttWinner(room.state.board)
      if (result.winner) {
        room.state.winner = result.winner
        room.state.winLine = result.line
        room.status = 'finished'
        if (result.winner === 'X') room.players[0].score += 1
        if (result.winner === 'O') room.players[1].score += 1
      } else {
        room.state.turnIndex = playerIdx === 0 ? 1 : 0
      }
      emitRoom(io, restaurantId, room)
    } else if (room.gameType === 'rps') {
      const choice = String(payload.choice || '').toLowerCase()
      if (!['rock', 'paper', 'scissors'].includes(choice)) return
      if (room.state.revealed) return
      if (room.state.choices[playerIdx]) return

      room.state.choices[playerIdx] = choice
      if (room.state.choices[0] && room.state.choices[1]) {
        room.state.revealed = true
        const outcome = resolveRps(room.state.choices[0], room.state.choices[1])
        room.state.winnerIndex = outcome
        room.status = 'finished'
        if (outcome === 0) room.players[0].score += 1
        if (outcome === 1) room.players[1].score += 1
      }
      emitRoom(io, restaurantId, room)
    }
  })

  socket.on('game:rematch', (payload = {}) => {
    const { restaurantId } = getCtx()
    if (!restaurantId) return
    const roomId = String(payload.roomId || '').trim().toUpperCase()
    const room = getRestaurantRooms(restaurantId).get(roomId)
    if (!room || room.players.length < 2) return
    if (!room.players.some((p) => p.socketId === socket.id)) return

    const prevRound = room.gameType === 'rps' ? room.state.round : 0
    room.state = createInitialState(room.gameType)
    if (room.gameType === 'rps') room.state.round = prevRound + 1
    room.status = 'playing'
    emitRoom(io, restaurantId, room)
  })

  socket.on('game:leave', () => {
    cleanupPlayerFromRooms()
  })

  socket.on('disconnect', () => {
    cleanupPlayerFromRooms()
  })
}
