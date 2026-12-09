const retryDelaysMs = [250, 500, 1000, 2000];

function isTransientDnsError(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "ENOTFOUND" || code === "EAI_AGAIN";
}

export async function retryDnsLookup<T>(
  operation: () => Promise<T>,
  onRetry: (attempt: number, total: number) => void,
  delaysMs: readonly number[] = retryDelaysMs,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isTransientDnsError(error) || attempt >= delaysMs.length) throw error;
      onRetry(attempt + 1, delaysMs.length + 1);
      await new Promise<void>(resolve => setTimeout(resolve, delaysMs[attempt]));
    }
  }
}
