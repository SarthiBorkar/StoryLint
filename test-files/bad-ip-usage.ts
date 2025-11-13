/**
 * Test file for story/ip-asset-registered rule
 * This file should trigger an error because license.attach() is called without IP registration
 */

import { StoryClient } from '@story-protocol/core-sdk';

async function registerIP() {
  const client = new StoryClient({});

  // This should trigger an error - no IP registration before license attach
  const result = await client.license.attach({
    ipId: "0x123",
    licenseTermIds: ["0x456"]
  });

  return result;
}

export { registerIP };
