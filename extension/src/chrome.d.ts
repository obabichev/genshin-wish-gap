/** The few extension APIs this extension uses (instead of pulling in @types/chrome). */
declare namespace chrome {
  namespace runtime {
    const lastError: { message?: string } | undefined;
    function getURL(path: string): string;
    function sendMessage(message: unknown, callback: (response: unknown) => void): void;
    const onMessage: {
      addListener(callback: (message: unknown, sender: unknown, sendResponse: (response: unknown) => void) => boolean): void;
    };
  }
  namespace storage {
    namespace local {
      function get(keys: string[]): Promise<Record<string, unknown>>;
      function set(items: Record<string, unknown>): Promise<void>;
    }
  }
}
