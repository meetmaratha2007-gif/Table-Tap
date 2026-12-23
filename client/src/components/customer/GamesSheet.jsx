import React, { useState, useEffect, useMemo } from 'react'
import {
  Gamepad2,
  Users,
  Store,
  RotateCcw,
  LogOut,
  Plus,
  Bot,
  Trophy,
  Sparkles,
} from 'lucide-react'
import BottomSheet from '../ui/BottomSheet'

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

const RPS_CHOICES = [
  { id: 'rock', label: 'Rock', hi: 'पत्थर', short: 'R' },
  { id: 'paper', label: 'Paper', hi: 'कागज़', short: 'P' },
  { id: 'scissors', label: 'Scissors', hi: 'कैंची', short: 'S' },
]

function checkBotTttWinner(board) {
  for (const [a, b, c] of TTT_WINS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] }
    }
  }
  if (board.every(Boolean)) return { winner: 'draw', line: null }
  return { winner: null, line: null }
}

function getBotMove(board) {
  const empty = board.map((v, i) => (v ? null : i)).filter((v) => v !== null)
  if (!empty.length) return -1
  // Try win
  for (const i of empty) {
    const copy = [...board]
    copy[i] = 'O'
    if (checkBotTttWinner(copy).winner === 'O') return i
  }
  // Block player
  for (const i of empty) {
    const copy = [...board]
    copy[i] = 'X'
    if (checkBotTttWinner(copy).winner === 'X') return i
  }
  if (empty.includes(4)) return 4
  return empty[Math.floor(Math.random() * empty.length)]
}

function resolveRps(c0, c1) {
  if (c0 === c1) return 'draw'
  if (
    (c0 === 'rock' && c1 === 'scissors') ||
    (c0 === 'paper' && c1 === 'rock') ||
    (c0 === 'scissors' && c1 === 'paper')
  ) {
    return 'win'
  }
  return 'lose'
}

