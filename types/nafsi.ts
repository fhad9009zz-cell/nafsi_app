import type { Session, User } from '@supabase/supabase-js';

export type StaffRole = 'owner' | 'moderator' | 'user';

export type HadithGrade = 'sahih' | 'hasan_disputed' | 'weak_rejected';

export type NafsState = 'ammara' | 'lawwama' | 'mutmainna';

export interface StaffAccountDefinition {
  uid: string;
  email: string;
  role: Exclude<StaffRole, 'user'>;
  labelAr: string;
}

export interface BannedDeviceInfo {
  isBanned: boolean;
  reason: string | null;
  deviceId: string;
  bannedAt: string | null;
  expiresAt: string | null;
}

export interface UserSecurityProfile {
  uid: string;
  email: string | null;
  displayName: string;
  role: StaffRole;
  roleLabelAr: string;
}

export interface RoomParticipantPresence {
  userId: string;
  displayName: string;
  seatIndex: number | null;
  deviceId: string;
  lastHeartbeatAt: number;
}

export type PresenceConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface AuthStoreState {
  session: Session | null;
  user: User | null;
  profile: UserSecurityProfile | null;
  role: StaffRole;
  deviceId: string;
  banInfo: BannedDeviceInfo;
  isGuest: boolean;
  isInitialized: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  initializeAuth: () => () => void;
  appleAuthorizationCode: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithApple: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ success: boolean; needsConfirmation: boolean }>;
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
  refreshSecurityStatus: () => Promise<void>;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error: string | null }>;
  updateRecoveredPassword: (newPassword: string) => Promise<{ success: boolean; error: string | null }>;
  resendSignupConfirmation: (email: string) => Promise<{ success: boolean; error: string | null }>;
  verifyEmailOtp: (email: string, token: string, type?: 'signup' | 'recovery' | 'email') => Promise<{ success: boolean; isRecovery: boolean; error: string | null }>;
  clearAuthError: () => void;
}

export interface PresenceStoreState {
  activeRoomId: string | null;
  activeSeatIndex: number | null;
  connectionStatus: PresenceConnectionStatus;
  roomParticipants: RoomParticipantPresence[];
  onlineCount: number;
  lastHeartbeatAt: number | null;
  lastCleanupReason: string | null;
  joinRoomPresence: (params: {
    roomId: string;
    userId: string;
    displayName: string;
    deviceId: string;
    seatIndex?: number | null;
  }) => Promise<void>;
  updateSeatInPresence: (seatIndex: number | null) => Promise<void>;
  leaveRoomPresence: (reason?: string) => Promise<void>;
  initializePresenceLifecycle: () => () => void;
}
