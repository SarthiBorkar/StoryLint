/**
 * Test file for story/no-hardcoded-addresses rule
 * This file should trigger an error because it contains hardcoded Ethereum addresses
 */

import { StoryClient } from '@story-protocol/core-sdk';

// This should trigger an error - hardcoded address
const nftAddress = "0x1234567890123456789012345678901234567890";

async function testHardcodedAddress() {
  const client = new StoryClient({});

  try {
    // Another hardcoded address
    const result = await client.ipAsset.register({
      nftContract: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      tokenId: "1"
    });

    return result;
  } catch (error) {
    console.error(error);
  }
}

export { testHardcodedAddress, nftAddress };
