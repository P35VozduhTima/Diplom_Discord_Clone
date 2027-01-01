import { randomUUID } from 'crypto';

interface UserRow {
  id: string;
  nickname: string;
  passwordHash: string;
  createdAt: Date;
}

interface TokenRow {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

type Where = Record<string, unknown>;

function matches(row: object, where: Where) {
  return Object.entries(where).every(([key, value]) => (row as Where)[key] === value);
}

export class FakePrisma {
  users: UserRow[] = [];
  tokens: TokenRow[] = [];
  $queryRaw = jest.fn().mockResolvedValue([{ '?column?': 1 }]);

  user = {
    create: async ({ data }: { data: { nickname: string; passwordHash: string } }) => {
      if (this.users.some((u) => u.nickname === data.nickname)) {
        throw Object.assign(new Error('unique'), { code: 'P2002' });
      }
      const row: UserRow = { id: randomUUID(), createdAt: new Date(), ...data };
      this.users.push(row);
      return { id: row.id, nickname: row.nickname };
    },
    findUnique: async ({ where }: { where: Where }) =>
      this.users.find((u) => matches(u, where)) ?? null,
  };

  refreshToken = {
    create: async ({ data }: { data: Omit<TokenRow, 'id' | 'createdAt' | 'revokedAt'> }) => {
      const row: TokenRow = { id: randomUUID(), createdAt: new Date(), revokedAt: null, ...data };
      this.tokens.push(row);
      return row;
    },
    findUnique: async ({ where }: { where: Where }) => {
      const row = this.tokens.find((t) => matches(t, where));
      if (!row) {
        return null;
      }
      const user = this.users.find((u) => u.id === row.userId)!;
      return { ...row, user: { id: user.id, nickname: user.nickname } };
    },
    updateMany: async ({ where, data }: { where: Where; data: Partial<TokenRow> }) => {
      const rows = this.tokens.filter((t) => matches(t, where));
      rows.forEach((row) => Object.assign(row, data));
      return { count: rows.length };
    },
  };
}
