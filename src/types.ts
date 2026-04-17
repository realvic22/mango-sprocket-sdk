export type StacksNetwork = 'mainnet' | 'testnet' | 'devnet';

export interface DailyCheckinSDKConfig {
  contractAddress: string;
  contractName: string;
  network?: StacksNetwork;
  apiBaseUrl?: string;
  defaultSender?: string;
  fetchFn?: typeof fetch;
}

export interface ContractCallPayload {
  contract: `${string}.${string}`;
  functionName: string;
  functionArgs: string[];
  network: StacksNetwork;
  postConditionMode: 'deny' | 'allow';
  sponsored: boolean;
}

export interface Challenge {
  id: bigint;
  creator: string;
  title: string;
  startBurnHeight: bigint;
  endBurnHeight: bigint;
  participants: bigint;
  active: boolean;
}

export interface ProfileStats {
  currentStreak: bigint;
  bestStreak: bigint;
  totalCheckins: bigint;
  lastCheckinBurnHeight: bigint;
  freezePasses: bigint;
}

export interface GlobalStats {
  totalUsers: bigint;
  totalCheckins: bigint;
  totalChallenges: bigint;
  totalGroups: bigint;
}
