import { supaServerClient } from "../../supa-server-client";

/**
 * Where paid download files live. Today: the private Supabase bucket
 * `product-files`. Kept behind this interface so the files can move to
 * Cloudflare R2, Backblaze B2 or a paid Supabase plan without touching the
 * download code (see /mnt/project-files/digital-products/file-storage-alternatives.md).
 */
export interface FileStorage {
  /** A short-lived link that downloads the file under the given name */
  signedDownloadUrl(path: string, downloadName: string, seconds: number): Promise<string>;
}

export const PRODUCT_FILES_BUCKET = "product-files";

const supabaseStorage: FileStorage = {
  async signedDownloadUrl(path, downloadName, seconds) {
    if (!supaServerClient) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
    const { data, error } = await supaServerClient.storage
      .from(PRODUCT_FILES_BUCKET)
      .createSignedUrl(path, seconds, { download: downloadName });
    if (error || !data?.signedUrl) throw new Error(`Signed URL failed: ${error?.message ?? "no URL"}`);
    return data.signedUrl;
  },
};

export const fileStorage: FileStorage = supabaseStorage;
