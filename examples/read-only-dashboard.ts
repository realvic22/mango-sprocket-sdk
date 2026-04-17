import { DailyCheckinSDK } from '../src';

async function main() {
  const sdk = new DailyCheckinSDK({
    contractAddress: process.env.CONTRACT_ADDRESS ?? 'SP2V3QE7H5D09N108CJ4QPS281Z3XAZVD87R8FJ27',
    contractName: process.env.CONTRACT_NAME ?? 'daily-streaks',
    network: (process.env.STACKS_NETWORK as 'mainnet' | 'testnet' | 'devnet') ?? 'mainnet',
    apiBaseUrl: process.env.STACKS_API_BASE,
    defaultSender: process.env.DEFAULT_SENDER,
  });

  const principal = process.env.PRINCIPAL;
  if (!principal) {
    throw new Error('Set PRINCIPAL in your environment to read profile data.');
  }

  const [globalStats, profile, latestNote] = await Promise.all([
    sdk.getGlobalStats(),
    sdk.getProfile(principal),
    sdk.getLatestNote(principal),
  ]);

  console.log('Global stats:', {
    totalUsers: globalStats.totalUsers.toString(),
    totalCheckins: globalStats.totalCheckins.toString(),
    totalChallenges: globalStats.totalChallenges.toString(),
    totalGroups: globalStats.totalGroups.toString(),
  });

  console.log('Profile:', {
    currentStreak: profile.currentStreak.toString(),
    bestStreak: profile.bestStreak.toString(),
    totalCheckins: profile.totalCheckins.toString(),
    freezePasses: profile.freezePasses.toString(),
    lastCheckinBurnHeight: profile.lastCheckinBurnHeight.toString(),
    latestNote,
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
