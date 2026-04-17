import { request } from '@stacks/connect';
import { DailyCheckinSDK } from '../src';

async function main() {
  const sdk = new DailyCheckinSDK({
    contractAddress: process.env.CONTRACT_ADDRESS ?? 'SP2V3QE7H5D09N108CJ4QPS281Z3XAZVD87R8FJ27',
    contractName: process.env.CONTRACT_NAME ?? 'daily-streaks',
    network: (process.env.STACKS_NETWORK as 'mainnet' | 'testnet' | 'devnet') ?? 'testnet',
    apiBaseUrl: process.env.STACKS_API_BASE,
  });

  const checkinPayload = sdk.buildCheckIn('checking in from sdk example');
  await sdk.requestContractCall(request, checkinPayload);

  const challengePayload = sdk.buildSubmitChallengeCheckin(1, 'challenge check-in from sdk');
  await sdk.requestContractCall(request, challengePayload);

  const stats = await sdk.getGlobalStats();
  console.log('Total users after tx flow:', stats.totalUsers.toString());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
