export interface StoredConfig {
  apiKey: string;
  organizationName: string;
}

export interface Connection {
  url: string;
  apiKey: string;
  fromEnv: boolean;
}
