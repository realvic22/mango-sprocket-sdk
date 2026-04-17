import { describe, expect, it } from 'vitest';
import { Cl, cvToHex } from '@stacks/transactions';
import { DailyCheckinSDK } from '../src';

describe('DailyCheckinSDK', () => {
  const DEPLOYED = 'SP2V3QE7H5D09N108CJ4QPS281Z3XAZVD87R8FJ27';

  it('builds check-in call payload', () => {
    const sdk = new DailyCheckinSDK({
      contractAddress: DEPLOYED,
      contractName: 'daily-streaks',
      network: 'mainnet',
    });

    const payload = sdk.buildCheckIn('hello');

    expect(payload.contract).toBe('SP2V3QE7H5D09N108CJ4QPS281Z3XAZVD87R8FJ27.daily-streaks');
    expect(payload.functionName).toBe('check-in-with-note');
    expect(payload.functionArgs).toHaveLength(1);
    expect(payload.functionArgs[0]?.startsWith('0x')).toBe(true);
    expect(payload.network).toBe('mainnet');
  });

  it('reads and parses global stats', async () => {
    const resultHex = cvToHex(
      Cl.ok(
        Cl.tuple({
          'total-users': Cl.uint(7),
          'total-checkins': Cl.uint(22),
          'total-challenges': Cl.uint(3),
          'total-groups': Cl.uint(2),
        }),
      ),
    );

    const sdk = new DailyCheckinSDK({
      contractAddress: DEPLOYED,
      contractName: 'daily-streaks',
      network: 'mainnet',
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            okay: true,
            result: resultHex,
          }),
          { status: 200 },
        ),
    });

    const stats = await sdk.getGlobalStats();

    expect(stats.totalUsers).toBe(7n);
    expect(stats.totalCheckins).toBe(22n);
    expect(stats.totalChallenges).toBe(3n);
    expect(stats.totalGroups).toBe(2n);
  });

  it('returns null when challenge does not exist', async () => {
    const resultHex = cvToHex(Cl.ok(Cl.none()));

    const sdk = new DailyCheckinSDK({
      contractAddress: DEPLOYED,
      contractName: 'daily-streaks',
      network: 'mainnet',
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            okay: true,
            result: resultHex,
          }),
          { status: 200 },
        ),
    });

    const challenge = await sdk.getChallenge(99n);
    expect(challenge).toBeNull();
  });
});
