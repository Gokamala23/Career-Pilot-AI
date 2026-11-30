import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class StorageConfigurationError extends Error {
  constructor() { super("Document storage is not configured."); this.name = "StorageConfigurationError"; }
}

function storageConfig() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) throw new StorageConfigurationError();
  return { bucket, client: new S3Client({ region: "auto", endpoint: `https://${accountId}.r2.cloudflarestorage.com`, forcePathStyle: true, credentials: { accessKeyId, secretAccessKey } }) };
}

export async function putDocument(key: string, bytes: Uint8Array, contentType: string) {
  const { bucket, client } = storageConfig();
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, ContentType: contentType }));
}

export async function deleteDocument(key: string) {
  const { bucket, client } = storageConfig();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function signDocumentDownload(key: string, fileName: string, contentType: string) {
  const { bucket, client } = storageConfig();
  const expiresIn = 60;
  const command = new GetObjectCommand({ Bucket: bucket, Key: key, ResponseContentType: contentType, ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}` });
  return { url: await getSignedUrl(client, command, { expiresIn }), expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString() };
}

export async function getDocumentBytes(key: string) {
  const { bucket, client } = storageConfig();
  const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!result.Body) throw new Error("Document content is unavailable.");
  const bytes = await result.Body.transformToByteArray();
  if (bytes.byteLength > 10 * 1024 * 1024) throw new Error("Document exceeds the supported size.");
  return new Uint8Array(bytes);
}
