package httpapi

import (
	"encoding/json"
	"net/http"
	"path/filepath"
	"strings"
	"testing"

	"defineai-backend/internal/models"
	"defineai-backend/internal/profile"
	"defineai-backend/internal/store"
)

func TestCareerProfileSharingIsLimitedToTheApplicationOwner(t *testing.T) {
	root := t.TempDir()
	st, err := store.New(filepath.Join(root, "state.json"), "test-secret-key")
	if err != nil {
		t.Fatal(err)
	}
	repo, err := profile.NewDiskRepository(filepath.Join(root, "profiles"))
	if err != nil {
		t.Fatal(err)
	}
	server := NewServer(st, Config{StrictAuth: true, Profiles: profile.NewService(repo, profile.UnavailableBlobs{})}).Handler()
	register := func(email, role string) string {
		t.Helper()
		response := doJSON(t, server, http.MethodPost, "/api/auth/register", "", map[string]string{
			"name": "Test account", "email": email, "password": "TestingPassword123!", "role": role, "company": "Test Hiring",
		})
		var result struct{ Token string }
		if response.Code != http.StatusCreated || json.Unmarshal(response.Body.Bytes(), &result) != nil || result.Token == "" {
			t.Fatalf("registration failed: %d %s", response.Code, response.Body.String())
		}
		return result.Token
	}
	owner := register("owner@example.test", "recruiter")
	other := register("other@example.test", "recruiter")
	candidate := register("applicant@example.test", "candidate")
	job := doJSON(t, server, http.MethodPost, "/api/recruiter/templates", owner, models.InterviewTemplate{
		RoleTitle: "Developer", OpenPositions: 1, Questions: []models.InterviewQuestion{{Prompt: "Describe a project"}},
	})
	var template struct{ Template models.InterviewTemplate }
	if job.Code != http.StatusCreated || json.Unmarshal(job.Body.Bytes(), &template) != nil {
		t.Fatalf("job creation failed: %d %s", job.Code, job.Body.String())
	}
	applied := doJSON(t, server, http.MethodPost, "/api/candidate/applications", candidate, map[string]string{"roleId": template.Template.ID})
	var result struct{ Candidate models.CandidateRecord }
	if applied.Code != http.StatusCreated || json.Unmarshal(applied.Body.Bytes(), &result) != nil {
		t.Fatalf("application failed: %d %s", applied.Code, applied.Body.String())
	}
	path := "/api/recruiter/candidates/" + result.Candidate.ID + "/career-profile"
	save := func(share, shareLinks bool) {
		t.Helper()
		response := doJSON(t, server, http.MethodPut, "/api/profile", candidate, map[string]any{"candidate": models.CandidateDetails{
			Address: "private street address", DateOfBirth: "2000-01-01", ShareCareerProfile: share, ShareLinks: shareLinks,
			Links: map[string]string{"linkedin":"https://example.test/professional"},
			CustomLinks: []models.ProfileLink{{Label:"Portfolio",URL:"https://example.test/portfolio"}},
			CareerProfile: models.CareerProfile{
				Headline: "Platform developer", Experience: []models.WorkExperience{{ID: "one", Title: "Engineer", Company: "Example", StartMonth: "2023-02"}},
				Certifications: []models.Certification{{ID: "two", Name: "Cloud fundamentals", Issuer: "Example Learning", IssuedMonth: "2024-03"}},
			},
		}})
		if response.Code != http.StatusOK {
			t.Fatalf("profile save failed: %d %s", response.Code, response.Body.String())
		}
	}
	save(true, true)
	response := doJSON(t, server, http.MethodGet, path, owner, nil)
	body := response.Body.String()
	if response.Code != http.StatusOK || !strings.Contains(body, "Platform developer") || !strings.Contains(body, "Cloud fundamentals") || !strings.Contains(body,"https://example.test/professional") || !strings.Contains(body,"https://example.test/portfolio") ||
		strings.Contains(body, "dateOfBirth") || strings.Contains(body, "private street address") {
		t.Fatalf("unexpected shared profile: %d %s", response.Code, body)
	}
	response = doJSON(t, server, http.MethodGet, path, other, nil)
	if response.Code != http.StatusOK || !strings.Contains(response.Body.String(), `"profile":null`) {
		t.Fatalf("another recruiter received the profile: %d %s", response.Code, response.Body.String())
	}
	save(true, false)
	response = doJSON(t, server, http.MethodGet, path, owner, nil)
	if response.Code != http.StatusOK || !strings.Contains(response.Body.String(), "Platform developer") || strings.Contains(response.Body.String(),"https://example.test/") {
		t.Fatalf("private links were exposed: %d %s",response.Code,response.Body.String())
	}
	save(false, true)
	response = doJSON(t, server, http.MethodGet, path, owner, nil)
	if response.Code != http.StatusOK || !strings.Contains(response.Body.String(), `"profile":null`) {
		t.Fatalf("revoked profile remained visible: %d %s", response.Code, response.Body.String())
	}
}
