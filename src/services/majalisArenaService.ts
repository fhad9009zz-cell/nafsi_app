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

const ARENA_CLIENT_ID_KEY = '@nafsi/device_install_id_v1';
let cachedClientId: string | null = null;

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

function sanitizeArenaPlayers(players: ArenaPlayer[], mode?: ArenaMode | string): ArenaPlayer[] {
  const safe = Array.isArray(players) ? players : [];
  if (mode === 'solo') return safe;
  return safe.filter((player) => {
    const rec = player as ArenaPlayer & { isBot?: boolean; isAI?: boolean; name?: string; id?: string };
    const idStr = String(rec?.id ?? '').toLowerCase();
    const nameStr = String(rec?.name ?? '').toLowerCase();
    const fakeNames = ['أبو بكر الصديقي', 'معاذ الدوسري', 'عائشة الحربية', 'أبو عمر الأنصاري', 'أم أنس السلفية', 'عبدالرحمن السالم'];
    if (rec?.isBot || rec?.isAI) return false;
    if (idStr.startsWith('bot') || idStr.startsWith('ai_') || idStr.startsWith('npc_')) return false;
    if (nameStr.includes('بوت') || nameStr.includes('زائر')) return false;
    if (fakeNames.some((fn) => nameStr.includes(fn.toLowerCase()))) return false;
    return true;
  });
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

const DEFAULT_PUBLIC_ROOMS: PublicRoomSummary[] = [];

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
  if (mode === 'solo' || mode === '1v1') {
    return 1;
  }
  if (mode === '2v2') {
    return 2;
  }
  if (mode === '3v3') {
    return 3;
  }
  return 5;
}

