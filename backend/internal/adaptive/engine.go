package adaptive

import (
	"fmt"
	"math"
	"regexp"
	"sort"
	"strings"

	"defineai-backend/internal/models"
)

var stopWords = map[string]bool{
	"and": true, "or": true, "the": true, "a": true, "an": true,
	"to": true, "of": true, "in": true, "on": true, "for": true,
	"with": true, "vs": true, "via": true, "under": true,
	"from": true, "by": true, "at": true,
}

var nonTokenChars = regexp.MustCompile(`[^a-z0-9\s-]+`)

var tradeoffPatterns = []*regexp.Regexp{
	regexp.MustCompile(`(?i)\btrade[\s-]?off`),
	regexp.MustCompile(`(?i)\bbalanc(e|ing)`),
	regexp.MustCompile(`(?i)\bhowever\b`),
	regexp.MustCompile(`(?i)\binstead\b`),
	regexp.MustCompile(`(?i)\brisk\b`),
	regexp.MustCompile(`(?i)\blatency\b`),
	regexp.MustCompile(`(?i)\bthroughput\b`),
	regexp.MustCompile(`(?i)\bcost\b`),
	regexp.MustCompile(`(?i)\bguardrail`),
	regexp.MustCompile(`(?i)\bconstraint`),
	regexp.MustCompile(`(?i)\bfallback`),
	regexp.MustCompile(`(?i)\bmitigat`),
	regexp.MustCompile(`(?i)\b(verify|verified|validation)\b`),
	regexp.MustCompile(`(?i)\baudit`),
	regexp.MustCompile(`(?i)\bcompliance\b`),
}

var metricPatterns = []*regexp.Regexp{
	regexp.MustCompile(`(?i)\b\d+(\.\d+)?\s*(%|ms|s|sec|seconds|minutes|hrs|hours|x|k|m)\b`),
	regexp.MustCompile(`(?i)\bp(50|90|95|99)\b`),
	regexp.MustCompile(`(?i)\b(zero|100|fifty|ninety|doubled|halved|reduced|improved)\b`),
	regexp.MustCompile(`(?i)\b[a-z]+/[a-z]+\b`),
}

// FollowUpDecision mirrors AdaptiveFollowUpDecision in adaptiveEngine.ts.
type FollowUpDecision struct {
	ShouldFollowUp bool
	Prompt         string
	Reason         string
}

func tokenizeSignal(signal string) []string {
	cleaned := nonTokenChars.ReplaceAllString(strings.ToLower(signal), " ")
	raw := strings.Fields(cleaned)
	tokens := make([]string, 0, len(raw))
	for _, t := range raw {
		t = strings.TrimSpace(t)
		if len(t) >= 3 && !stopWords[t] {
			tokens = append(tokens, t)
		}
	}
	return tokens
}

func matchesExpectedSignal(answerLower, signal string) bool {
	signalLower := strings.TrimSpace(strings.ToLower(signal))
	if signalLower == "" {
		return false
	}
	if strings.Contains(answerLower, signalLower) {
		return true
	}

	tokens := tokenizeSignal(signalLower)
	if len(tokens) == 0 {
		return false
	}

	matched := 0
	for _, token := range tokens {
		stem := token
		if len(token) > 5 {
			stem = token[:len(token)-1]
		}
		if strings.Contains(answerLower, token) || strings.Contains(answerLower, stem) {
			matched++
		}
	}

	threshold := int(math.Ceil(float64(len(tokens)) * 0.5))
	if threshold < 1 {
		threshold = 1
	}
	return matched >= threshold
}

