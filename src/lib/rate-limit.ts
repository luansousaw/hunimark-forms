// Limite de tentativas (usado no login do painel): 5 erros por IP em 15 minutos.
export const MAX_WRONG = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export interface AttemptStore {
  countAttempts(key: string, since: Date): Promise<number>;
  recordAttempt(keys: string[]): Promise<void>;
}
