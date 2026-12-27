const sampleReply =
  "This is a sample reply, so nothing was sent anywhere. Connect your model in `assistant.ts`: `reply` gets the question and yields the answer a piece at a time, and the chat streams it as it comes.";

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Answers a question a piece at a time. Replace the sample with a call to your own server, which
 * keeps your model's key, and stop it with `signal` when the person presses Stop.
 */
export async function* reply(_question: string, signal: AbortSignal): AsyncGenerator<string> {
  await pause(400);
  for (const word of sampleReply.split(/(?<=\s)/)) {
    if (signal.aborted) return;
    yield word;
    await pause(25);
  }
}
