import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QUIZ_QUESTIONS,
  QuizCategory,
  QuizDifficulty,
  QuizQuestion,
} from '../data/quizEncyclopediaData';
import { CLOUD_CONFIG, isCloudConfigured } from '../config/cloudConfig';

export type ArenaMode = 'solo' | '1v1' | '2v2' | '3v3' | '5v5';
export type QuestionCountChoice = 10 | 30 | 50 | 100;

export interface ArenaPlayer {
  id: string;
  name: string;
  team: 'A' | 'B';
  score: number;
  isUser: boolean;
  isReady: boolean;
  isBot?: boolean;
  lastSeenAt?: number;
}

export interface RoomFeedMessage {
  id: string;
  sender: string;
  role: 'player' | 'spectator' | 'system';
  text: string;
}

export interface PublicRoomSummary {
  roomCode: string;
  roomName: string;
  hostName: string;
  mode: ArenaMode;
  questionCount: QuestionCountChoice;
  difficulty: 'all' | QuizDifficulty;
  category: 'الكل' | QuizCategory;
  playersCount: number;
  maxPlayers: number;
  spectatorsCount: number;
  status: 'waiting' | 'playing';
  isCloud: boolean;
}

export interface CloudRoomPlayer {
  id: string;
  name: string;
  team: 'A' | 'B';
  score: number;
  isReady: boolean;
  lastSeenAt?: number;
}

export interface CloudRoomStatePayload {
  questionIds: string[];
  currentIndex: number;
  status: 'waiting' | 'playing' | 'finished';
  hostClientId: string;
  players: CloudRoomPlayer[];
  spectatorNames: string[];
  feed: RoomFeedMessage[];
}

export interface MajlisMatchState {
  roomCode: string;
  roomName: string;
  isPublic: boolean;
  mode: ArenaMode;
  questionCountTarget: QuestionCountChoice;
  isSpectator: boolean;
  difficulty: 'all' | QuizDifficulty;
  category: 'الكل' | QuizCategory;
  questions: QuizQuestion[];
  currentIndex: number;
  players: ArenaPlayer[];
  spectatorNames: string[];
  feed: RoomFeedMessage[];
  teamAScore: number;
  teamBScore: number;
  userCorrectCount: number;
  userEarnedPoints: number;
  isFinished: boolean;
}

export const HEARTBEAT_INTERVAL_MS = 15_000;
export const STALE_PLAYER_TIMEOUT_MS = 45_000;

const ARENA_CLIENT_ID_KEY = '@nafsi/device_install_id_v1';
let cachedClientId: string | null = null;

export const ROOM_NAME_SUGGESTIONS: readonly string[] = [
  'مجلس السيرة العطرة',
  'تحدي القصص القرآنية',
  'فرسان الحضارة الإسلامية',
  'مجلس الألغاز الذكية',
  'منافسة النخبة',
];

export const CHEER_MESSAGES: readonly string[] = [
  'ما شاء الله، همة عالية',
  'بارك الله في علمكم',
  'بالتوفيق للجميع',
  'جولة موفقة بإذن الله',
];

