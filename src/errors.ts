/** What a mini-app reads as `error.code` when a host call rejects. */
export type ErrorCode = 'permission' | 'invalid' | 'limit' | 'unsupported' | 'network' | 'timeout' | 'cancelled' | 'conflict' | 'failed';

export class HostError extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export const errorCode = (e: unknown): ErrorCode => (e instanceof HostError ? e.code : 'failed');