// EvaluateTurn scores a single candidate response against the question's expected rubric signals.
func EvaluateTurn(question models.InterviewQuestion, rawAnswer string, isFollowUp bool) models.TurnEvaluation {
	clean := strings.TrimSpace(rawAnswer)
	lower := strings.ToLower(clean)
	words := strings.Fields(clean)
	wordCount := len(words)

	expected := question.ExpectedSignals
	matchedSignals := make([]string, 0, len(expected))
	missingSignals := make([]string, 0, len(expected))

	for _, sig := range expected {
		if matchesExpectedSignal(lower, sig) {
			matchedSignals = append(matchedSignals, sig)
		} else {
			missingSignals = append(missingSignals, sig)
		}
	}

	hasQuantitativeEvidence := false
	for _, re := range metricPatterns {
		if re.MatchString(clean) {
			hasQuantitativeEvidence = true
			break
		}
	}

	hasTradeoffFraming := false
	for _, re := range tradeoffPatterns {
		if re.MatchString(clean) {
			hasTradeoffFraming = true
			break
		}
	}

	var signalRatio float64
	if len(expected) > 0 {
		signalRatio = float64(len(matchedSignals)) / float64(len(expected))
	} else {
		signalRatio = math.Min(1.0, float64(wordCount)/28.0)
	}

	depthPoints := 2
	switch {
	case wordCount >= 42:
		depthPoints = 24
	case wordCount >= 26:
		depthPoints = 19
	case wordCount >= 14:
		depthPoints = 13
	case wordCount >= 6:
		depthPoints = 7
	}

	signalPoints := int(math.Round(signalRatio * 44.0))
	metricPoints := 3
	if hasQuantitativeEvidence {
		metricPoints = 10
	}
	tradeoffPoints := 3
	if hasTradeoffFraming {
		tradeoffPoints = 10
	}
	baseFloor := 12
	if isFollowUp {
		baseFloor = 14
	}

	rawScore := baseFloor + depthPoints + signalPoints + metricPoints + tradeoffPoints
	if rawScore < 38 {
		rawScore = 38
	}
	if rawScore > 98 {
		rawScore = 98
	}

	var summaryParts []string
	if len(matchedSignals) > 0 {
		limit := len(matchedSignals)
		if limit > 3 {
			limit = 3
		}
		summaryParts = append(summaryParts, strings.Join(matchedSignals[:limit], ", "))
	} else {
		summaryParts = append(summaryParts, "partial conceptual coverage")
	}
	if hasQuantitativeEvidence {
		summaryParts = append(summaryParts, "quantified outcome")
	}
	if hasTradeoffFraming {
		summaryParts = append(summaryParts, "tradeoff awareness")
	}

	return models.TurnEvaluation{
		TurnScore:               rawScore,
		MatchedSignals:          matchedSignals,
		MissingSignals:          missingSignals,
		RubricSignal:            strings.Join(summaryParts, " · "),
		HasQuantitativeEvidence: hasQuantitativeEvidence,
		HasTradeoffFraming:      hasTradeoffFraming,
		WordCount:               wordCount,
	}
}

// GenerateAdaptiveFollowUp determines whether to ask an adaptive follow-up probe for the current question.
func GenerateAdaptiveFollowUp(
	question models.InterviewQuestion,
	evaluation models.TurnEvaluation,
	followUpDepth string,
	alreadyFollowedUp bool,
) FollowUpDecision {
	if alreadyFollowedUp {
		return FollowUpDecision{ShouldFollowUp: false}
	}

	primaryGap := ""
	if len(evaluation.MissingSignals) > 0 {
		primaryGap = evaluation.MissingSignals[0]
	}

	needsClarification := primaryGap != "" && (evaluation.TurnScore < 88 || evaluation.WordCount < 35)
	deepTechnicalProbe := followUpDepth == "Deep Technical" &&
		(!evaluation.HasQuantitativeEvidence || !evaluation.HasTradeoffFraming || primaryGap != "")

	if !needsClarification && !deepTechnicalProbe {
		return FollowUpDecision{ShouldFollowUp: false}
	}

	competencyAngle := map[string]string{
		"technical":      "architecture, failure modes, and measurable verification",
		"problemSolving": "edge-case constraints and recovery under load",
		"communication":  "stakeholder alignment and clear tradeoff rationale",
		"roleAlignment":  "explainability, candidate equity, and compliance guardrails",
	}
	angle := competencyAngle[question.Competency]
	if angle == "" {
		angle = competencyAngle["technical"]
	}

	if primaryGap != "" {
		return FollowUpDecision{
			ShouldFollowUp: true,
			Prompt:         fmt.Sprintf("Follow-Up: You touched on useful context—could you go one level deeper on %s, specifically addressing %s?", primaryGap, angle),
			Reason:         "Probe missing rubric signal: " + primaryGap,
		}
	}

	if !evaluation.HasQuantitativeEvidence {
		return FollowUpDecision{
			ShouldFollowUp: true,
			Prompt:         "Follow-Up: Which concrete metric or before/after benchmark proved your approach worked in production, and what tradeoff did you accept?",
			Reason:         "Verify quantitative impact and architectural tradeoffs",
		}
	}

	return FollowUpDecision{
		ShouldFollowUp: true,
		Prompt:         "Follow-Up: If this workflow scaled 10x overnight, what single bottleneck or risk would break first and how would you mitigate it?",
		Reason:         "Deep Technical stress-test on scale and failure modes",
	}
}

func clampScore(val, minVal, maxVal int) int {
	if val < minVal {
		return minVal
	}
	if val > maxVal {
		return maxVal
	}
	return val
}

