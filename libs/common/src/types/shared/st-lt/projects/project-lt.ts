export type ProjectLt = {
  gitUrl: string;
  defaultBranch: string;
  isAutoPullEnabled?: boolean;
  publicKey: string;
  privateKey: string;
  publicKeyEncrypted: string;
  privateKeyEncrypted: string;
  passPhrase: string;
};
