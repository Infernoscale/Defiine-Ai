package httpapi

import (
	"errors"
	"net/http"
	"strings"

	"defineai-backend/internal/models"
	"defineai-backend/internal/store"
)

type createInterviewRequest struct {
	CandidateName  string `json:"candidateName"`
	CandidateEmail string `json:"candidateEmail"`
	RoleID         string `json:"roleId"`
}

type respondInterviewRequest struct {
	Answer          string `json:"answer"`
	ResponseMode    string `json:"responseMode"`
	DurationSeconds int    `json:"durationSeconds"`
}

type completeInterviewRequest struct {
	IntegrityNote string                  `json:"integrityNote"`
	Turns         []models.TranscriptTurn `json:"turns"`
}

func (s *Server) handleListTemplates(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"templates": s.store.ListTemplates(),
	})
}

func (s *Server) handleListInterviews(w http.ResponseWriter, r *http.Request) {
	ac := s.resolveAuth(r)
	if ac.hasHeader && ac.invalid {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Invalid or expired Bearer token.")
		return
	}
	sessions := s.store.ListInterviews(ac.user)
	writeJSON(w, http.StatusOK, map[string]any{"interviews": sessions})
}

func (s *Server) handleCreateInterview(w http.ResponseWriter, r *http.Request) {
	ac := s.resolveAuth(r)
	if ac.hasHeader && ac.invalid {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Invalid or expired Bearer token.")
		return
	}

	var req createInterviewRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_json", "Request body must be valid JSON.")
		return
	}
	if strings.TrimSpace(req.CandidateName) == "" {
		writeError(w, http.StatusBadRequest, "invalid_name", "Candidate name is required.")
		return
	}
	if !isValidEmail(req.CandidateEmail) {
		writeError(w, http.StatusBadRequest, "invalid_email", "A valid candidate email is required.")
		return
	}
	if strings.TrimSpace(req.RoleID) == "" {
		writeError(w, http.StatusBadRequest, "invalid_role", "roleId is required.")
		return
	}

	userID := ""
	if ac.user != nil {
		userID = ac.user.ID
	}

	sess, tpl, err := s.store.CreateInterview(userID, req.CandidateName, req.CandidateEmail, req.RoleID)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			writeError(w, http.StatusNotFound, "template_not_found", "Interview template not found.")
			return
		}
		writeError(w, http.StatusInternalServerError, "create_interview_failed", "Failed to start interview session.")
		return
	}

	var currentQ *models.InterviewQuestion
	if len(tpl.Questions) > 0 {
		q := tpl.Questions[0]
		currentQ = &q
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"interview":       sess,
		"template":        tpl,
		"currentQuestion": currentQ,
		"questionIndex":   0,
		"totalQuestions":  len(tpl.Questions),
	})
}

func (s *Server) handleGetInterview(w http.ResponseWriter, r *http.Request) {
	ac := s.resolveAuth(r)
	if ac.hasHeader && ac.invalid {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Invalid or expired Bearer token.")
		return
	}
	id := r.PathValue("id")
	sess, tpl, err := s.store.GetInterview(id)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			writeError(w, http.StatusNotFound, "interview_not_found", "Interview session not found.")
			return
		}
		writeError(w, http.StatusInternalServerError, "get_interview_failed", "Failed to load interview session.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"interview": sess,
		"template":  tpl,
	})
}

func (s *Server) handleRespondInterview(w http.ResponseWriter, r *http.Request) {
	ac := s.resolveAuth(r)
	if ac.hasHeader && ac.invalid {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Invalid or expired Bearer token.")
		return
	}
	id := r.PathValue("id")

	var req respondInterviewRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_json", "Request body must be valid JSON.")
		return
	}
	if strings.TrimSpace(req.Answer) == "" {
		writeError(w, http.StatusBadRequest, "empty_answer", "Answer cannot be empty.")
		return
	}
	mode := strings.TrimSpace(req.ResponseMode)
	if mode == "" {
		mode = "tts"
	}
	if !models.ValidResponseModes[mode] {
		writeError(w, http.StatusBadRequest, "invalid_response_mode", "responseMode must be 'tts', 'voice', or 'edited-tts'.")
		return
	}

	res, err := s.store.RespondInterview(id, req.Answer, mode, req.DurationSeconds)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrNotFound):
			writeError(w, http.StatusNotFound, "interview_not_found", "Interview session not found.")
		case errors.Is(err, store.ErrSessionCompleted):
			writeError(w, http.StatusConflict, "session_completed", "Interview session is already completed.")
		default:
			writeError(w, http.StatusInternalServerError, "respond_failed", "Failed to evaluate response.")
		}
		return
	}

	writeJSON(w, http.StatusOK, res)
}

func (s *Server) handleCompleteInterview(w http.ResponseWriter, r *http.Request) {
	ac := s.resolveAuth(r)
	if ac.hasHeader && ac.invalid {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Invalid or expired Bearer token.")
		return
	}
	id := r.PathValue("id")

	var req completeInterviewRequest
	if r.ContentLength != 0 {
		_ = decodeJSON(r, &req)
	}

	sess, cand, eval, alreadyCompleted, err := s.store.CompleteInterview(id, req.IntegrityNote, req.Turns)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrNotFound):
			writeError(w, http.StatusNotFound, "interview_not_found", "Interview session not found.")
		case errors.Is(err, store.ErrNoTurns):
			writeError(w, http.StatusBadRequest, "no_turns", "At least one response is required to complete an interview.")
		default:
			writeError(w, http.StatusInternalServerError, "complete_failed", "Failed to complete interview.")
		}
		return
	}

	status := http.StatusCreated
	if alreadyCompleted {
		status = http.StatusOK
	}
	writeJSON(w, status, map[string]any{
		"interview":  sess,
		"candidate":  cand,
		"evaluation": eval,
	})
}