export async function getArenaClientId(): Promise<string> {
  if (cachedClientId) {
    return cachedClientId;
  }
  try {
    const existing = await AsyncStorage.getItem(ARENA_CLIENT_ID_KEY);
    if (existing && existing.trim().length > 4) {
      cachedClientId = existing.trim();
      return cachedClientId;
    }
    const created = `nafsi-dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    await AsyncStorage.setItem(ARENA_CLIENT_ID_KEY, created);
    cachedClientId = created;
    return created;
  } catch {
    cachedClientId = `nafsi-sess-${Date.now().toString(36)}`;
    return cachedClientId;
  }
}

export function pruneStalePlayers(
  players: ArenaPlayer[],
  mode?: ArenaMode | string,
  nowMs: number = Date.now()
): ArenaPlayer[] {
  const safe = Array.isArray(players) ? players : [];
  if (mode === 'solo') return safe;
  return safe.filter((player) => {
    const idStr = String(player?.id ?? '').toLowerCase();
    const nameStr = String(player?.name ?? '').toLowerCase();
    if (player?.isBot || idStr.startsWith('bot') || idStr.startsWith('ai_')) return false;
    if (nameStr.includes('بوت') || nameStr.includes('زائر')) return false;
    if (
      !player.isUser &&
      typeof player.lastSeenAt === 'number' &&
      nowMs - player.lastSeenAt > STALE_PLAYER_TIMEOUT_MS
    ) {
      return false;
    }
    return true;
  });
}

function shuffleList<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'NF';
  for (let i = 0; i < 4; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function sanitizeChatMessage(raw: string): string {
  return raw.replace(/[<>]/g, '').trim().slice(0, 140);
}

export function getTeamSize(mode: ArenaMode): number {
  if (mode === 'solo' || mode === '1v1') return 1;
  if (mode === '2v2') return 2;
  if (mode === '3v3') return 3;
  return 5;
}

function buildBalancedQuestionDeck(
  difficulty: 'all' | QuizDifficulty,
  category: 'الكل' | QuizCategory,
  countTarget: QuestionCountChoice
): QuizQuestion[] {
  const safeQuestions = (Array.isArray(QUIZ_QUESTIONS) ? QUIZ_QUESTIONS : []).filter(
    (q): q is QuizQuestion => Boolean(q) && typeof q === 'object' && typeof q.category === 'string'
  );
  const exact = safeQuestions.filter((q) => {
    const diffOk = difficulty === 'all' || q.difficulty === difficulty;
    const catOk = category === 'الكل' || q.category === category;
    return diffOk && catOk;
  });
  const shuffledExact = shuffleList(exact);
  if (shuffledExact.length >= countTarget) {
    return shuffledExact.slice(0, countTarget);
  }
  const usedIds = new Set(shuffledExact.map((q) => q.id));
  const fallbackOthers = shuffleList(safeQuestions.filter((q) => !usedIds.has(q.id)));
  return [...shuffledExact, ...fallbackOthers].slice(0, Math.min(countTarget, safeQuestions.length));
}

function restoreQuestionsFromIds(
  questionIds: string[],
  fallbackDifficulty: 'all' | QuizDifficulty,
  fallbackCategory: 'الكل' | QuizCategory,
  fallbackCount: QuestionCountChoice
): QuizQuestion[] {
  if (Array.isArray(questionIds) && questionIds.length > 0) {
    const byId = new Map<string, QuizQuestion>(QUIZ_QUESTIONS.map((q) => [q.id, q]));
    const restored = questionIds
      .map((id) => byId.get(id))
      .filter((q): q is QuizQuestion => Boolean(q));
    if (restored.length > 0) {
      return restored;
    }
  }
  return buildBalancedQuestionDeck(fallbackDifficulty, fallbackCategory, fallbackCount);
}

export function createMajlisLobby(params: {
  mode: ArenaMode;
  questionCountTarget: QuestionCountChoice;
  difficulty: 'all' | QuizDifficulty;
  category: 'الكل' | QuizCategory;
  userName: string;
  roomName: string;
  isPublic: boolean;
  isSpectator: boolean;
  customRoomCode?: string;
  clientId?: string;
}): MajlisMatchState {
  const {
    mode,
    questionCountTarget,
    difficulty,
    category,
    userName,
    roomName,
    isPublic,
    isSpectator,
    customRoomCode,
    clientId,
  } = params;

  const questions = buildBalancedQuestionDeck(difficulty, category, questionCountTarget);
  const cleanUser = userName.trim() || 'متسابق نفسي';
  const cleanRoomName = roomName.trim() || 'مجلس العلم العام';
  const selfId = clientId || cachedClientId || 'user-self';
  const now = Date.now();

  const players: ArenaPlayer[] = [];
  if (!isSpectator) {
    players.push({
      id: selfId,
      name: cleanUser,
      team: 'A',
      score: 0,
      isUser: true,
      isReady: mode === 'solo',
      lastSeenAt: now,
    });
  }

  const cleanCode = (customRoomCode || '').trim().toUpperCase();
  const roomCode = cleanCode.length >= 3 ? cleanCode : generateRoomCode();
  const spectatorNames = isSpectator ? [`${cleanUser} (مشاهد)`] : [];

  return {
    roomCode,
    roomName: cleanRoomName,
    isPublic,
    mode,
    questionCountTarget,
    isSpectator,
    difficulty,
    category,
    questions,
    currentIndex: 0,
    players,
    spectatorNames,
    feed: [
      {
        id: `feed-${now}`,
        sender: 'إدارة المجلس',
        role: 'system' as const,
        text:
          mode === 'solo'
            ? `بدأ التحدي الفردي المباشر (${questions.length} سؤالاً) — بالتوفيق!`
            : isSpectator
              ? `دخلت «${cleanRoomName}» للمشاهدة المباشرة.`
              : `انضممت إلى «${cleanRoomName}» (${questions.length} سؤالاً).`,
      },
    ],
    teamAScore: 0,
    teamBScore: 0,
    userCorrectCount: 0,
    userEarnedPoints: 0,
    isFinished: questions.length === 0,
  };
}

export function moveUserToSpectatorSeat(match: MajlisMatchState, userName: string): MajlisMatchState {
  const cleanName = userName.trim() || 'متسابق نفسي';
  const currentUserPlayer = match.players.find((p) => p.isUser);
  const leavingName = currentUserPlayer?.name || cleanName;
  const nextPlayers = match.players.filter((p) => !p.isUser);
  const spectatorLabel = `${leavingName} (مشاهد)`;
  const nextSpectators = Array.from(new Set([spectatorLabel, ...match.spectatorNames]));

  return {
    ...match,
    isSpectator: true,
    players: pruneStalePlayers(nextPlayers, match.mode),
    spectatorNames: nextSpectators,
    feed: [
      {
        id: `spec-${Date.now()}`,
        sender: 'إدارة المجلس',
        role: 'system' as const,
        text: `انتقل ${leavingName} إلى المشاهدين وأتاح مقعده للعب.`,
      },
      ...match.feed,
    ].slice(0, 20),
  };
}

export function takeOpenSeatAsPlayer(
  match: MajlisMatchState,
  targetTeam: 'A' | 'B',
  userName: string
): MajlisMatchState {
  const cleanName = userName.trim() || 'متسابق نفسي';
  const teamSize = getTeamSize(match.mode);
  const currentTeamCount = match.players.filter((p) => p.team === targetTeam && !p.isUser).length;
  if (currentTeamCount >= teamSize) return match;

  const existingSelf = match.players.find((p) => p.isUser);
  const selfId = existingSelf?.id || cachedClientId || 'user-self';
  const withoutOldUser = match.players.filter((p) => !p.isUser);
  const nextPlayers: ArenaPlayer[] = [
    ...withoutOldUser,
    {
      id: selfId,
      name: cleanName,
      team: targetTeam,
      score: existingSelf?.score ?? 0,
      isUser: true,
      isReady: true,
      lastSeenAt: Date.now(),
    },
  ];
  const nextSpectators = match.spectatorNames.filter((n) => !n.startsWith(`${cleanName} (مشاهد)`));

  return {
    ...match,
    isSpectator: false,
    players: pruneStalePlayers(nextPlayers, match.mode),
    spectatorNames: nextSpectators,
    feed: [
      {
        id: `seat-${Date.now()}`,
        sender: 'إدارة المجلس',
        role: 'system' as const,
        text: `جلس ${cleanName} في مقعد ${targetTeam === 'A' ? 'فريق اليقين' : 'فريق الهمة'}.`,
      },
      ...match.feed,
    ].slice(0, 20),
  };
}

export function applyReadyTimeoutToLobby(lobby: MajlisMatchState): {
  updated: MajlisMatchState;
  userMovedToSpectator: boolean;
} {
  return { updated: lobby, userMovedToSpectator: false };
}

export function simulateRoundScores(
  match: MajlisMatchState,
  userAnsweredCorrectly: boolean
): MajlisMatchState {
  const q = match.questions[match.currentIndex];
  if (!q) return { ...match, isFinished: true };

  let teamAScore = 0;
  let teamBScore = 0;
  const now = Date.now();
  const updatedPlayers = match.players.map((p) => {
    const delta = p.isUser && !match.isSpectator && userAnsweredCorrectly ? q.points : 0;
    const nextScore = p.score + delta;
    if (p.team === 'A') teamAScore += nextScore;
    else teamBScore += nextScore;
    return p.isUser ? { ...p, score: nextScore, lastSeenAt: now } : { ...p, score: nextScore };
  });

  return {
    ...match,
    players: pruneStalePlayers(updatedPlayers, match.mode, now),
    teamAScore,
    teamBScore,
    userCorrectCount: match.userCorrectCount + (!match.isSpectator && userAnsweredCorrectly ? 1 : 0),
    userEarnedPoints: match.userEarnedPoints + (!match.isSpectator && userAnsweredCorrectly ? q.points : 0),
    isFinished: match.currentIndex + 1 >= match.questions.length,
  };
}

export function advanceMajlisMatchRound(match: MajlisMatchState): MajlisMatchState {
  const nextIndex = match.currentIndex + 1;
  if (nextIndex >= match.questions.length) {
    return { ...match, isFinished: true };
  }
  return { ...match, currentIndex: nextIndex, isFinished: false };
}

export function didUserWinMatch(match: MajlisMatchState): boolean {
  if (match.isSpectator) return false;
  if (match.mode === 'solo') {
    return match.userCorrectCount > 0 || match.userEarnedPoints > 0;
  }
  const userTeam = match.players.find((p) => p.isUser)?.team ?? 'A';
  return userTeam === 'A' ? match.teamAScore > match.teamBScore : match.teamBScore > match.teamAScore;
}

export async function fetchPublicMajalisRooms(): Promise<PublicRoomSummary[]> {
  if (!isCloudConfigured()) return [];
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const cutoffIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const res = await fetch(
      `${baseUrl}/rest/v1/nafsi_majalis_rooms?is_public=eq.true&updated_at=gte.${encodeURIComponent(cutoffIso)}&select=room_code,room_name,host_name,mode,question_count,difficulty,category,players_count,spectators_count,status,state_json&order=updated_at.desc&limit=15`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows)) return [];
    const nowMs = Date.now();

    return rows
      .map((r) => {
        const m = (typeof r.mode === 'string' ? r.mode : '2v2') as ArenaMode;
        const maxP = m === 'solo' ? 1 : getTeamSize(m) * 2;
        const stateJson = (r.state_json ?? null) as Partial<CloudRoomStatePayload> | null;
        const rawPlayers = Array.isArray(stateJson?.players) ? stateJson.players : [];
        const activePlayers = rawPlayers.filter(
          (p) => typeof p.lastSeenAt !== 'number' || nowMs - p.lastSeenAt <= STALE_PLAYER_TIMEOUT_MS
        );
        return {
          roomCode: String(r.room_code ?? generateRoomCode()),
          roomName: typeof r.room_name === 'string' ? r.room_name : 'مجلس علم عام',
          hostName: typeof r.host_name === 'string' ? r.host_name : 'مضيف المجلس',
          mode: m,
          questionCount: (Number(r.question_count ?? 10) as QuestionCountChoice) || 10,
          difficulty: (typeof r.difficulty === 'string' ? r.difficulty : 'all') as 'all' | QuizDifficulty,
          category: (typeof r.category === 'string' ? r.category : 'الكل') as 'الكل' | QuizCategory,
          playersCount: activePlayers.length,
          maxPlayers: maxP,
          spectatorsCount: Math.max(0, Number(r.spectators_count ?? 0)),
          status: (r.status === 'playing' ? 'playing' : 'waiting') as 'waiting' | 'playing',
          isCloud: true,
        };
      })
      .filter((room) => room.playersCount > 0 || room.spectatorsCount > 0);
  } catch {
    return [];
  }
}

export async function syncMajlisRoomCloud(
  match: MajlisMatchState,
  hostName: string,
  clientId?: string,
  explicitStatus?: 'waiting' | 'playing' | 'finished'
): Promise<boolean> {
  if (!isCloudConfigured() || match.mode === 'solo') return false;
  const activeClientId = clientId || cachedClientId || (await getArenaClientId());
  const now = Date.now();
  const nextStatus: 'waiting' | 'playing' | 'finished' =
    explicitStatus ??
    (match.isFinished ? 'finished' : match.currentIndex > 0 ? 'playing' : 'waiting');

  const cleanedPlayers = pruneStalePlayers(match.players, match.mode, now);
  const cloudPlayers: CloudRoomPlayer[] = cleanedPlayers.map((p) => ({
    id: p.isUser ? activeClientId : p.id,
    name: p.name,
    team: p.team,
    score: p.score,
    isReady: p.isReady,
    lastSeenAt: p.isUser ? now : p.lastSeenAt ?? now,
  }));

  const stateJson: CloudRoomStatePayload = {
    questionIds: match.questions.map((q) => q.id),
    currentIndex: match.currentIndex,
    status: nextStatus,
    hostClientId: activeClientId,
    players: cloudPlayers,
    spectatorNames: match.spectatorNames,
    feed: match.feed.slice(0, 20),
  };

  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/rest/v1/nafsi_majalis_rooms`, {
      method: 'POST',
      headers: {
        apikey: CLOUD_CONFIG.supabaseAnonKey,
        Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        room_code: match.roomCode,
        room_name: match.roomName,
        host_name: hostName,
        is_public: match.isPublic,
        mode: match.mode,
        question_count: match.questionCountTarget,
        difficulty: match.difficulty,
        category: match.category,
        players_count: cloudPlayers.length,
        spectators_count: match.spectatorNames.length,
        status: nextStatus === 'playing' ? 'playing' : 'waiting',
        team_a_score: match.teamAScore,
        team_b_score: match.teamBScore,
        state_json: stateJson,
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function leaveCloudMajlisRoom(
  roomCode: string,
  clientId: string
): Promise<void> {
  if (!isCloudConfigured() || !roomCode || !clientId) return;
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/nafsi_majalis_rooms?room_code=eq.${encodeURIComponent(roomCode)}&select=*&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    if (!res.ok) return;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) return;

    const r = rows[0];
    const rawState = (r.state_json ?? null) as Partial<CloudRoomStatePayload> | null;
    if (!rawState) return;
    const now = Date.now();
    const remainingPlayers = (Array.isArray(rawState.players) ? rawState.players : []).filter(
      (p) =>
        String(p.id) !== clientId &&
        (typeof p.lastSeenAt !== 'number' || now - p.lastSeenAt <= STALE_PLAYER_TIMEOUT_MS)
    );

    const nextState: CloudRoomStatePayload = {
      questionIds: Array.isArray(rawState.questionIds) ? rawState.questionIds : [],
      currentIndex: Number(rawState.currentIndex ?? 0),
      status: remainingPlayers.length === 0 ? 'finished' : rawState.status ?? 'waiting',
      hostClientId: String(rawState.hostClientId ?? ''),
      players: remainingPlayers,
      spectatorNames: Array.isArray(rawState.spectatorNames) ? rawState.spectatorNames : [],
      feed: Array.isArray(rawState.feed) ? rawState.feed : [],
    };

    await fetch(
      `${baseUrl}/rest/v1/nafsi_majalis_rooms?room_code=eq.${encodeURIComponent(roomCode)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          players_count: remainingPlayers.length,
          state_json: nextState,
          updated_at: new Date().toISOString(),
        }),
      }
    );
  } catch {
    // تنظيف صامت آمن
  }
}

export async function lookupCloudRoom(roomCode: string): Promise<PublicRoomSummary | null> {
  const clean = roomCode.trim().toUpperCase();
  if (!clean || !isCloudConfigured()) return null;
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/nafsi_majalis_rooms?room_code=eq.${encodeURIComponent(clean)}&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const r = rows[0];
    const m = (typeof r.mode === 'string' ? r.mode : '2v2') as ArenaMode;
    return {
      roomCode: clean,
      roomName: typeof r.room_name === 'string' ? r.room_name : 'مجلس علم',
      hostName: typeof r.host_name === 'string' ? r.host_name : 'مضيف',
      mode: m,
      questionCount: (Number(r.question_count ?? 10) as QuestionCountChoice) || 10,
      difficulty: (typeof r.difficulty === 'string' ? r.difficulty : 'all') as 'all' | QuizDifficulty,
      category: (typeof r.category === 'string' ? r.category : 'الكل') as 'الكل' | QuizCategory,
      playersCount: Number(r.players_count ?? 0),
      maxPlayers: getTeamSize(m) * 2,
      spectatorsCount: Number(r.spectators_count ?? 0),
      status: r.status === 'playing' ? 'playing' : 'waiting',
      isCloud: true,
    };
  } catch {
    return null;
  }
}

export async function joinCloudMajlisRoom(params: {
  roomCode: string;
  userName: string;
  asSpectator: boolean;
  clientId: string;
  fallback: {
    mode: ArenaMode;
    questionCountTarget: QuestionCountChoice;
    difficulty: 'all' | QuizDifficulty;
    category: 'الكل' | QuizCategory;
    roomName: string;
    isPublic: boolean;
  };
}): Promise<{ lobby: MajlisMatchState; remoteStatus: 'waiting' | 'playing' | 'finished' }> {
  const cleanCode = params.roomCode.trim().toUpperCase();
  const cleanUser = params.userName.trim() || 'متسابق نفسي';
  const now = Date.now();

  if (isCloudConfigured() && cleanCode) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      const res = await fetch(
        `${baseUrl}/rest/v1/nafsi_majalis_rooms?room_code=eq.${encodeURIComponent(cleanCode)}&select=*&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: CLOUD_CONFIG.supabaseAnonKey,
            Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
          },
        }
      );

      if (res.ok) {
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          const r = rows[0];
          const roomMode = (typeof r.mode === 'string' ? r.mode : params.fallback.mode) as ArenaMode;
          const qCount =
            (Number(r.question_count ?? params.fallback.questionCountTarget) as QuestionCountChoice) ||
            10;
          const diff = (typeof r.difficulty === 'string' ? r.difficulty : params.fallback.difficulty) as
            | 'all'
            | QuizDifficulty;
          const cat = (typeof r.category === 'string' ? r.category : params.fallback.category) as
            | 'الكل'
            | QuizCategory;
          const roomName = typeof r.room_name === 'string' ? r.room_name : params.fallback.roomName;
          const isPublic = typeof r.is_public === 'boolean' ? r.is_public : params.fallback.isPublic;
          const rawState = (r.state_json ?? null) as Partial<CloudRoomStatePayload> | null;
          const remoteStatus: 'waiting' | 'playing' | 'finished' =
            rawState?.status === 'playing' || r.status === 'playing'
              ? 'playing'
              : rawState?.status === 'finished'
                ? 'finished'
                : 'waiting';

          const questions = restoreQuestionsFromIds(
            Array.isArray(rawState?.questionIds) ? rawState.questionIds : [],
            diff,
            cat,
            qCount
          );

          const rawPlayers = Array.isArray(rawState?.players) ? rawState.players : [];
          const players: ArenaPlayer[] = pruneStalePlayers(
            rawPlayers.map((p) => ({
              id: String(p.id),
              name: String(p.name || 'متسابق'),
              team: p.team === 'B' ? 'B' : 'A',
              score: Number(p.score ?? 0),
              isReady: Boolean(p.isReady),
              isUser: String(p.id) === params.clientId,
              lastSeenAt: typeof p.lastSeenAt === 'number' ? p.lastSeenAt : now,
            })),
            roomMode,
            now
          );

          let finalIsSpectator = params.asSpectator;
          let spectators = Array.isArray(rawState?.spectatorNames) ? [...rawState.spectatorNames] : [];

          if (!finalIsSpectator) {
            const alreadyIn = players.some((p) => p.id === params.clientId);
            if (!alreadyIn) {
              const teamSize = getTeamSize(roomMode);
              const countA = players.filter((p) => p.team === 'A').length;
              const countB = players.filter((p) => p.team === 'B').length;
              if (countB < teamSize && countB <= countA) {
                players.push({
                  id: params.clientId,
                  name: cleanUser,
                  team: 'B',
                  score: 0,
                  isReady: false,
                  isUser: true,
                  lastSeenAt: now,
                });
              } else if (countA < teamSize) {
                players.push({
                  id: params.clientId,
                  name: cleanUser,
                  team: 'A',
                  score: 0,
                  isReady: false,
                  isUser: true,
                  lastSeenAt: now,
                });
              } else {
                finalIsSpectator = true;
              }
            }
          }

          if (finalIsSpectator) {
            const label = `${cleanUser} (مشاهد)`;
            if (!spectators.includes(label)) spectators = [label, ...spectators];
          } else {
            spectators = spectators.filter((s) => !s.startsWith(`${cleanUser} (مشاهد)`));
          }

          let teamAScore = 0;
          let teamBScore = 0;
          for (const p of players) {
            if (p.team === 'A') teamAScore += p.score;
            else teamBScore += p.score;
          }

          const baseFeed = Array.isArray(rawState?.feed) ? rawState.feed : [];
          const joinFeed: RoomFeedMessage = {
            id: `join-${params.clientId}-${now}`,
            sender: 'إدارة المجلس',
            role: 'system' as const,
            text: finalIsSpectator
              ? `انضم ${cleanUser} إلى قائمة المشاهدين.`
              : `انضم ${cleanUser} إلى المجلس أونلاين.`,
          };

          const lobby: MajlisMatchState = {
            roomCode: cleanCode,
            roomName,
            isPublic,
            mode: roomMode,
            questionCountTarget: qCount,
            isSpectator: finalIsSpectator,
            difficulty: diff,
            category: cat,
            questions,
            currentIndex: Math.min(
              Math.max(0, Number(rawState?.currentIndex ?? 0)),
              Math.max(0, questions.length - 1)
            ),
            players,
            spectatorNames: spectators,
            feed: [joinFeed, ...baseFeed].slice(0, 20),
            teamAScore,
            teamBScore,
            userCorrectCount: 0,
            userEarnedPoints: 0,
            isFinished: remoteStatus === 'finished',
          };

          const hostName = typeof r.host_name === 'string' ? r.host_name : cleanUser;
          void syncMajlisRoomCloud(lobby, hostName, params.clientId, remoteStatus);
          return { lobby, remoteStatus };
        }
      }
    } catch {
      // احتياط محلي
    }
  }

  const localLobby = createMajlisLobby({
    mode: params.fallback.mode,
    questionCountTarget: params.fallback.questionCountTarget,
    difficulty: params.fallback.difficulty,
    category: params.fallback.category,
    userName: cleanUser,
    roomName: params.fallback.roomName,
    isPublic: params.fallback.isPublic,
    isSpectator: params.asSpectator,
    customRoomCode: cleanCode,
    clientId: params.clientId,
  });
  return { lobby: localLobby, remoteStatus: 'waiting' };
}

