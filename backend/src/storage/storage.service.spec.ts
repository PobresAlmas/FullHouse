import { ConfigService } from "@nestjs/config";
import {
    GetBucketPolicyCommand,
    PutBucketPolicyCommand,
    PutObjectCommand,
} from "@aws-sdk/client-s3";
import { StorageService } from "./storage.service.js";

describe("StorageService", () => {
    const config: {
        getOrThrow: (key: string) => string;
        get: (key: string) => unknown;
    } = {
        getOrThrow: vi.fn(
            (key: string) =>
                ({
                    MINIO_ENDPOINT: "http://minio:9000",
                    MINIO_REGION: "us-east-1",
                    MINIO_ACCESS_KEY: "key",
                    MINIO_SECRET_KEY: "secret",
                    MINIO_BUCKET: "fullhouse",
                })[key] as string
        ),
        get: vi.fn(
            (key: string) =>
                ({
                    MINIO_PUBLIC_ENDPOINT: "http://localhost:9000",
                    MINIO_MANAGE_PUBLIC_POLICY: true,
                })[key] as string | boolean | undefined
        ),
    };
    let service: StorageService;
    let send: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        vi.mocked(config.getOrThrow).mockImplementation(
            (key: string) =>
                ({
                    MINIO_ENDPOINT: "http://minio:9000",
                    MINIO_REGION: "us-east-1",
                    MINIO_ACCESS_KEY: "key",
                    MINIO_SECRET_KEY: "secret",
                    MINIO_BUCKET: "fullhouse",
                })[key] as string
        );
        vi.mocked(config.get).mockImplementation(
            (key: string) =>
                ({
                    MINIO_PUBLIC_ENDPOINT: "http://localhost:9000",
                    MINIO_MANAGE_PUBLIC_POLICY: true,
                })[key]
        );
        service = new StorageService(config as ConfigService);
        send = vi.fn().mockResolvedValue({});
        (service as { s3: { send: typeof send } }).s3.send = send;
    });

    it("uploads file bytes and returns the public avatar URL", async () => {
        const file = {
            originalname: "avatar.png",
            buffer: Buffer.from("image"),
            mimetype: "image/png",
        };
        const publicUrl = await service.upload(file);
        expect(publicUrl).toMatch(
            /^http:\/\/localhost:9000\/fullhouse\/avatars\/[0-9a-f-]{36}-avatar\.png$/i
        );
        const command = send.mock.calls[0][0] as PutObjectCommand;
        expect(command.input).toMatchObject({
            Bucket: "fullhouse",
            Key: expect.stringMatching(/^avatars\/[0-9a-f-]{36}-avatar\.png$/i),
            Body: file.buffer,
            ContentType: file.mimetype,
        });
        expect(publicUrl.endsWith(command.input.Key as string)).toBe(true);
    });

    it("propagates object storage errors", async () => {
        send.mockRejectedValue(new Error("minio unavailable"));
        await expect(
            service.upload({
                originalname: "a.png",
                buffer: Buffer.from("x"),
                mimetype: "image/png",
            })
        ).rejects.toThrow("minio unavailable");
    });

    it("supports public S3-compatible storage without bucket policy APIs", async () => {
        vi.mocked(config.get).mockImplementation(
            (key: string) =>
                (
                    ({
                        MINIO_PUBLIC_URL_PREFIX: "https://images.example.com",
                        MINIO_MANAGE_PUBLIC_POLICY: "false",
                    }) as Record<string, string | boolean>
                )[key]
        );

        const url = await service.upload(
            {
                originalname: "avatar.png",
                buffer: Buffer.from("image"),
                mimetype: "image/png",
            },
            "avatars"
        );

        expect(url).toMatch(
            /^https:\/\/images\.example\.com\/avatars\/[0-9a-f-]{36}-avatar\.png$/i
        );
        expect(send).toHaveBeenCalledTimes(1);
        expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    });

    it("skips bucket policy APIs by default for Supabase S3 endpoints", async () => {
        vi.mocked(config.getOrThrow).mockImplementation(
            (key: string) =>
                ({
                    MINIO_ENDPOINT: "https://project-ref.storage.supabase.co/storage/v1/s3",
                    MINIO_REGION: "us-east-1",
                    MINIO_ACCESS_KEY: "key",
                    MINIO_SECRET_KEY: "secret",
                    MINIO_BUCKET: "fullhouse",
                })[key] as string
        );
        vi.mocked(config.get).mockImplementation(
            (key: string) =>
                ({
                    MINIO_PUBLIC_URL_PREFIX:
                        "https://project-ref.supabase.co/storage/v1/object/public/fullhouse",
                    MINIO_MANAGE_PUBLIC_POLICY: true,
                })[key]
        );
        service = new StorageService(config as ConfigService);
        (service as { s3: { send: typeof send } }).s3.send = send;

        const url = await service.upload({
            originalname: "avatar.png",
            buffer: Buffer.from("image"),
            mimetype: "image/png",
        });

        expect(url).toMatch(
            /^https:\/\/project-ref\.supabase\.co\/storage\/v1\/object\/public\/fullhouse\/avatars\/[0-9a-f-]{36}-avatar\.png$/i
        );
        expect(send).toHaveBeenCalledTimes(1);
        expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    });

    it("grants read access to listing photos and retains the existing bucket policy", async () => {
        const avatarStatement = {
            Sid: "FullHousePublicAvatarRead",
            Effect: "Allow",
            Principal: "*",
            Action: ["s3:GetObject"],
            Resource: ["arn:aws:s3:::fullhouse/avatars/*"],
        };
        send.mockImplementation(async (command: unknown) =>
            command instanceof GetBucketPolicyCommand
                ? {
                      Policy: JSON.stringify({
                          Version: "2012-10-17",
                          Statement: [avatarStatement],
                      }),
                  }
                : {}
        );
        const file = {
            originalname: "quarto.png",
            buffer: Buffer.from("x"),
            mimetype: "image/png",
        };

        const url = await service.upload(file, "room-listings");
        expect(url).toMatch(/\/room-listings\/[0-9a-f-]{36}-quarto\.png$/i);
        const policyUpdate = send.mock.calls.find(
            ([command]) => command instanceof PutBucketPolicyCommand
        )?.[0] as PutBucketPolicyCommand;
        expect(JSON.parse(policyUpdate.input.Policy as string).Statement).toEqual([
            avatarStatement,
            {
                ...avatarStatement,
                Sid: "FullHousePublicRoomListingRead",
                Resource: ["arn:aws:s3:::fullhouse/room-listings/*"],
            },
        ]);

        send.mockClear();
        await service.upload(file, "expense-proofs");
        expect(send).toHaveBeenCalledTimes(1);
        expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    });
});
