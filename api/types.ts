export interface VercelRequest {
  method?: string;
  headers: {
    authorization?: string;
    cookie?: string;
    [name: string]: string | string[] | undefined;
  };
  body?: Record<string, unknown>;
}

export interface VercelResponse {
  status(code: number): VercelResponse;
  json(body: unknown): unknown;
  end(): unknown;
  setHeader(name: string, value: string | readonly string[]): VercelResponse;
}
