/**
 * Test file for story/error-handler-missing rule
 * This file should trigger an error because Story SDK calls are not wrapped in try/catch
 */

import { StoryClient } from '@story-protocol/core-sdk';

async function testWithoutErrorHandling() {
  const client = new StoryClient({});

  // This should trigger an error - no try/catch around SDK call
  const result = await client.ipAsset.register({
    nftContract: "0x1234567890123456789012345678901234567890",
    tokenId: "1"
  });

  return result;
}

export { testWithoutErrorHandling };
