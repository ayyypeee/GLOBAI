package com.csit321G5.Globai.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Creates and checks signed login tokens ("userid:expiry" + HMAC-SHA256 signature).
 * Tokens are stateless, so they keep working after the backend restarts.
 */
@Component
public class TokenService {

    private static final String ALGORITHM = "HmacSHA256";

    @Value("${app.auth.secret:globai-academiko-change-this-secret}")
    private String secret;

    @Value("${app.auth.token-hours:12}")
    private long tokenHours;

    public String issue(int userid) {
        long expires = Instant.now().plusSeconds(tokenHours * 3600).getEpochSecond();
        String payload = encode((userid + ":" + expires).getBytes(StandardCharsets.UTF_8));
        return payload + "." + encode(sign(payload));
    }

    /** Returns the user id inside a valid, unexpired token, or null when the token is not valid. */
    public Integer verify(String token) {
        if (token == null) {
            return null;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            return null;
        }
        try {
            byte[] expected = sign(parts[0]);
            byte[] actual = Base64.getUrlDecoder().decode(parts[1]);
            if (!MessageDigest.isEqual(expected, actual)) {
                return null;
            }
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] values = payload.split(":");
            if (values.length != 2 || Long.parseLong(values[1]) < Instant.now().getEpochSecond()) {
                return null;
            }
            return Integer.valueOf(values[0]);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private byte[] sign(String payload) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            return mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign the login token.", e);
        }
    }

    private String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
