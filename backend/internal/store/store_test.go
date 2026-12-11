package store

import (
	"path/filepath"
	"testing"
)

func TestStoreSeedAndAtomicPersistence(t *testing.T) {
	dataFile := filepath.Join(t.TempDir(), "store.json")
	st, err := New(dataFile, "")
	if err != nil {
		t.Fatalf("New store failed: %v", err)
	}

	tpls, cands, reqs, _ := st.GetDashboard()
	if len(tpls) != 4 {
		t.Fatalf("expected 4 seed templates, got %d", len(tpls))
	}
	if len(cands) != 7 {
		t.Fatalf("expected 7 seed candidates, got %d", len(cands))
	}
	if len(reqs) != 4 {
		t.Fatalf("expected 4 requisitions, got %d", len(reqs))
	}

	token, user, err := st.RegisterUser("Alex Rivera", "alex@define.ai", "Password123!", "candidate", "")
	if err != nil {
		t.Fatalf("RegisterUser failed: %v", err)
	}
	if token == "" || user.Role != "candidate" {
		t.Fatalf("unexpected register result: token=%q user=%+v", token, user)
	}

	// Re-open store from disk to verify atomic persistence
	st2, err := New(dataFile, "")
	if err != nil {
		t.Fatalf("Re-open store failed: %v", err)
	}
	loginTok, loginUser, err := st2.LoginUser("alex@define.ai", "Password123!")
	if err != nil {
		t.Fatalf("LoginUser after reload failed: %v", err)
	}
	if loginTok == "" || loginUser.ID != user.ID {
		t.Fatalf("reloaded user mismatch: got %+v want %+v", loginUser, user)
	}
}
