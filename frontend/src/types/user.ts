export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
}
