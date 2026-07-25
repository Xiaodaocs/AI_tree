'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { useUserStore } from '@/store/userStore';

interface AuthDialogProps {
  onClose: () => void;
}

export function AuthDialog({ onClose }: AuthDialogProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const login = useUserStore((state) => state.login);
  const register = useUserStore((state) => state.register);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await login(username, password);
        if (!result.success) {
          setError(result.error || '登录失败');
        } else {
          onClose();
        }
      } else {
        if (!email) {
          setError('请填写邮箱');
          setIsLoading(false);
          return;
        }
        const result = await register(username, email, password);
        if (!result.success) {
          setError(result.error || '注册失败');
        } else if (result.error) {
          // 注册成功但需要邮件验证等提示
          setError(result.error);
          setIsLoading(false);
        } else {
          onClose();
        }
      }
    } catch {
      setError('操作失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setUsername('');
    setEmail('');
    setPassword('');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-[var(--panel-border)] bg-[var(--bg-elevated)] p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
          aria-label="关闭"
        >
          <X size={20} />
        </button>

        <h2 className="mb-6 text-center text-xl font-semibold text-[var(--text-primary)]">
          {isLogin ? '登录账户' : '注册账户'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]"
            >
              {isLogin ? '邮箱' : '用户名'}
            </label>
            <input
              id="username"
              type={isLogin ? 'email' : 'text'}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full rounded-lg border border-[var(--panel-border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-400/50 focus:outline-none focus:ring-1 focus:ring-emerald-400/50"
              placeholder={isLogin ? '输入邮箱地址' : '输入用户名'}
            />
          </div>

          {!isLogin && (
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]"
              >
                邮箱
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--panel-border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-400/50 focus:outline-none focus:ring-1 focus:ring-emerald-400/50"
                placeholder="输入邮箱地址"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]"
            >
              密码
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-lg border border-[var(--panel-border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-400/50 focus:outline-none focus:ring-1 focus:ring-emerald-400/50"
              placeholder="至少 6 位字符"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? '处理中...' : isLogin ? '登录' : '注册'}
          </Button>
        </form>

        <div className="mt-4 text-center text-sm text-[var(--text-muted)]">
          {isLogin ? '还没有账户？' : '已有账户？'}
          <button
            type="button"
            onClick={switchMode}
            className="ml-1 text-emerald-400 transition hover:text-emerald-300"
          >
            {isLogin ? '立即注册' : '返回登录'}
          </button>
        </div>
      </div>
    </div>
  );
}
