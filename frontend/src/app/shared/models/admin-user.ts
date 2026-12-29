export interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN' | null;
  active: boolean;
}
