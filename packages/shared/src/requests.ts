export interface RequestArgs {
  params: Readonly<Record<string, string>>;
  signal: AbortSignal;
}

export interface MutationArgs<Input> extends RequestArgs {
  input: Input;
}

export interface RequestResult<T> {
  data: T | null;
  error: string;
}