export async function pollMajlisRoomCloud(
  roomCode: string,
  clientId: string,
  localMatch: MajlisMatchState
): Promise<{ updated: MajlisMatchState; remoteStatus: 'waiting' | 'playing' | 'finished' } | null> {
  if (!isCloudConfigured() || localMatch.mode === 'solo' || !roomCode) return null;
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/nafsi_majalis_rooms?room_code=eq.${encodeURIComponent(roomCode)}&select=status,state_json&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const r = rows[0];
    const rawState = (r.state_json ?? null) as Partial<CloudRoomStatePayload> | null;
    if (!rawState) return null;

    const remoteStatus: 'waiting' | 'playing' | 'finished' =
      rawState.status === 'playing' || r.status === 'playing'
        ? 'playing'
        : rawState.status === 'finished'
          ? 'finished'
          : 'waiting';

    const now = Date.now();
    const localSelf = localMatch.players.find((p) => p.isUser || p.id === clientId);
    const stampedSelf = localSelf ? { ...localSelf, lastSeenAt: now } : undefined;
    const remoteOthers: ArenaPlayer[] = (Array.isArray(rawState.players) ? rawState.players : [])
      .filter((p) => String(p.id) !== clientId)
      .map((p) => ({
        id: String(p.id),
        name: String(p.name || 'متسابق'),
        team: p.team === 'B' ? 'B' : 'A',
        score: Number(p.score ?? 0),
        isReady: Boolean(p.isReady),
        isUser: false,
        lastSeenAt: typeof p.lastSeenAt === 'number' ? p.lastSeenAt : now,
      }));

    const mergedPlayers = pruneStalePlayers(
      stampedSelf ? [stampedSelf, ...remoteOthers] : remoteOthers,
      localMatch.mode,
      now
    );

    const seenFeedIds = new Set<string>();
    const mergedFeed: RoomFeedMessage[] = [];
    for (const msg of [...localMatch.feed, ...(Array.isArray(rawState.feed) ? rawState.feed : [])]) {
      if (msg && typeof msg.id === 'string' && !seenFeedIds.has(msg.id)) {
        seenFeedIds.add(msg.id);
        mergedFeed.push(msg);
      }
    }

    let teamAScore = 0;
    let teamBScore = 0;
    for (const p of mergedPlayers) {
      if (p.team === 'A') teamAScore += p.score;
      else teamBScore += p.score;
    }

    const spectators = Array.from(
      new Set([
        ...localMatch.spectatorNames,
        ...(Array.isArray(rawState.spectatorNames) ? rawState.spectatorNames : []),
      ])
    );

    return {
      updated: {
        ...localMatch,
        players: mergedPlayers,
        spectatorNames: spectators,
        feed: mergedFeed.slice(0, 22),
        teamAScore,
        teamBScore,
      },
      remoteStatus,
    };
  } catch {
    return null;
  }
}

export function filterArenaParticipants<T extends { id?: string; name?: string; isBot?: boolean }>(
  participants: T[],
  mode: string
): T[] {
  const list = Array.isArray(participants) ? participants : [];
  if (mode === 'solo') return list;
  return list.filter((p) => {
    const id = String(p?.id ?? '').toLowerCase();
    const name = String(p?.name ?? '').toLowerCase();
    return !p?.isBot && !id.startsWith('bot') && !name.includes('بوت') && !name.includes('زائر');
  });
}
