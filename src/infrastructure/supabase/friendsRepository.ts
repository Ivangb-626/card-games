import { getSupabaseClient } from './client'

export type Friend = {
  /** Id de la amistad (para aceptarla o borrarla). */
  id: string
  status: 'pending' | 'accepted'
  direction: 'incoming' | 'outgoing'
  userId: string
  displayName: string
  avatar: string
  color: string
  avatarUrl: string | null
}

export type FriendInvite = { id: string; roomCode: string; gameType: string; fromName: string; fromAvatar: string; fromColor: string; createdAt: string }

export type FriendError = 'not-configured' | 'account-required' | 'friend-code-unknown' | 'friend-self' | 'friend-exists' | 'friend-pending' | 'friend-not-found' | 'room-not-found' | 'unknown'
export type FriendResult<T = void> = { ok: true; value: T } | { ok: false; error: FriendError }

const KNOWN: [string, FriendError][] = [
  ['account_required', 'account-required'], ['friend_code_unknown', 'friend-code-unknown'], ['friend_self', 'friend-self'], ['friend_exists', 'friend-exists'],
  ['friend_pending', 'friend-pending'], ['friend_not_found', 'friend-not-found'], ['room_not_found', 'room-not-found'],
]

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<FriendResult<T>> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { data, error } = await supabase.rpc(name, args)
  if (error) return { ok: false, error: KNOWN.find(([code]) => error.message.includes(code))?.[1] ?? 'unknown' }
  return { ok: true, value: data as T }
}

export const loadFriendCode = () => call<string>('my_friend_code')
export const loadFriends = () => call<Friend[]>('list_friends')
export const requestFriend = (code: string) => call<{ status: 'pending' | 'accepted' }>('request_friend', { p_code: code.trim().toUpperCase() })
export const respondFriend = (id: string, accept: boolean) => call('respond_friend', { p_id: id, p_accept: accept })
export const removeFriend = (id: string) => call('remove_friend', { p_id: id })
export const inviteFriend = (friendUserId: string, roomCode: string) => call('invite_friend', { p_friend: friendUserId, p_room_code: roomCode })
export const loadFriendInvites = () => call<FriendInvite[]>('my_friend_invites')
export const dismissFriendInvite = (id: string) => call('dismiss_friend_invite', { p_id: id })