export default function GamesSheet({
  isOpen = false,
  onClose,
  socket = null,
  tableNumber = '1',
  customerName = '',
  lang = 'en',
}) {
  const [mode, setMode] = useState('lobby') // 'lobby' | 'online' | 'bot_ttt' | 'bot_rps'
  const [gameType, setGameType] = useState('tictactoe') // 'tictactoe' | 'rps'
  const [scope, setScope] = useState('cafe') // 'table' | 'cafe'
  const [playerName, setPlayerName] = useState(customerName || '')
  const [rooms, setRooms] = useState([])
  const [activeRoom, setActiveRoom] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  // Bot Tic-Tac-Toe state
  const [botBoard, setBotBoard] = useState(Array(9).fill(null))
  const [botResult, setBotResult] = useState({ winner: null, line: null })
  const [botScore, setBotScore] = useState({ you: 0, bot: 0 })

  // Bot RPS state
  const [botRps, setBotRps] = useState({ you: null, bot: null, outcome: null })
  const [botRpsScore, setBotRpsScore] = useState({ you: 0, bot: 0 })

  useEffect(() => {
    if (customerName?.trim() && !playerName) {
      setPlayerName(customerName.trim())
    }
  }, [customerName, playerName])

  useEffect(() => {
    if (!socket || !isOpen) return

    const onLobby = (data) => {
      setRooms(Array.isArray(data?.rooms) ? data.rooms : [])
    }
    const onState = (data) => {
      if (data?.room) {
        setActiveRoom(data.room)
        setMode('online')
      }
    }

    socket.on('game:lobby_update', onLobby)
    socket.on('game:state', onState)
    socket.emit('game:list')

    return () => {
      socket.off('game:lobby_update', onLobby)
      socket.off('game:state', onState)
    }
  }, [socket, isOpen])

  const myName = playerName.trim() || `Table ${tableNumber}`

  const visibleRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (r.status === 'playing' && r.players.length >= 2) return false
      if (r.scope === 'table' && String(r.hostTable) !== String(tableNumber)) return false
      return true
    })
  }, [rooms, tableNumber])

  const handleCreateRoom = () => {
    if (!socket) {
      setErrorMsg(lang === 'hi' ? 'कनेक्शन उपलब्ध नहीं है — Bot के साथ खेलें।' : 'Live connection unavailable — try Bot mode.')
      return
    }
    setErrorMsg('')
    socket.emit('game:create', { gameType, scope, name: myName }, (res) => {
      if (!res?.ok) {
        setErrorMsg(res?.message || 'Could not create game')
      } else if (res.room) {
        setActiveRoom(res.room)
        setMode('online')
      }
    })
  }

  const handleJoinRoom = (roomId) => {
    if (!socket) return
    setErrorMsg('')
    socket.emit('game:join', { roomId, name: myName }, (res) => {
      if (!res?.ok) {
        setErrorMsg(res?.message || 'Could not join game')
      } else if (res.room) {
        setActiveRoom(res.room)
        setMode('online')
      }
    })
  }

  const handleLeaveRoom = () => {
    if (socket && activeRoom) {
      socket.emit('game:leave')
    }
    setActiveRoom(null)
    setMode('lobby')
  }

  const myPlayerIndex = useMemo(() => {
    if (!activeRoom || !socket) return -1
    return activeRoom.players.findIndex((p) => p.socketId === socket.id)
  }, [activeRoom, socket])

  // Bot Tic-Tac-Toe click
  const handleBotTttClick = (idx) => {
    if (botBoard[idx] || botResult.winner) return
    const next = [...botBoard]
    next[idx] = 'X'
    const res1 = checkBotTttWinner(next)
    if (res1.winner) {
      setBotBoard(next)
      setBotResult(res1)
      if (res1.winner === 'X') setBotScore((s) => ({ ...s, you: s.you + 1 }))
      return
    }
    const move = getBotMove(next)
    if (move >= 0) next[move] = 'O'
    const res2 = checkBotTttWinner(next)
    setBotBoard(next)
    setBotResult(res2)
    if (res2.winner === 'O') setBotScore((s) => ({ ...s, bot: s.bot + 1 }))
  }

  // Bot RPS click
  const handleBotRpsClick = (choice) => {
    const botChoice = RPS_CHOICES[Math.floor(Math.random() * 3)].id
    const outcome = resolveRps(choice, botChoice)
    setBotRps({ you: choice, bot: botChoice, outcome })
    if (outcome === 'win') setBotRpsScore((s) => ({ ...s, you: s.you + 1 }))
    if (outcome === 'lose') setBotRpsScore((s) => ({ ...s, bot: s.bot + 1 }))
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={() => {
        if (activeRoom) handleLeaveRoom()
        onClose?.()
      }}
      title={lang === 'hi' ? 'वेट-टाइम गेम्स' : 'Wait-Time Games'}
      subtitle={
        lang === 'hi'
          ? `टेबल ${tableNumber} या पूरे कैफे के साथ लाइव खेलें`
          : `Play live with Table ${tableNumber} or the whole cafe`
      }
      maxHeight="max-h-[90vh]"
    >
      <div className="space-y-4 pb-5">
        {mode === 'lobby' && (
          <>
            {/* Player Name */}
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <label className="text-[11px] font-bold uppercase tracking-wide text-slate-500 block mb-1.5">
                {lang === 'hi' ? 'आपका नाम (गेम के लिए)' : 'Your display name'}
              </label>
              <input
                type="text"
                value={playerName}
                maxLength={20}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={`Table ${tableNumber}`}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            {/* Create Multiplayer Game */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-orange-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  {lang === 'hi' ? 'नया लाइव गेम शुरू करें' : 'Start a Live Game'}
                </h4>
              </div>

              {/* Game Type */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'tictactoe', label: 'Tic-Tac-Toe' },
                  { id: 'rps', label: 'Rock Paper Scissors' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGameType(g.id)}
                    className={`h-10 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      gameType === g.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-stone-50 text-slate-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {/* Scope: Same Table vs Whole Cafe */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('table')}
                  className={`h-10 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    scope === 'table'
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'bg-stone-50 text-slate-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? `सिर्फ टेबल ${tableNumber}` : `Table ${tableNumber} Only`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScope('cafe')}
                  className={`h-10 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    scope === 'cafe'
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'bg-stone-50 text-slate-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'पूरा कैफे' : 'Whole Cafe'}</span>
                </button>
              </div>

              {errorMsg && <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>}

              <button
                type="button"
                onClick={handleCreateRoom}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'hi' ? 'रूम बनाएं और इंतज़ार करें' : 'Create Live Room'}</span>
              </button>
            </div>

            {/* Live Lobby Rooms */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {lang === 'hi' ? 'कैफे में चल रहे गेम्स' : 'Open Games in Cafe'}
                </h4>
                <span className="text-[11px] font-bold text-emerald-600">
                  {visibleRooms.length} live
                </span>
              </div>

              {visibleRooms.length === 0 ? (
                <p className="text-xs text-slate-500 py-2 text-center">
                  {lang === 'hi'
                    ? 'अभी कोई ओपन रूम नहीं है। ऊपर से नया गेम शुरू करें!'
                    : 'No waiting rooms right now. Create one above or play vs Bot!'}
                </p>
              ) : (
                <div className="space-y-2">
                  {visibleRooms.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {r.players[0]?.name || 'Guest'} •{' '}
                          {r.gameType === 'rps' ? 'RPS' : 'Tic-Tac-Toe'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.scope === 'table'
                            ? `Table ${r.hostTable} only`
                            : `Table ${r.hostTable} • Open to cafe`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJoinRoom(r.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Solo vs Bot Quick Play */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-slate-700" />
                <h4 className="text-xs font-bold text-slate-800">
                  {lang === 'hi' ? 'अकेले खेलें (vs Bot)' : 'Quick Play vs Bot'}
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBotBoard(Array(9).fill(null))
                    setBotResult({ winner: null, line: null })
                    setMode('bot_ttt')
                  }}
                  className="h-10 rounded-xl bg-white border border-stone-200 hover:border-orange-400 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  Tic-Tac-Toe
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBotRps({ you: null, bot: null, outcome: null })
                    setMode('bot_rps')
                  }}
                  className="h-10 rounded-xl bg-white border border-stone-200 hover:border-orange-400 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  Rock Paper Scissors
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── ONLINE MULTIPLAYER ROOM ── */}
        {mode === 'online' && activeRoom && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Room #{activeRoom.id} •{' '}
                  {activeRoom.gameType === 'rps' ? 'RPS' : 'Tic-Tac-Toe'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {activeRoom.scope === 'table'
                    ? `Table ${activeRoom.hostTable} only`
                    : 'Whole Cafe Open'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-rose-600 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>Leave</span>
              </button>
            </div>

            {/* Scoreboard */}
            <div className="grid grid-cols-2 gap-2">
              {[0, 1].map((idx) => {
                const p = activeRoom.players[idx]
                const isMe = idx === myPlayerIndex
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-2.5 text-center ${
                      isMe ? 'border-orange-400 bg-orange-50' : 'border-stone-200 bg-white'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-slate-700 truncate">
                      {p ? `${p.name} (T${p.tableNumber})` : 'Waiting...'}
                    </p>
                    <p className="text-lg font-black text-slate-900 tabular-nums">
                      {p ? p.score : '—'}
                    </p>
                  </div>
                )
              })}
            </div>

            {activeRoom.status === 'waiting' && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center space-y-1.5">
                <Sparkles className="w-6 h-6 text-amber-500 mx-auto" />
                <p className="text-sm font-bold text-amber-900">
                  {lang === 'hi' ? 'दूसरे खिलाड़ी का इंतज़ार...' : 'Waiting for an opponent...'}
                </p>
                <p className="text-xs text-amber-800/80">
                  {activeRoom.scope === 'table'
                    ? `Ask someone at Table ${activeRoom.hostTable} to open Games & tap Join.`
                    : 'Anyone inside the cafe can open Games & tap Join.'}
                </p>
              </div>
            )}

            {/* Online Tic-Tac-Toe Board */}
            {activeRoom.gameType === 'tictactoe' && activeRoom.status !== 'waiting' && (
              <div className="space-y-3">
                <p className="text-center text-xs font-bold text-slate-700">
                  {activeRoom.winner === 'draw'
                    ? "It's a draw!"
                    : activeRoom.winner
                    ? `${activeRoom.winner === (myPlayerIndex === 0 ? 'X' : 'O') ? 'You win!' : 'Opponent wins!'}`
                    : activeRoom.turnIndex === myPlayerIndex
                    ? 'Your turn!'
                    : "Opponent's turn..."}
                </p>
                <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">
                  {activeRoom.board.map((val, idx) => {
                    const isWinCell = activeRoom.winLine?.includes(idx)
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          socket?.emit('game:move', { roomId: activeRoom.id, cell: idx })
                        }
                        className={`aspect-square rounded-2xl border text-3xl font-black flex items-center justify-center transition cursor-pointer ${
                          isWinCell
                            ? 'bg-emerald-500 text-white border-emerald-500'
                            : 'bg-stone-50 hover:bg-stone-100 border-stone-200'
                        } ${val === 'X' ? 'text-orange-600' : 'text-slate-800'}`}
                      >
                        {val || ''}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Online RPS */}
            {activeRoom.gameType === 'rps' && activeRoom.status !== 'waiting' && (
              <div className="space-y-3 text-center">
                {activeRoom.revealed ? (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-2">
                    <Trophy className="w-6 h-6 text-amber-500 mx-auto" />
                    <p className="text-sm font-extrabold text-slate-900">
                      {activeRoom.winnerIndex === 'draw'
                        ? "It's a tie!"
                        : activeRoom.winnerIndex === myPlayerIndex
                        ? 'You win this round!'
                        : 'Opponent wins this round!'}
                    </p>
                    <p className="text-xs text-slate-600">
                      You: <strong className="uppercase">{activeRoom.lastChoices[myPlayerIndex]}</strong> ·
                      Opponent: <strong className="uppercase">{activeRoom.lastChoices[myPlayerIndex === 0 ? 1 : 0]}</strong>
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-bold text-slate-700">
                      {activeRoom.hasPicked?.[myPlayerIndex]
                        ? 'Locked! Waiting for opponent...'
                        : 'Pick your move:'}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {RPS_CHOICES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          disabled={activeRoom.hasPicked?.[myPlayerIndex]}
                          onClick={() =>
                            socket?.emit('game:move', { roomId: activeRoom.id, choice: c.id })
                          }
                          className="h-14 rounded-2xl border border-stone-200 bg-white hover:bg-orange-50 hover:border-orange-400 disabled:opacity-50 text-xs font-extrabold text-slate-900 cursor-pointer"
                        >
                          {lang === 'hi' ? c.hi : c.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeRoom.status === 'finished' && (
              <button
                type="button"
                onClick={() => socket?.emit('game:rematch', { roomId: activeRoom.id })}
                className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Rematch</span>
              </button>
            )}
          </div>
        )}

        {/* ── SOLO BOT TIC-TAC-TOE ── */}
        {mode === 'bot_ttt' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                You: {botScore.you} · Bot: {botScore.bot}
              </span>
              <button
                type="button"
                onClick={() => setMode('lobby')}
                className="text-xs font-bold text-orange-600 cursor-pointer"
              >
                ← Back to Lobby
              </button>
            </div>
            <p className="text-center text-xs font-bold text-slate-800">
              {botResult.winner === 'draw'
                ? "It's a draw!"
                : botResult.winner === 'X'
                ? 'You win!'
                : botResult.winner === 'O'
                ? 'Bot wins!'
                : 'Your turn (X)'}
            </p>
            <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">
              {botBoard.map((val, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleBotTttClick(idx)}
                  className={`aspect-square rounded-2xl border text-3xl font-black flex items-center justify-center cursor-pointer ${
                    botResult.line?.includes(idx)
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : 'bg-stone-50 hover:bg-stone-100 border-stone-200'
                  } ${val === 'X' ? 'text-orange-600' : 'text-slate-800'}`}
                >
                  {val || ''}
                </button>
              ))}
            </div>
            {botResult.winner && (
              <button
                type="button"
                onClick={() => {
                  setBotBoard(Array(9).fill(null))
                  setBotResult({ winner: null, line: null })
                }}
                className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold cursor-pointer"
              >
                Play Again
              </button>
            )}
          </div>
        )}

        {/* ── SOLO BOT RPS ── */}
        {mode === 'bot_rps' && (
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                You: {botRpsScore.you} · Bot: {botRpsScore.bot}
              </span>
              <button
                type="button"
                onClick={() => setMode('lobby')}
                className="text-xs font-bold text-orange-600 cursor-pointer"
              >
                ← Back to Lobby
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {RPS_CHOICES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleBotRpsClick(c.id)}
                  className="h-14 rounded-2xl border border-stone-200 bg-white hover:bg-orange-50 hover:border-orange-400 text-xs font-extrabold text-slate-900 cursor-pointer"
                >
                  {lang === 'hi' ? c.hi : c.label}
                </button>
              ))}
            </div>
            {botRps.outcome && (
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                <p className="text-sm font-extrabold text-slate-900">
                  {botRps.outcome === 'win'
                    ? 'You Win!'
                    : botRps.outcome === 'lose'
                    ? 'Bot Wins!'
                    : "It's a Tie!"}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  You: <strong className="uppercase">{botRps.you}</strong> · Bot:{' '}
                  <strong className="uppercase">{botRps.bot}</strong>
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  )
}