// BuildFinalEvaluation computes the overall rubric scorecard from all evaluated interview turns.
func BuildFinalEvaluation(template models.InterviewTemplate, turns []models.TranscriptTurn) models.FinalInterviewEvaluation {
	if len(turns) == 0 {
		return models.FinalInterviewEvaluation{
			OverallScore: 0,
			Scores:       models.CompetencyScores{},
			Summary:      "Interview ended prior to submitting any responses.",
			Strengths:    []string{},
			Improvements: []string{"Complete at least one structured prompt to generate a rubric scorecard."},
		}
	}

	buckets := map[string][]int{
		"technical":      {},
		"communication":  {},
		"problemSolving": {},
		"roleAlignment":  {},
	}

	totalTurnScore := 0
	totalWords := 0
	followUpCount := 0

	for _, turn := range turns {
		comp := "technical"
		if turn.QuestionIndex >= 0 && turn.QuestionIndex < len(template.Questions) {
			if c := template.Questions[turn.QuestionIndex].Competency; c != "" {
				comp = c
			}
		}
		buckets[comp] = append(buckets[comp], turn.TurnScore)
		totalTurnScore += turn.TurnScore
		totalWords += len(strings.Fields(strings.TrimSpace(turn.CandidateAnswer)))
		if turn.IsFollowUp {
			followUpCount++
		}
	}

	avgTurnScore := float64(totalTurnScore) / float64(len(turns))
	avgWords := float64(totalWords) / float64(len(turns))

	computeDim := func(list []int, offset int) int {
		if len(list) > 0 {
			sum := 0
			for _, v := range list {
				sum += v
			}
			avg := int(math.Round(float64(sum) / float64(len(list))))
			return clampScore(avg, 40, 98)
		}
		return clampScore(int(math.Round(avgTurnScore+float64(offset))), 40, 96)
	}

	commBonus := -3
	if avgWords >= 28 {
		commBonus = 2
	} else if avgWords >= 16 {
		commBonus = 0
	}

	commBase := computeDim(buckets["communication"], commBonus)
	if len(buckets["communication"]) > 0 {
		commBase += commBonus
	}

	scores := models.CompetencyScores{
		Technical:      computeDim(buckets["technical"], 0),
		Communication:  clampScore(commBase, 42, 98),
		ProblemSolving: computeDim(buckets["problemSolving"], -1),
		RoleAlignment:  computeDim(buckets["roleAlignment"], 1),
	}

	overallScore := int(math.Round(float64(scores.Technical+scores.Communication+scores.ProblemSolving+scores.RoleAlignment) / 4.0))

	sortedDesc := append([]models.TranscriptTurn(nil), turns...)
	sort.SliceStable(sortedDesc, func(i, j int) bool {
		return sortedDesc[i].TurnScore > sortedDesc[j].TurnScore
	})
	sortedAsc := append([]models.TranscriptTurn(nil), turns...)
	sort.SliceStable(sortedAsc, func(i, j int) bool {
		return sortedAsc[i].TurnScore < sortedAsc[j].TurnScore
	})

	strengths := make([]string, 0, 3)
	for i := 0; i < len(sortedDesc) && i < 2; i++ {
		t := sortedDesc[i]
		label := "core rubric"
		if t.QuestionIndex >= 0 && t.QuestionIndex < len(template.Questions) {
			label = template.Questions[t.QuestionIndex].Competency
		}
		strengths = append(strengths, fmt.Sprintf("Demonstrated %d/100 %s alignment (%s).", t.TurnScore, label, t.RubricSignal))
	}
	if followUpCount > 0 {
		plural := ""
		if followUpCount > 1 {
			plural = "s"
		}
		strengths = append(strengths, fmt.Sprintf("Responded effectively across %d adaptive AI follow-up probe%s.", followUpCount, plural))
	}

	improvements := make([]string, 0, 2)
	if len(sortedAsc) > 0 && sortedAsc[0].TurnScore < 88 {
		lowest := sortedAsc[0]
		missingHint := "quantified production benchmarks"
		if lowest.QuestionIndex >= 0 && lowest.QuestionIndex < len(template.Questions) && len(template.Questions[lowest.QuestionIndex].ExpectedSignals) > 0 {
			missingHint = template.Questions[lowest.QuestionIndex].ExpectedSignals[0]
		}
		improvements = append(improvements, fmt.Sprintf("Deepen concrete evidence around %s and measurable before/after outcomes.", missingHint))
	}
	if len(turns) < len(template.Questions) {
		improvements = append(improvements, fmt.Sprintf("Completed %d of %d structured prompts (early completion scorecard).", len(turns), len(template.Questions)))
	}
	if len(improvements) == 0 {
		improvements = append(improvements, "Strong overall coverage; explore multi-region scale edge cases in live panel.")
	}

	tier := "Developing alignment against role rubric"
	if overallScore >= 86 {
		tier = "Strong shortlist candidate"
	} else if overallScore >= 74 {
		tier = "Solid contender with targeted follow-up areas"
	}

	turnPlural := ""
	if len(turns) > 1 {
		turnPlural = "s"
	}
	summary := fmt.Sprintf("%s for %s (%d/100 across %d evaluated turn%s). Evaluated purely on semantic rubric signals and reasoning clarity with zero facial or vocal-tone scoring.",
		tier, template.RoleTitle, overallScore, len(turns), turnPlural)

	return models.FinalInterviewEvaluation{
		OverallScore: overallScore,
		Scores:       scores,
		Summary:      summary,
		Strengths:    strengths,
		Improvements: improvements,
	}
}
