package cl.golearnme.service;

import cl.golearnme.api.ApiException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

/** Genera URLs firmadas para que el navegador suba la foto de perfil directo a Amazon S3. */
public class AvatarService {

    private static final Map<String, String> EXT = Map.of(
            "image/jpeg", "jpg", "image/png", "png", "image/webp", "webp");

    private final String bucket = System.getenv().getOrDefault("AVATARS_BUCKET", "");
    private final S3Presigner presigner = S3Presigner.create();

    public Map<String, Object> uploadUrl(String userId, String contentType) {
        if (bucket.isBlank()) throw new ApiException(503, "avatar_error", "Subida de imágenes no configurada");
        String ext = EXT.get(contentType);
        if (ext == null) throw ApiException.badRequest("image_type", "Solo se aceptan imágenes JPG, PNG o WEBP");
        String key = "avatars/" + userId + "/" + UUID.randomUUID() + "." + ext;
        var presigned = presigner.presignPutObject(PutObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(5))
                .putObjectRequest(PutObjectRequest.builder().bucket(bucket).key(key).contentType(contentType).build())
                .build());
        String region = System.getenv().getOrDefault("AWS_REGION", "us-east-1");
        String publicUrl = "https://" + bucket + ".s3." + region + ".amazonaws.com/" + key;
        return Map.of("uploadUrl", presigned.url().toString(), "publicUrl", publicUrl, "contentType", contentType);
    }
}
