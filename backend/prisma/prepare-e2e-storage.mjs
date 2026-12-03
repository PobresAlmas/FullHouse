import { CreateBucketCommand, HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";

/* global process, URL, console */

process.loadEnvFile(new URL("../e2e.env", import.meta.url));

const client = new S3Client({
    endpoint: process.env.MINIO_ENDPOINT,
    region: process.env.MINIO_REGION,
    credentials: {
        accessKeyId: process.env.MINIO_ACCESS_KEY,
        secretAccessKey: process.env.MINIO_SECRET_KEY,
    },
    forcePathStyle: true,
});
const bucket = process.env.MINIO_BUCKET;

try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
} catch (error) {
    if (error?.$metadata?.httpStatusCode !== 404 && error?.name !== "NoSuchBucket") throw error;
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
}

console.log(`Bucket E2E ${bucket} pronto.`);
