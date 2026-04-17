export class DailyCheckinSDKError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DailyCheckinSDKError';
  }
}

export class DailyCheckinConfigError extends DailyCheckinSDKError {
  constructor(message: string) {
    super(message);
    this.name = 'DailyCheckinConfigError';
  }
}

export class DailyCheckinRequestError extends DailyCheckinSDKError {
  constructor(message: string) {
    super(message);
    this.name = 'DailyCheckinRequestError';
  }
}

export class DailyCheckinResponseError extends DailyCheckinSDKError {
  constructor(message: string) {
    super(message);
    this.name = 'DailyCheckinResponseError';
  }
}
