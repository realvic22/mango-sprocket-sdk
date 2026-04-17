import {
  Cl,
  cvToHex,
  cvToJSON,
  hexToCV,
  principalCV,
  stringUtf8CV,
  uintCV,
  type ClarityValue,
} from '@stacks/transactions';
import {
  asBigInt,
  asBool,
  asString,
  expectOptionalSome,
  expectTuple,
  isOptionalNone,
  unwrapReadOnlyResponse,
} from './parsers';
import {
  DailyCheckinConfigError,
  DailyCheckinRequestError,
  DailyCheckinResponseError,
} from './errors';
import type {
  Challenge,
  ContractCallPayload,
  DailyCheckinSDKConfig,
  GlobalStats,
  ProfileStats,
  StacksNetwork,
} from './types';

const DEFAULT_API_BASE_BY_NETWORK: Record<StacksNetwork, string> = {
  mainnet: 'https://api.hiro.so',
  testnet: 'https://api.testnet.hiro.so',
  devnet: 'http://localhost:3999',
};

type ConnectRequest = (
  method: 'stx_callContract',
  params: {
    contract: `${string}.${string}`;
    functionName: string;
    functionArgs: string[];
    network: StacksNetwork;
    postConditionMode: 'deny' | 'allow';
    sponsored: boolean;
  },
) => Promise<unknown>;

export class DailyCheckinSDK {
  private readonly contractAddress: string;
  private readonly contractName: string;
  private readonly network: StacksNetwork;
  private readonly apiBaseUrl: string;
  private readonly defaultSender: string | undefined;
  private readonly fetchFn: typeof fetch;

  constructor(config: DailyCheckinSDKConfig) {
    if (!config.contractAddress || !config.contractName) {
      throw new DailyCheckinConfigError('contractAddress and contractName are required');
    }

    if (!/^[A-Z0-9]+$/i.test(config.contractAddress)) {
      throw new DailyCheckinConfigError('contractAddress has invalid format');
    }

    this.contractAddress = config.contractAddress;
    this.contractName = config.contractName;
    this.network = config.network ?? 'mainnet';
    this.apiBaseUrl = (config.apiBaseUrl ?? DEFAULT_API_BASE_BY_NETWORK[this.network]).replace(/\/$/, '');
    this.defaultSender = config.defaultSender;
    this.fetchFn = config.fetchFn ?? fetch;
  }

  getContractId(): `${string}.${string}` {
    return `${this.contractAddress}.${this.contractName}`;
  }

  buildCheckIn(note?: string): ContractCallPayload {
    return this.buildPayload('check-in-with-note', [note ? Cl.some(stringUtf8CV(note)) : Cl.none()]);
  }

  buildUseFreezePass(): ContractCallPayload {
    return this.buildPayload('use-freeze-pass', []);
  }

  buildCreateChallenge(title: string, startBurnHeight: bigint | number, endBurnHeight: bigint | number): ContractCallPayload {
    return this.buildPayload('create-challenge', [
      stringUtf8CV(title),
      uintCV(startBurnHeight),
      uintCV(endBurnHeight),
    ]);
  }

  buildJoinChallenge(challengeId: bigint | number): ContractCallPayload {
    return this.buildPayload('join-challenge', [uintCV(challengeId)]);
  }

  buildSubmitChallengeCheckin(challengeId: bigint | number, note?: string): ContractCallPayload {
    return this.buildPayload('submit-challenge-checkin', [
      uintCV(challengeId),
      note ? Cl.some(stringUtf8CV(note)) : Cl.none(),
    ]);
  }

  buildAddFriend(friendPrincipal: string): ContractCallPayload {
    return this.buildPayload('add-friend', [principalCV(friendPrincipal)]);
  }

  buildCreateGroup(name: string, maxMembers: bigint | number): ContractCallPayload {
    return this.buildPayload('create-group', [stringUtf8CV(name), uintCV(maxMembers)]);
  }

  buildJoinGroup(groupId: bigint | number): ContractCallPayload {
    return this.buildPayload('join-group', [uintCV(groupId)]);
  }

