'use client';

import { LogOut, User as UserIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { useUserStore } from '@/store/userStore';

interface UserMenuProps {
  onLoginClick: () => void;
}

export function UserMenu({ onLoginClick }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const currentUser = useUserStore((state) => state.currentUser);
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const logout = useUserStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
  };

  if (!isAuthenticated || !currentUser) {
    return (
      <Button
        variant="secondary"
        size="sm"
        onClick={onLoginClick}
        className="gap-1.5"
      >
        <UserIcon size={14} />
        登录
      </Button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border border-[var(--panel-border)] bg-[var(--bg-glass)] px-3 py-1.5 text-sm text-[var(--text-primary)] transition hover:border-emerald-400/45"
      >
        <UserIcon size={14} className="text-emerald-400" />
        <span className="max-w-[100px] truncate">{currentUser.username}</span>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-lg border border-[var(--panel-border)] bg-[var(--bg-elevated)] py-1 shadow-lg">
            <div className="border-b border-[var(--panel-border)] px-3 py-2">
              <div className="text-sm font-medium text-[var(--text-primary)]">
                {currentUser.username}
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                {currentUser.email}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <LogOut size={14} />
              退出登录
            </button>
          </div>
        </>
      )}
    </div>
  );
}
