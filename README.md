# mango-sprocket-sdk

TypeScript SDK for interacting with the Daily Check-In Streaks Clarity contract on Stacks.

## Deployed Mainnet Contract

- Contract ID: `SP2V3QE7H5D09N108CJ4QPS281Z3XAZVD87R8FJ27.daily-streaks`

## Features

- Typed read-only helpers for profile, challenge, and aggregate stats
- Transaction payload builders for all core write functions
- Compatible with `@stacks/connect` request APIs
- Strict TypeScript + lint + test + build pipeline

## Installation

```bash
npm install mango-sprocket-sdk @stacks/transactions
```

## Quick Start

```ts
import { DailyCheckinSDK } from 'mango-sprocket-sdk';

const sdk = new DailyCheckinSDK({
  contractAddress: 'SP2V3QE7H5D09N108CJ4QPS281Z3XAZVD87R8FJ27',
  contractName: 'daily-streaks',
  network: 'mainnet',
  apiBaseUrl: 'https://api.hiro.so',
});

const globalStats = await sdk.getGlobalStats();
console.log(globalStats.totalUsers);

const payload = sdk.buildCheckIn('checked in from sdk');
```

## Contract Call with Stacks Connect

```ts
import { request } from '@stacks/connect';

const payload = sdk.buildCheckIn('shipping this today');
await sdk.requestContractCall(request, payload);
```

## End-to-End Examples

A write flow example (check-in + challenge submission) is available in:

- `examples/connect-flow.ts`

A read-only dashboard example (global stats + profile + latest note) is available in:

- `examples/read-only-dashboard.ts`

## API Overview

### Read-only methods

- `getGlobalStats(sender?)`
- `getProfile(principal, sender?)`
- `getLatestNote(principal, sender?)`
- `getChallenge(challengeId, sender?)`

### Transaction payload builders

- `buildCheckIn(note?)`
- `buildUseFreezePass()`
- `buildCreateChallenge(title, startBurnHeight, endBurnHeight)`
- `buildJoinChallenge(challengeId)`
- `buildSubmitChallengeCheckin(challengeId, note?)`
- `buildAddFriend(friendPrincipal)`
- `buildCreateGroup(name, maxMembers)`
- `buildJoinGroup(groupId)`

## Development

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Publish Checklist

```bash
npm run prepublishOnly
npm run pack:check
npm run publish:dry-run
```

## License

MIT
