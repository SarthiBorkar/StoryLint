/**
 * Test file for story/rpc-url-validated rule
 * This file should trigger an error because StoryClient is not configured with transport
 */

import { StoryClient } from '@story-protocol/core-sdk';

async function testMissingRpcConfig() {
  // This should trigger an error - no transport configured
  const client = new StoryClient({});

  try {
    const result = await client.ipAsset.register({
      nftContract: process.env.NFT_CONTRACT,
      tokenId: "1"
    });

    return result;
  } catch (error) {
    console.error(error);
  }
}

export { testMissingRpcConfig };