  async requestContractCall(request: ConnectRequest, payload: ContractCallPayload): Promise<unknown> {
    return request('stx_callContract', {
      contract: payload.contract,
      functionName: payload.functionName,
      functionArgs: payload.functionArgs,
      network: payload.network,
      postConditionMode: payload.postConditionMode,
      sponsored: payload.sponsored,
    });
  }

  async getGlobalStats(sender?: string): Promise<GlobalStats> {
    const raw = await this.callReadOnly('get-global-stats', [], sender);
    const tuple = expectTuple(raw);

    return {
      totalUsers: asBigInt(tuple['total-users']?.value, 'total-users'),
      totalCheckins: asBigInt(tuple['total-checkins']?.value, 'total-checkins'),
      totalChallenges: asBigInt(tuple['total-challenges']?.value, 'total-challenges'),
      totalGroups: asBigInt(tuple['total-groups']?.value, 'total-groups'),
    };
  }

  async getProfile(principal: string, sender?: string): Promise<ProfileStats> {
    const raw = await this.callReadOnly('get-profile', [principalCV(principal)], sender);
    const tuple = expectTuple(raw);

    return {
      currentStreak: asBigInt(tuple['current-streak']?.value, 'current-streak'),
      bestStreak: asBigInt(tuple['best-streak']?.value, 'best-streak'),
      totalCheckins: asBigInt(tuple['total-checkins']?.value, 'total-checkins'),
      lastCheckinBurnHeight: asBigInt(tuple['last-checkin-burn-height']?.value, 'last-checkin-burn-height'),
      freezePasses: asBigInt(tuple['freeze-passes']?.value, 'freeze-passes'),
    };
  }

  async getLatestNote(principal: string, sender?: string): Promise<string | null> {
    const raw = await this.callReadOnly('get-latest-note', [principalCV(principal)], sender);
    if (isOptionalNone(raw)) return null;

    const some = expectOptionalSome(raw);
    return asString(some.value, 'latest-note');
  }

  async getChallenge(challengeId: bigint | number, sender?: string): Promise<Challenge | null> {
    const raw = await this.callReadOnly('get-challenge', [uintCV(challengeId)], sender);
    if (isOptionalNone(raw)) return null;

    const some = expectOptionalSome(raw);
    const tuple = expectTuple(some);

    return {
      id: asBigInt(tuple.id?.value, 'id'),
      creator: asString(tuple.creator?.value, 'creator'),
      title: asString(tuple.title?.value, 'title'),
      startBurnHeight: asBigInt(tuple['start-burn-height']?.value, 'start-burn-height'),
      endBurnHeight: asBigInt(tuple['end-burn-height']?.value, 'end-burn-height'),
      participants: asBigInt(tuple.participants?.value, 'participants'),
      active: asBool(tuple.active?.value, 'active'),
    };
  }

  private buildPayload(functionName: string, args: ClarityValue[]): ContractCallPayload {
    return {
      contract: this.getContractId(),
      functionName,
      functionArgs: args.map((arg) => cvToHex(arg)),
      network: this.network,
      postConditionMode: 'deny',
      sponsored: false,
    };
  }

  private async callReadOnly(functionName: string, args: ClarityValue[], sender?: string): Promise<unknown> {
    const response = await this.fetchFn(
      `${this.apiBaseUrl}/v2/contracts/call-read/${this.contractAddress}/${this.contractName}/${functionName}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: sender ?? this.defaultSender ?? this.contractAddress,
          arguments: args.map((arg) => cvToHex(arg)),
        }),
      },
    );

    if (!response.ok) {
      throw new DailyCheckinRequestError(`Read-only request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      okay?: boolean;
      result?: string;
      cause?: string;
    };

    if (!payload.okay || !payload.result) {
      throw new DailyCheckinResponseError(payload.cause ?? 'Read-only endpoint returned invalid response');
    }

    const clarityValue = hexToCV(payload.result);
    const parsed = cvToJSON(clarityValue);
    return unwrapReadOnlyResponse(parsed);
  }
}
