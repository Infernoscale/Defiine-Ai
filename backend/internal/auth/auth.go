package auth

import (
	"crypto/hmac"
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
)

const (
	pbkdf2Iterations = 100000
	pbkdf2KeyLen     = 32
	saltLen          = 16
	TokenTTL         = 24 * time.Hour
)

var (
	ErrInvalidToken = errors.New("invalid or malformed token")
	ErrExpiredToken = errors.New("token expired")
)

// TokenClaims represents the signed payload embedded in Define.ai bearer tokens.
type TokenClaims struct {
	SessionID string `json:"sid"`
	UserID    string `json:"uid"`
	Role      string `json:"role"`
	ExpiresAt int64  `json:"exp"`
}

// HashPassword hashes a plaintext password with PBKDF2-SHA256 (100,000 iterations, 16-byte random salt).
func HashPassword(password string) (string, error) {
	if len(password) < 8 {
		return "", errors.New("password must be at least 8 characters")
	}
	salt := make([]byte, saltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("generate salt: %w", err)
	}
	dk, err := pbkdf2.Key(sha256.New, password, salt, pbkdf2Iterations, pbkdf2KeyLen)
	if err != nil {
		return "", fmt.Errorf("derive key: %w", err)
	}
	return fmt.Sprintf("pbkdf2_sha256$%d$%s$%s",
		pbkdf2Iterations,
		hex.EncodeToString(salt),
		hex.EncodeToString(dk),
	), nil
}

// VerifyPassword verifies a plaintext password against a stored PBKDF2-SHA256 hash using constant-time comparison.
func VerifyPassword(password, encodedHash string) bool {
	parts := strings.Split(encodedHash, "$")
	if len(parts) != 4 || parts[0] != "pbkdf2_sha256" {
		return false
	}
	iters, err := strconv.Atoi(parts[1])
	if err != nil || iters <= 0 {
		return false
	}
	salt, err := hex.DecodeString(parts[2])
	if err != nil || len(salt) == 0 {
		return false
	}
	expectedKey, err := hex.DecodeString(parts[3])
	if err != nil || len(expectedKey) == 0 {
		return false
	}
	derivedKey, err := pbkdf2.Key(sha256.New, password, salt, iters, len(expectedKey))
	if err != nil {
		return false
	}
	return subtle.ConstantTimeCompare(derivedKey, expectedKey) == 1
}

// GenerateSecret generates a random 32-byte hex secret for HMAC token signing.
func GenerateSecret() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

// GenerateRandomID generates a prefixed URL-safe random identifier.
func GenerateRandomID(prefix string) string {
	buf := make([]byte, 8)
	if _, err := rand.Read(buf); err != nil {
		return fmt.Sprintf("%s-%d", prefix, time.Now().UnixNano())
	}
	return fmt.Sprintf("%s-%s", prefix, hex.EncodeToString(buf))
}

// SignToken signs TokenClaims as <base64url(payload)>.<base64url(hmacSha256)>.
func SignToken(claims TokenClaims, secret string) (string, error) {
	if secret == "" {
		return "", errors.New("auth secret cannot be empty")
	}
	payloadBytes, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}
	encodedPayload := base64.RawURLEncoding.EncodeToString(payloadBytes)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(encodedPayload))
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	return encodedPayload + "." + sig, nil
}

// VerifyToken verifies an HMAC-SHA256 signed bearer token and checks its expiration.
func VerifyToken(token, secret string, now time.Time) (TokenClaims, error) {
	var claims TokenClaims
	if token == "" || secret == "" {
		return claims, ErrInvalidToken
	}
	parts := strings.Split(token, ".")
	if len(parts) != 2 {
		return claims, ErrInvalidToken
	}
	encodedPayload, encodedSig := parts[0], parts[1]

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(encodedPayload))
	expectedSig := mac.Sum(nil)

	providedSig, err := base64.RawURLEncoding.DecodeString(encodedSig)
	if err != nil || !hmac.Equal(expectedSig, providedSig) {
		return claims, ErrInvalidToken
	}

	payloadBytes, err := base64.RawURLEncoding.DecodeString(encodedPayload)
	if err != nil {
		return claims, ErrInvalidToken
	}
	if err := json.Unmarshal(payloadBytes, &claims); err != nil {
		return claims, ErrInvalidToken
	}
	if claims.SessionID == "" || claims.UserID == "" || claims.ExpiresAt <= 0 {
		return claims, ErrInvalidToken
	}
	if now.Unix() > claims.ExpiresAt {
		return claims, ErrExpiredToken
	}
	return claims, nil
}
