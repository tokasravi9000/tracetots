export type PutOptions = { contentType: string; cacheControl?: string };
export type SignedUrlOptions = {
  /** Seconds the link stays valid. */
  expiresIn?: number;
  /** When set, the browser downloads the file under this name instead of showing it. */
  downloadName?: string;
};

export interface StorageDriver {
  put(key: string, body: Uint8Array, options: PutOptions): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
  signedUrl(key: string, options?: SignedUrlOptions): Promise<string>;
}
