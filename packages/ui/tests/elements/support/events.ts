/**
 * Resolve with the event when `eventName` fires on `target`; reject after
 * `timeout` ms so a missed event fails the test loudly (never silently passes).
 * The timer starts before the action that fires the event, so it also counts
 * that action's own latency: a first Playwright click in WebKit on a cold CI
 * runner takes over a second.
 */
export function waitForEvent(
  target: EventTarget,
  eventName: string,
  timeout = 5000,
): Promise<Event> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for "${eventName}" event`)),
      timeout,
    );
    target.addEventListener(
      eventName,
      (e) => {
        clearTimeout(timer);
        resolve(e);
      },
      { once: true },
    );
  });
}
