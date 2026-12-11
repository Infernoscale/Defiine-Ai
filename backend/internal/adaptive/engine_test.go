package adaptive

import (
	"testing"
	"strings"

	"defineai-backend/internal/models"
)

func TestEvaluateTurnAndFollowUp(t *testing.T) {
	q := models.InterviewQuestion{
		ID:              "q1",
		Prompt:          "Walk me through a distributed system bottleneck.",
		Competency:      "technical",
		ExpectedSignals: []string{"p99 latency", "profiling or tracing", "backpressure or contention", "load test verification"},
		TimeLimitSec:    90,
	}

	strongAnswer := "We diagnosed p99 latency spikes to 420ms using OpenTelemetry tracing and Go profiling. Adding bounded backpressure eliminated lock contention, and we verified a 38% improvement under load test verification while accepting a small memory tradeoff."
	evalStrong := EvaluateTurn(q, strongAnswer, false)
	if evalStrong.TurnScore < 85 {
		t.Fatalf("expected strong turnScore >= 85, got %d", evalStrong.TurnScore)
	}
	if !evalStrong.HasQuantitativeEvidence || !evalStrong.HasTradeoffFraming {
		t.Fatalf("expected both quantitative and tradeoff flags, got quant=%v tradeoff=%v", evalStrong.HasQuantitativeEvidence, evalStrong.HasTradeoffFraming)
	}

	briefAnswer := "We checked the logs and restarted the service."
	evalBrief := EvaluateTurn(q, briefAnswer, false)
	if evalBrief.TurnScore >= evalStrong.TurnScore {
		t.Fatalf("expected brief score (%d) < strong score (%d)", evalBrief.TurnScore, evalStrong.TurnScore)
	}

	fu := GenerateAdaptiveFollowUp(q, evalBrief, "Standard", false)
	if !fu.ShouldFollowUp || fu.Prompt == "" {
		t.Fatalf("expected adaptive follow-up for brief answer")
	}

	noDouble := GenerateAdaptiveFollowUp(q, evalBrief, "Deep Technical", true)
	if noDouble.ShouldFollowUp {
		t.Fatalf("expected no stacked follow-up when alreadyFollowedUp=true")
	}
}

func TestBuildFinalEvaluation(t *testing.T) {
	tpl := models.InterviewTemplate{
		ID:        "tpl-test",
		RoleTitle: "Staff Backend Engineer",
		Questions: []models.InterviewQuestion{
			{ID: "q1", Competency: "technical", ExpectedSignals: []string{"p99 latency"}},
			{ID: "q2", Competency: "communication", ExpectedSignals: []string{"tradeoff"}},
		},
	}

	turns := []models.TranscriptTurn{
		{ID: "t1", QuestionIndex: 0, TurnScore: 90, CandidateAnswer: "Reduced p99 latency by 40% with bounded channels and load tests.", RubricSignal: "p99 latency"},
		{ID: "t2", QuestionIndex: 1, TurnScore: 86, CandidateAnswer: "Aligned stakeholders on clear reliability tradeoffs before launch.", RubricSignal: "tradeoff"},
	}

	finalEval := BuildFinalEvaluation(tpl, turns)
	if finalEval.OverallScore < 80 {
		t.Fatalf("expected overallScore >= 80, got %d", finalEval.OverallScore)
	}
	if len(finalEval.Strengths) == 0 || finalEval.Summary == "" {
		t.Fatalf("expected non-empty strengths and summary")
	}
}

func TestFollowUpDoesNotDisclosePrivateSignals(t *testing.T) {
 q:=models.InterviewQuestion{Competency:"technical",ExpectedSignals:[]string{"confidential criterion XYZ"}}
 e:=models.TurnEvaluation{MissingSignals:q.ExpectedSignals,TurnScore:35,WordCount:8}
 followUp:=GenerateAdaptiveFollowUp(q,e,"Standard",false)
 if !followUp.ShouldFollowUp || strings.Contains(followUp.Prompt,"confidential criterion XYZ"){t.Fatalf("unsafe follow-up: %+v",followUp)}
}
