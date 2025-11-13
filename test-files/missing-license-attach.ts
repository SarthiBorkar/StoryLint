/**
 * Test file for story/license-attached rule
 * This file should trigger a warning because mintLicenseTokens is called without attaching a license
 */

import { StoryClient } from '@story-protocol/core-sdk';

async function testMissingLicenseAttach() {
  const client = new StoryClient({});

  try {
    // Register IP first
    const ipId = await client.ipAsset.register({
      nftContract: process.env.NFT_CONTRACT,
      tokenId: "1"
    });

    // This should trigger a warning - minting tokens without attaching license first
    const tokens = await client.license.mintLicenseTokens({
      licenseTermsId: "0x123",
      licensorIpId: ipId,
      amount: 1
    });

    return tokens;
  } catch (error) {
    console.error(error);
  }
}

export { testMissingLicenseAttach };
