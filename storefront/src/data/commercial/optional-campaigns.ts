import type { Campaigns } from './content';

// The campaign service is optional. Never put its request in the critical
// path for product availability or let an older response replace a new one.
export function optionalCampaigns(
  read: () => Promise<Campaigns>,
  publish: (content: Campaigns | null) => void,
) {
  let version = 0;
  return {
    async refresh() {
      const request = ++version;
      let content: Campaigns | null;
      try {
        content = await read();
      } catch {
        content = null;
      }
      if (request === version) publish(content);
    },
    cancel() { version++; },
  };
}
