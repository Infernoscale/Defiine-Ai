package httpapi

import (
 "encoding/json"
 "net/http"
 "path/filepath"
 "testing"
 "strings"
 "time"
 "defineai-backend/internal/models"
 "defineai-backend/internal/store"
)

func TestCandidateApplicationAndSchedule(t *testing.T) {
 st,err:=store.New(filepath.Join(t.TempDir(),"state.json"),"test-secret-key");if err!=nil{t.Fatal(err)}
 server:=NewServer(st,Config{StrictAuth:true}).Handler()
 register:=func(name,email,role string)string{
  response:=doJSON(t,server,http.MethodPost,"/api/auth/register","",map[string]string{"name":name,"email":email,"password":"TestPassword123!","role":role,"company":"Test Hiring"})
  if response.Code!=http.StatusCreated{t.Fatalf("register: %d %s",response.Code,response.Body.String())}
  var auth struct{Token string `json:"token"`};if err:=json.Unmarshal(response.Body.Bytes(),&auth);err!=nil{t.Fatal(err)};return auth.Token
 }
 candidate:=register("Applicant","applicant@example.test","candidate")
 other:=register("Other Applicant","other@example.test","candidate")
 hr:=register("Hiring Lead","hiring@example.test","recruiter")
 created:=doJSON(t,server,http.MethodPost,"/api/recruiter/templates",hr,models.InterviewTemplate{RoleTitle:"Test Engineer",OpenPositions:1,Questions:[]models.InterviewQuestion{{Prompt:"Describe a project"}}})
 var jobResult struct{Template models.InterviewTemplate}
 if created.Code!=201||json.Unmarshal(created.Body.Bytes(),&jobResult)!=nil{t.Fatalf("job: %d %s",created.Code,created.Body.String())}
 job:=jobResult.Template
 otherHR:=register("Other Recruiter","other-hr@example.test","recruiter")
 body:=map[string]string{"roleId":job.ID}
 response:=doJSON(t,server,http.MethodPost,"/api/candidate/applications",candidate,body)
 if response.Code!=http.StatusCreated{t.Fatalf("application: %d %s",response.Code,response.Body.String())}
 var applied struct{Candidate models.CandidateRecord `json:"candidate"`};if err:=json.Unmarshal(response.Body.Bytes(),&applied);err!=nil{t.Fatal(err)}
 if applied.Candidate.Email!="applicant@example.test"{t.Fatal("wrong candidate identity")}
 if r:=doJSON(t,server,http.MethodPost,"/api/candidate/applications",candidate,body);r.Code!=http.StatusOK{t.Fatalf("duplicate application: %d",r.Code)}
 schedule:=models.InterviewSchedule{StartsAt:time.Now().Add(24*time.Hour).UTC().Format(time.RFC3339),DurationMinutes:35}
 route:="/api/recruiter/candidates/"+applied.Candidate.ID+"/schedule"
 if r:=doJSON(t,server,http.MethodPut,route,candidate,schedule);r.Code!=http.StatusForbidden{t.Fatalf("candidate scheduled interview: %d",r.Code)}
 if r:=doJSON(t,server,http.MethodPut,route,otherHR,schedule);r.Code!=404{t.Fatalf("other recruiter scheduled: %d",r.Code)}
 if r:=doJSON(t,server,http.MethodPut,route,hr,schedule);r.Code!=http.StatusOK{t.Fatalf("schedule: %d %s",r.Code,r.Body.String())}
 for _, path:=range []string{"/api/recruiter/dashboard","/api/recruiter/candidates","/api/recruiter/scorecards","/api/recruiter/templates","/api/recruiter/requisitions"}{
   r:=doJSON(t,server,http.MethodGet,path,otherHR,nil)
   if r.Code!=200||strings.Contains(r.Body.String(),applied.Candidate.ID)||strings.Contains(r.Body.String(),job.ID){t.Fatalf("cross-account data on %s: %d %s",path,r.Code,r.Body.String())}
 }
 if r:=doJSON(t,server,http.MethodPatch,"/api/recruiter/candidates/"+applied.Candidate.ID,otherHR,map[string]string{"recruiterNotes":"not allowed"});r.Code!=404{t.Fatalf("cross-account notes: %d",r.Code)}
 if r:=doJSON(t,server,http.MethodPost,"/api/recruiter/templates",otherHR,job);r.Code!=404{t.Fatalf("cross-account edit: %d",r.Code)}
 if r:=doJSON(t,server,http.MethodPatch,"/api/recruiter/candidates/"+applied.Candidate.ID,hr,map[string]string{"recruiterNotes":"private recruiter note"});r.Code!=200{t.Fatalf("owner notes: %d",r.Code)}
 if r:=doJSON(t,server,http.MethodPatch,"/api/recruiter/candidates/"+applied.Candidate.ID,hr,map[string]string{"status":"Shortlisted"});r.Code!=200{t.Fatalf("status update: %d",r.Code)}
 schedule.StartsAt=time.Now().Add(48*time.Hour).UTC().Format(time.RFC3339)
 if r:=doJSON(t,server,http.MethodPut,route,hr,schedule);r.Code!=200{t.Fatalf("reschedule: %d",r.Code)}
 response=doJSON(t,server,http.MethodGet,"/api/candidate/applications",candidate,nil)
 if strings.Contains(response.Body.String(),"private recruiter note"){t.Fatal("candidate received recruiter notes")}
 var mine struct{Candidates []models.CandidateRecord `json:"candidates"`};if err:=json.Unmarshal(response.Body.Bytes(),&mine);err!=nil{t.Fatal(err)}
 if len(mine.Candidates)!=1||mine.Candidates[0].InterviewSchedule==nil||mine.Candidates[0].InterviewSchedule.DurationMinutes!=35{t.Fatal("shared schedule not returned")}
 events:=mine.Candidates[0].Events
 if len(events)!=4||events[0].Kind!="applied"||events[1].Kind!="scheduled"||events[2].Status!="Shortlisted"||events[3].Kind!="rescheduled"||events[3].StartsAt!=schedule.StartsAt {t.Fatalf("unexpected application history: %+v",events)}
 response=doJSON(t,server,http.MethodGet,"/api/candidate/applications",other,nil)
 mine.Candidates=nil;if err:=json.Unmarshal(response.Body.Bytes(),&mine);err!=nil{t.Fatal(err)};if len(mine.Candidates)!=0{t.Fatal("other applicant accessed record")}
}
