import type { User } from '@/types/user';
import { supabase, supabaseEnabled } from '@/lib/supabaseClient';

const USERS_KEY = 'ai-evolution-users';
const CURRENT_USER_KEY = 'ai-evolution-current-user';

/* ── Supabase 用户映射 ── */
type SupabaseUser = {
  id: string;
  email?: string;
  created_at?: string;
  user_metadata?: { username?: string } | Record<string, unknown> | null;
};

function mapSupabaseUser(su: SupabaseUser): User {
  const email = su.email || '';
  const username =
    (su.user_metadata as { username?: string } | null)?.username ||
    email.split('@')[0] ||
    '用户';
  return {
    id: su.id,
    username,
    email,
    createdAt: su.created_at || new Date().toISOString(),
  };
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return '邮箱或密码错误';
  if (m.includes('already registered') || m.includes('already been registered'))
    return '该邮箱已注册';
  if (m.includes('rate limit')) return '操作过于频繁，请稍后再试';
  if (m.includes('email not confirmed')) return '邮箱未验证，请查收验证邮件';
  return message || '操作失败';
}

/* ── localStorage 演示模式兜底（仅未配置 Supabase 时）── */
function simpleHash(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

function getAllLocalUsers(): Array<User & { passwordHash: string }> {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(USERS_KEY);
  return data ? (JSON.parse(data) as Array<User & { passwordHash: string }>) : [];
}

function saveLocalUsers(users: Array<User & { passwordHash: string }>): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/* ── 对外 API（全部异步）── */

export async function getCurrentUser(): Promise<User | null> {
  if (supabaseEnabled && supabase) {
    const { data } = await supabase.auth.getUser();
    return data.user ? mapSupabaseUser(data.user as unknown as SupabaseUser) : null;
  }
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(CURRENT_USER_KEY);
  return data ? (JSON.parse(data) as User) : null;
}

export async function loginUser(
  identifier: string,
  password: string,
): Promise<{ success: boolean; user?: User; error?: string }> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: identifier,
      password,
    });
    if (error) return { success: false, error: translateAuthError(error.message) };
    if (!data.user) return { success: false, error: '登录失败' };
    return { success: true, user: mapSupabaseUser(data.user as unknown as SupabaseUser) };
  }

  // localStorage 兜底
  const users = getAllLocalUsers();
  const user = users.find((u) => u.username === identifier || u.email === identifier);
  if (!user) return { success: false, error: '用户不存在' };
  if (user.passwordHash !== simpleHash(password))
    return { success: false, error: '密码错误' };
  const { passwordHash: _ph, ...rest } = user;
  void _ph;
  return { success: true, user: rest };
}

export async function registerUser(
  username: string,
  email: string,
  password: string,
): Promise<{ success: boolean; user?: User; error?: string }> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) return { success: false, error: translateAuthError(error.message) };
    if (!data.user)
      return { success: true, user: { id: 'pending', username, email, createdAt: new Date().toISOString() }, error: '请查收验证邮件完成注册' };
    return { success: true, user: mapSupabaseUser(data.user as unknown as SupabaseUser) };
  }

  // localStorage 兜底
  const users = getAllLocalUsers();
  if (users.some((u) => u.username === username)) return { success: false, error: '用户名已存在' };
  if (users.some((u) => u.email === email)) return { success: false, error: '邮箱已被注册' };
  const newUser = {
    id: `user-${Date.now()}`,
    username,
    email,
    passwordHash: simpleHash(password),
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  saveLocalUsers(users);
  const { passwordHash: _ph, ...rest } = newUser;
  void _ph;
  return { success: true, user: rest };
}

export async function saveCurrentUser(user: User): Promise<void> {
  // Supabase 模式下 session 由 SDK 自动持久化；仅 localStorage 模式需要手动存。
  if (supabaseEnabled) return;
  if (typeof window === 'undefined') return;
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

export async function logoutUser(): Promise<void> {
  if (supabaseEnabled && supabase) {
    await supabase.auth.signOut();
    return;
  }
  if (typeof window === 'undefined') return;
  localStorage.removeItem(CURRENT_USER_KEY);
}

/** 是否启用了真实后端认证（Supabase）。供 UI 提示用。 */
export function isAuthBackendEnabled(): boolean {
  return supabaseEnabled;
}
