export type MicrophonePermissionResult = {
  readonly granted: boolean;
  readonly canAskAgain: boolean;
};

export interface MicrophonePermissionGateway {
  request(): Promise<MicrophonePermissionResult>;
  openSettings(): Promise<void>;
}

export class InMemoryMicrophonePermissionGateway implements MicrophonePermissionGateway {
  constructor(
    private readonly result: MicrophonePermissionResult = {
      granted: true,
      canAskAgain: true,
    },
  ) {}

  async request(): Promise<MicrophonePermissionResult> {
    return this.result;
  }

  async openSettings(): Promise<void> {}
}
