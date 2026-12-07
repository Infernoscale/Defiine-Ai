package httpapi

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"path/filepath"
	"testing"

	"defineai-backend/internal/store"
)

func newTestServer(t *testing.T, strictAuth bool) http.Handler {
	t.Helper()
	dataFile := filepath.Join(t.TempDir(), "api-store.json")
	st, err := store.New(dataFile, "test-secret-key")
	if err != nil {
		t.Fatalf("store.New failed: %v", err)
	}
	return NewServer(st, Config{StrictAuth: strictAuth}).Handler()
}

func doJSON(t *testing.T, h http.Handler, method, path, token string, body any) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode body: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestAuthAndRoleEnforcement(t *testing.T) {
	h := newTestServer(t, false)

	// Health
	res := doJSON(t, h, http.MethodGet, "/api/health", "", nil)
	if res.Code != http.StatusOK {
		t.Fatalf("health status = %d", res.Code)
	}

	// Register Candidate
	res = doJSON(t, h, http.MethodPost, "/api/auth/register", "", map[string]any{
		"name":     "Samira Patel",
		"email":    "samira@example.com",
		"password": "StrongPassword1!",
		"role":     "candidate",
	})
	if res.Code != http.StatusCreated {
		t.Fatalf("register status = %d body=%s", res.Code, res.Body.String())
	}
	var regResp struct {
		Token string `json:"token"`
		User  struct {
			ID   string `json:"id"`
			Role string `json:"role"`
		} `json:"user"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &regResp)
	if regResp.Token == "" || regResp.User.Role != "candidate" {
		t.Fatalf("unexpected register response: %s", res.Body.String())
	}

	// Duplicate email -> 409
	dup := doJSON(t, h, http.MethodPost, "/api/auth/register", "", map[string]any{
		"name":     "Samira Patel",
		"email":    "samira@example.com",
		"password": "StrongPassword1!",
		"role":     "candidate",
	})
	if dup.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict, got %d", dup.Code)
	}

	// Candidate accessing recruiter endpoint -> 403 Forbidden
	forb := doJSON(t, h, http.MethodGet, "/api/recruiter/dashboard", regResp.Token, nil)
	if forb.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden for candidate, got %d", forb.Code)
	}

	// Logout revokes token
	out := doJSON(t, h, http.MethodPost, "/api/auth/logout", regResp.Token, nil)
	if out.Code != http.StatusOK {
		t.Fatalf("logout status = %d", out.Code)
	}
	meAfter := doJSON(t, h, http.MethodGet, "/api/auth/me", regResp.Token, nil)
	if meAfter.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after logout, got %d", meAfter.Code)
	}

	// Login seeded recruiter -> 200 and can access dashboard
	login := doJSON(t, h, http.MethodPost, "/api/auth/login", "", map[string]any{
		"email":    "recruiter@define.ai",
		"password": "DefineRecruiter2026!",
	})
	if login.Code != http.StatusOK {
		t.Fatalf("recruiter login status = %d body=%s", login.Code, login.Body.String())
	}
	var loginResp struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(login.Body.Bytes(), &loginResp)
	dash := doJSON(t, h, http.MethodGet, "/api/recruiter/dashboard", loginResp.Token, nil)
	if dash.Code != http.StatusOK {
		t.Fatalf("recruiter dashboard status = %d", dash.Code)
	}

	// OAuth Google (recruiter) & GitHub (candidate)
	oauthGoogle := doJSON(t, h, http.MethodPost, "/api/auth/oauth", "", map[string]any{
		"provider": "google",
		"role":     "recruiter",
	})
	if oauthGoogle.Code != http.StatusOK {
		t.Fatalf("oauth google status = %d body=%s", oauthGoogle.Code, oauthGoogle.Body.String())
	}
	oauthGithub := doJSON(t, h, http.MethodPost, "/api/auth/oauth", "", map[string]any{
		"provider": "github",
		"role":     "candidate",
	})
	if oauthGithub.Code != http.StatusOK {
		t.Fatalf("oauth github status = %d body=%s", oauthGithub.Code, oauthGithub.Body.String())
	}
}

func TestInterviewLifecycleAndPersistence(t *testing.T) {
	h := newTestServer(t, false)

	// Start interview
	start := doJSON(t, h, http.MethodPost, "/api/interviews", "", map[string]any{
		"candidateName":  "Jordan QA",
		"candidateEmail": "jordan.qa@example.com",
		"roleId":         "tpl-staff-go-platform",
	})
	if start.Code != http.StatusCreated {
		t.Fatalf("create interview status = %d body=%s", start.Code, start.Body.String())
	}
	var startResp struct {
		Interview struct {
			ID string `json:"id"`
		} `json:"interview"`
	}
	_ = json.Unmarshal(start.Body.Bytes(), &startResp)

	// Submit brief answer -> triggers follow_up
	resp1 := doJSON(t, h, http.MethodPost, "/api/interviews/"+startResp.Interview.ID+"/respond", "", map[string]any{
		"answer":          "We checked logs and restarted nodes.",
		"responseMode":    "tts",
		"durationSeconds": 18,
	})
	if resp1.Code != http.StatusOK {
		t.Fatalf("respond status = %d body=%s", resp1.Code, resp1.Body.String())
	}
	var r1 struct {
		NextAction string `json:"nextAction"`
	}
	_ = json.Unmarshal(resp1.Body.Bytes(), &r1)
	if r1.NextAction != "follow_up" {
		t.Fatalf("expected follow_up, got %q", r1.NextAction)
	}

	// Complete interview -> creates CandidateRecord
	comp := doJSON(t, h, http.MethodPost, "/api/interviews/"+startResp.Interview.ID+"/complete", "", map[string]any{})
	if comp.Code != http.StatusCreated {
		t.Fatalf("complete status = %d body=%s", comp.Code, comp.Body.String())
	}

	// Verify candidate appears in recruiter candidates list
	cands := doJSON(t, h, http.MethodGet, "/api/recruiter/candidates?q=Jordan%20QA", "", nil)
	if cands.Code != http.StatusOK {
		t.Fatalf("list candidates status = %d", cands.Code)
	}
	if !bytes.Contains(cands.Body.Bytes(), []byte("jordan.qa@example.com")) {
		t.Fatalf("expected persisted candidate in recruiter list: %s", cands.Body.String())
	}
}

func TestGoogleOAuthStartAndCallback(t *testing.T) {
	mockGoogle := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/token":
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"access_token":"mock-google-access-token"}`))
		case "/userinfo":
			if r.Header.Get("Authorization") != "Bearer mock-google-access-token" {
				w.WriteHeader(http.StatusUnauthorized)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"name":"Priya Sharma","email":"priya.sharma@gmail.com"}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer mockGoogle.Close()

	dataFile := filepath.Join(t.TempDir(), "oauth-store.json")
	st, err := store.New(dataFile, "test-secret-key")
	if err != nil {
		t.Fatalf("store.New failed: %v", err)
	}
	h := NewServer(st, Config{
		StrictAuth:       true,
		OAuthStateSecret: "test-oauth-state-secret",
		GoogleOAuth: GoogleOAuthConfig{
			ClientID:     "test-client-id.apps.googleusercontent.com",
			ClientSecret: "test-client-secret",
			AuthURI:      "https://accounts.google.com/o/oauth2/auth",
			TokenURI:     mockGoogle.URL + "/token",
			UserInfoURI:  mockGoogle.URL + "/userinfo",
			RedirectURI:  "http://127.0.0.1:5173/signup",
			HTTPClient:   mockGoogle.Client(),
		},
	}).Handler()

	// 1. Start Google OAuth for recruiter role
	startRes := doJSON(t, h, http.MethodGet, "/api/auth/google/start?role=recruiter", "", nil)
	if startRes.Code != http.StatusOK {
		t.Fatalf("google start status = %d body=%s", startRes.Code, startRes.Body.String())
	}
	var startBody struct {
		Configured bool   `json:"configured"`
		AuthURL    string `json:"authUrl"`
	}
	if err := json.Unmarshal(startRes.Body.Bytes(), &startBody); err != nil {
		t.Fatalf("unmarshal start: %v", err)
	}
	if !startBody.Configured || startBody.AuthURL == "" {
		t.Fatalf("expected configured=true and authUrl, got %+v", startBody)
	}
	parsedURL, err := url.Parse(startBody.AuthURL)
	if err != nil {
		t.Fatalf("invalid authUrl: %v", err)
	}
	state := parsedURL.Query().Get("state")
	if state == "" || parsedURL.Query().Get("redirect_uri") != "http://127.0.0.1:5173/signup" {
		t.Fatalf("unexpected authUrl params: %s", startBody.AuthURL)
	}

	// 2. Exchange code + state via callback
	cbRes := doJSON(t, h, http.MethodPost, "/api/auth/google/callback", "", map[string]any{
		"code":  "mock-auth-code",
		"state": state,
	})
	if cbRes.Code != http.StatusOK {
		t.Fatalf("google callback status = %d body=%s", cbRes.Code, cbRes.Body.String())
	}
	var cbBody struct {
		Token string `json:"token"`
		User  struct {
			Name  string `json:"name"`
			Email string `json:"email"`
			Role  string `json:"role"`
		} `json:"user"`
	}
	if err := json.Unmarshal(cbRes.Body.Bytes(), &cbBody); err != nil {
		t.Fatalf("unmarshal callback: %v", err)
	}
	if cbBody.Token == "" || cbBody.User.Email != "priya.sharma@gmail.com" || cbBody.User.Role != "recruiter" {
		t.Fatalf("unexpected callback user/token: %+v", cbBody)
	}

	// 3. Verify issued token works on /api/auth/me
	meRes := doJSON(t, h, http.MethodGet, "/api/auth/me", cbBody.Token, nil)
	if meRes.Code != http.StatusOK {
		t.Fatalf("/api/auth/me with google token status = %d", meRes.Code)
	}
}
