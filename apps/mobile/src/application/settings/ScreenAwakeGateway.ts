export interface ScreenAwakeGateway {
  setEnabled(enabled: boolean): Promise<void>;
}

export class NoopScreenAwakeGateway implements ScreenAwakeGateway {
  async setEnabled(): Promise<void> {}
}
