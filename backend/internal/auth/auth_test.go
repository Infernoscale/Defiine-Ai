package auth

import (
	"testing"
	"time"
)

func TestPasswordHashingAndVerification(t *testing.T) {
	hash, err := HashPassword("DefineSecure2026!")
	if err != nil {
		t.Fatalf("HashPassword failed: %v", err)
	}
	if !VerifyPassword("DefineSecure2026!", hash) {
		t.Fatalf("expected password verification to succeed")
	}
	if VerifyPassword("WrongPassword123", hash) {
		t.Fatalf("expected wrong password to fail verification")
	}
	if _, err := HashPassword("short"); err == nil {
		t.Fatalf("expected short password error")
	}
}

func TestTokenSignAndVerify(t *testing.T) {
	secret := "test-secret-0123456789abcdef0123456789abcdef"
	now := time.Now().UTC()
	claims := TokenClaims{
		SessionID: "sess-123",
		UserID:    "usr-456",
		Role:      "recruiter",
		ExpiresAt: now.Add(time.Hour).Unix(),
	}

	tok, err := SignToken(claims, secret)
	if err != nil {
		t.Fatalf("SignToken failed: %v", err)
	}

	got, err := VerifyToken(tok, secret, now)
	if err != nil {
		t.Fatalf("VerifyToken failed: %v", err)
	}
	if got.SessionID != claims.SessionID || got.UserID != claims.UserID || got.Role != claims.Role {
		t.Fatalf("claims mismatch: got %+v want %+v", got, claims)
	}

	if _, err := VerifyToken(tok, "wrong-secret", now); err == nil {
		t.Fatalf("expected verification to fail with wrong secret")
	}

	if _, err := VerifyToken(tok, secret, now.Add(2*time.Hour)); err != ErrExpiredToken {
		t.Fatalf("expected ErrExpiredToken, got %v", err)
	}
}