function buildBalancedQuestionDeck(
  difficulty: 'all' | QuizDifficulty,
  category: 'الكل' | QuizCategory,
  countTarget: QuestionCountChoice,
  visualRiddlesOnly = false
): QuizQuestion[] {
  const safeQuestions = (Array.isArray(QUIZ_QUESTIONS) ? QUIZ_QUESTIONS : []).filter(
    (q): q is QuizQuestion => Boolean(q) && typeof q === 'object' && typeof q.category === 'string'
  );
  const poolSource = visualRiddlesOnly
    ? safeQuestions.filter((q) => Boolean(q.sceneKey))
    : safeQuestions;
  const activePool = poolSource.length > 0 ? poolSource : safeQuestions;
  const exact = activePool.filter((q) => {
    const diffOk = difficulty === 'all' || q.difficulty === difficulty;
    const catOk = category === 'الكل' || q.category === category;
    return diffOk && catOk;
  });

  const shuffledExact = shuffleList(exact);
  if (shuffledExact.length >= countTarget) {
    return shuffledExact.slice(0, countTarget);
  }

  const usedIds = new Set(shuffledExact.map((q) => q.id));
  const fallbackOthers = shuffleList(activePool.filter((q) => !usedIds.has(q.id)));
  return [...shuffledExact, ...fallbackOthers].slice(0, Math.min(countTarget, activePool.length));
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

  const players: ArenaPlayer[] = [];
  if (!isSpectator) {
    players.push({
      id: selfId,
      name: cleanUser,
      team: 'A',
      score: 0,
      isUser: true,
      isReady: mode === 'solo',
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
        id: `feed-${Date.now()}`,
        sender: 'إدارة المجلس',
        role: 'system' as const,
        text: isSpectator
          ? `دخلت «${cleanRoomName}» بوضع المشاهدة المباشرة (${questions.length} سؤالا). يمكنك الجلوس في أي مقعد شاغر (+).`
          : `انضممت إلى «${cleanRoomName}» (${questions.length} سؤالا). اضغط «استعد» أو انتقل للمشاهدة متى شئت.`,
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
    players: sanitizeArenaPlayers(nextPlayers, match.mode),
    spectatorNames: nextSpectators,
    feed: [
      {
        id: `spec-${Date.now()}`,
        sender: 'إدارة المجلس',
        role: 'system' as const,
        text: `انتقل ${leavingName} إلى خانة المشاهدين وأتاح مقعده للعب.`,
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
  if (currentTeamCount >= teamSize) {
    return match;
  }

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
    },
  ];

  const nextSpectators = match.spectatorNames.filter(
    (n) => !n.startsWith(`${cleanName} (مشاهد)`)
  );

  return {
    ...match,
    isSpectator: false,
    players: sanitizeArenaPlayers(nextPlayers, match.mode),
    spectatorNames: nextSpectators,
    feed: [
      {
        id: `seat-${Date.now()}`,
        sender: 'إدارة المجلس',
        role: 'system' as const,
        text: `جلس ${cleanName} في مقعد ${targetTeam === 'A' ? 'فريق اليقين' : 'فريق الهمة'} وهو مستعد.`,
      },
      ...match.feed,
    ].slice(0, 20),
  };
}

export function applyReadyTimeoutToLobby(lobby: MajlisMatchState): {
  updated: MajlisMatchState;
  userMovedToSpectator: boolean;
} {
  const unreadyPlayers = lobby.players.filter((p) => !p.isReady);
  if (unreadyPlayers.length === 0) {
    return { updated: lobby, userMovedToSpectator: false };
  }

  const userMoved = unreadyPlayers.some((p) => p.isUser);
  const remainingPlayers = lobby.players.filter((p) => p.isReady);
  const movedNames = unreadyPlayers.map((p) => (p.isUser ? `${p.name} (مشاهد)` : p.name));
  const nextSpectators = Array.from(new Set([...movedNames, ...lobby.spectatorNames]));

  const noticeText = `تم تحويل (${unreadyPlayers.map((p) => p.name).join('، ')}) إلى قائمة الزوار لانتهاء مهلة الاستعداد، والمقعد متاح الآن.`;

  return {
    userMovedToSpectator: userMoved,
    updated: {
      ...lobby,
      isSpectator: lobby.isSpectator || userMoved,
      players: sanitizeArenaPlayers(remainingPlayers, lobby.mode),
      spectatorNames: nextSpectators,
      feed: [
        { id: `timeout-${Date.now()}`, sender: 'إدارة المجلس', role: 'system' as const, text: noticeText },
        ...lobby.feed,
      ].slice(0, 18),
    },
  };
}

export function simulateRoundScores(
  match: MajlisMatchState,
  userAnsweredCorrectly: boolean
): MajlisMatchState {
  const q = match.questions[match.currentIndex];
  if (!q) {
    return { ...match, isFinished: true };
  }

  let teamAScore = 0;
  let teamBScore = 0;

  const updatedPlayers = match.players.map((p) => {
    const delta =
      p.isUser && !match.isSpectator && userAnsweredCorrectly
        ? q.points
        : 0;
    const nextScore = p.score + delta;
    if (p.team === 'A') {
      teamAScore += nextScore;
    } else {
      teamBScore += nextScore;
    }
    return { ...p, score: nextScore };
  });

  const isLastQuestion = match.currentIndex + 1 >= match.questions.length;

  return {
    ...match,
    players: sanitizeArenaPlayers(updatedPlayers, match.mode),
    teamAScore,
    teamBScore,
    userCorrectCount: match.userCorrectCount + (!match.isSpectator && userAnsweredCorrectly ? 1 : 0),
    userEarnedPoints: match.userEarnedPoints + (!match.isSpectator && userAnsweredCorrectly ? q.points : 0),
    isFinished: isLastQuestion,
  };
}

export function advanceMajlisMatchRound(match: MajlisMatchState): MajlisMatchState {
  const nextIndex = match.currentIndex + 1;
  if (nextIndex >= match.questions.length) {
    return { ...match, isFinished: true };
  }
  return {
    ...match,
    currentIndex: nextIndex,
    isFinished: false,
  };
}

export function didUserWinMatch(match: MajlisMatchState): boolean {
  if (match.isSpectator) {
    return false;
  }
  if (match.mode === 'solo') {
    return match.userCorrectCount > 0 || match.userEarnedPoints > 0;
  }
  const userTeam = match.players.find((p) => p.isUser)?.team ?? 'A';
  return userTeam === 'A'
    ? match.teamAScore > match.teamBScore
    : match.teamBScore > match.teamAScore;
}

export async function fetchPublicMajalisRooms(): Promise<PublicRoomSummary[]> {
  if (!isCloudConfigured()) {
    return DEFAULT_PUBLIC_ROOMS;
  }
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const cutoffIso = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
    const res = await fetch(
      `${baseUrl}/rest/v1/nafsi_majalis_rooms?is_public=eq.true&updated_at=gte.${encodeURIComponent(cutoffIso)}&select=room_code,room_name,host_name,mode,question_count,difficulty,category,players_count,spectators_count,status&order=updated_at.desc&limit=12`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    if (!res.ok) {
      return DEFAULT_PUBLIC_ROOMS;
    }
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) {
      return DEFAULT_PUBLIC_ROOMS;
    }
    return rows.map((r) => {
      const m = (typeof r.mode === 'string' ? r.mode : '2v2') as ArenaMode;
      const maxP = m === 'solo' ? 1 : getTeamSize(m) * 2;
      return {
        roomCode: String(r.room_code ?? generateRoomCode()),
        roomName: typeof r.room_name === 'string' ? r.room_name : 'مجلس علم عام',
        hostName: typeof r.host_name === 'string' ? r.host_name : 'مضيف المجلس',
        mode: m,
        questionCount: (Number(r.question_count ?? 10) as QuestionCountChoice) || 10,
        difficulty: (typeof r.difficulty === 'string' ? r.difficulty : 'all') as 'all' | QuizDifficulty,
        category: (typeof r.category === 'string' ? r.category : 'الكل') as 'الكل' | QuizCategory,
        playersCount: Math.max(0, Number(r.players_count ?? 1)),
        maxPlayers: maxP,
        spectatorsCount: Math.max(0, Number(r.spectators_count ?? 0)),
        status: r.status === 'playing' ? 'playing' : 'waiting',
        isCloud: true,
      };
    });
  } catch {
    return DEFAULT_PUBLIC_ROOMS;
  }
}

export async function syncMajlisRoomCloud(
  match: MajlisMatchState,
  hostName: string,
  clientId?: string,
  explicitStatus?: 'waiting' | 'playing' | 'finished'
): Promise<boolean> {
  if (!isCloudConfigured() || match.mode === 'solo') {
    return false;
  }
  const activeClientId = clientId || cachedClientId || (await getArenaClientId());
  const nextStatus: 'waiting' | 'playing' | 'finished' =
    explicitStatus ??
    (match.isFinished ? 'finished' : match.currentIndex > 0 ? 'playing' : 'waiting');

  const cloudPlayers: CloudRoomPlayer[] = match.players.map((p) => ({
    id: p.isUser ? activeClientId : p.id,
    name: p.name,
    team: p.team,
    score: p.score,
    isReady: p.isReady,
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

export async function lookupCloudRoom(roomCode: string): Promise<PublicRoomSummary | null> {
  const clean = roomCode.trim().toUpperCase();
  if (!clean || !isCloudConfigured()) {
    return null;
  }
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
    if (!res.ok) {
      return null;
    }
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) {
      return null;
    }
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
      playersCount: Number(r.players_count ?? 1),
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
          const diff = (typeof r.difficulty === 'string'
            ? r.difficulty
            : params.fallback.difficulty) as 'all' | QuizDifficulty;
          const cat = (typeof r.category === 'string'
            ? r.category
            : params.fallback.category) as 'الكل' | QuizCategory;
          const roomName =
            typeof r.room_name === 'string' ? r.room_name : params.fallback.roomName;
          const isPublic =
            typeof r.is_public === 'boolean' ? r.is_public : params.fallback.isPublic;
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
          const players: ArenaPlayer[] = sanitizeArenaPlayers(
            rawPlayers.map((p) => ({
              id: String(p.id),
              name: String(p.name || 'متسابق'),
              team: p.team === 'B' ? 'B' : 'A',
              score: Number(p.score ?? 0),
              isReady: Boolean(p.isReady),
              isUser: String(p.id) === params.clientId,
            })),
            roomMode
          );

          let finalIsSpectator = params.asSpectator;
          let spectators = Array.isArray(rawState?.spectatorNames)
            ? [...rawState.spectatorNames]
            : [];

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
                  isUser: true,
                  isReady: false,
                });
              } else if (countA < teamSize) {
                players.push({
                  id: params.clientId,
                  name: cleanUser,
                  team: 'A',
                  score: 0,
                  isUser: true,
                  isReady: false,
                });
              } else {
                finalIsSpectator = true;
              }
            }
          }

          if (finalIsSpectator) {
            const label = `${cleanUser} (مشاهد)`;
            if (!spectators.includes(label)) {
              spectators = [label, ...spectators];
            }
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
            id: `join-${params.clientId}-${Date.now()}`,
            sender: 'إدارة المجلس',
            role: 'system',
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
      // احتياط محلي تلقائي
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
  if (!isCloudConfigured() || localMatch.mode === 'solo' || !roomCode) {
    return null;
  }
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
    if (!res.ok) {
      return null;
    }
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) {
      return null;
    }
    const r = rows[0];
    const rawState = (r.state_json ?? null) as Partial<CloudRoomStatePayload> | null;
    if (!rawState) {
      return null;
    }

    const remoteStatus: 'waiting' | 'playing' | 'finished' =
      rawState.status === 'playing' || r.status === 'playing'
        ? 'playing'
        : rawState.status === 'finished'
          ? 'finished'
          : 'waiting';

    const localSelf = localMatch.players.find((p) => p.isUser || p.id === clientId);
    const remoteOthers: ArenaPlayer[] = (Array.isArray(rawState.players) ? rawState.players : [])
      .filter((p) => String(p.id) !== clientId)
      .map((p) => ({
        id: String(p.id),
        name: String(p.name || 'متسابق'),
        team: p.team === 'B' ? 'B' : 'A',
        score: Number(p.score ?? 0),
        isReady: Boolean(p.isReady),
        isUser: false,
      }));

    const mergedPlayers = sanitizeArenaPlayers(
      localSelf ? [localSelf, ...remoteOthers] : remoteOthers,
      localMatch.mode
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

    const updated: MajlisMatchState = {
      ...localMatch,
      players: mergedPlayers,
      spectatorNames: spectators,
      feed: mergedFeed.slice(0, 22),
      teamAScore,
      teamBScore,
    };

    return { updated, remoteStatus };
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
