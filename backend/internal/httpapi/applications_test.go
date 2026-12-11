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

func TestInterviewInvitationAndReconnect(t *testing.T){
 st,err:=store.New(filepath.Join(t.TempDir(),"session.json"),"interview-test-secret");if err!=nil{t.Fatal(err)}
 candidate,u,err:=st.RegisterUser("Candidate","reconnect@example.test","ExamplePassword!","candidate","",false);if err!=nil{t.Fatal(err)}
 hr,owner,err:=st.RegisterUser("Recruiter","reconnect-hr@example.test","ExamplePassword!","recruiter","Company",false);if err!=nil{t.Fatal(err)}
 h:=NewServer(st,Config{StrictAuth:true}).Handler()
 job,_,err:=st.UpsertTemplate(models.InterviewTemplate{HiringOwnerID:owner.ID,RoleTitle:"Engineer",OpenPositions:1,Questions:[]models.InterviewQuestion{{Prompt:"Describe a project",ExpectedSignals:[]string{"private rubric"},Competency:"technical"}}});if err!=nil{t.Fatal(err)}
 body:=map[string]string{"roleId":job.ID,"candidateName":u.Name,"candidateEmail":u.Email}
 if r:=doJSON(t,h,http.MethodPost,"/api/interviews",candidate,body);r.Code!=403{t.Fatalf("uninvited start %d",r.Code)}
 if r:=doJSON(t,h,http.MethodPost,"/api/interviews",hr,body);r.Code!=403{t.Fatalf("recruiter start %d",r.Code)}
 app,_,err:=st.ApplyForJob(u,job.ID);if err!=nil{t.Fatal(err)}
 if _,err=st.ScheduleInterview(app.ID,models.InterviewSchedule{StartsAt:time.Now().UTC().Format(time.RFC3339),DurationMinutes:35},owner.ID);err!=nil{t.Fatal(err)}
 start:=func()models.InterviewSession{
  r:=doJSON(t,h,http.MethodPost,"/api/interviews",candidate,body);var out struct{Interview models.InterviewSession}
  if r.Code!=201||json.Unmarshal(r.Body.Bytes(),&out)!=nil||out.Interview.ID==""||strings.Contains(r.Body.String(),"private rubric"){t.Fatalf("start: %d %s",r.Code,r.Body.String())}
  return out.Interview
 }
 first:=start()
 if r:=doJSON(t,h,http.MethodPost,"/api/interviews/"+first.ID+"/complete",candidate,nil);r.Code!=409{t.Fatalf("early completion: %d",r.Code)}
 if r:=doJSON(t,h,http.MethodPost,"/api/interviews/"+first.ID+"/respond",candidate,map[string]any{"answer":"I built a project and tested it with logs.","responseMode":"tts"});r.Code!=200{t.Fatalf("answer: %d %s",r.Code,r.Body.String())}
 resumed:=start()
 if first.ID!=resumed.ID||len(resumed.Turns)!=1{t.Fatal("reconnect lost interview progress")}
}

func TestManualScreeningAndHiringDecisions(t *testing.T){
 st,err:=store.New(filepath.Join(t.TempDir(),"decisions.json"),"decision-secret");if err!=nil{t.Fatal(err)}
 hr,owner,err:=st.RegisterUser("HR","decision-hr@example.test","ExamplePassword!","recruiter","Company",false);if err!=nil{t.Fatal(err)}
 token,u,err:=st.RegisterUser("Applicant","decision-user@example.test","ExamplePassword!","candidate","",false);if err!=nil{t.Fatal(err)}
 job,_,err:=st.UpsertTemplate(models.InterviewTemplate{HiringOwnerID:owner.ID,RoleTitle:"Engineer",OpenPositions:1,Questions:[]models.InterviewQuestion{{Prompt:"Describe a project"}}});if err!=nil{t.Fatal(err)}
 app,_,err:=st.ApplyForJob(u,job.ID);if err!=nil{t.Fatal(err)}
 h:=NewServer(st,Config{StrictAuth:true}).Handler()
 route:="/api/recruiter/candidates/"+app.ID
 if r:=doJSON(t,h,http.MethodPatch,route,hr,map[string]string{"status":"AI Interviewed"});r.Code!=409{t.Fatalf("false completion %d",r.Code)}
 for _,status:=range []string{"Screening passed","Hired"}{
  if r:=doJSON(t,h,http.MethodPatch,route,token,map[string]string{"status":status});r.Code!=403{t.Fatalf("candidate decision %d",r.Code)}
  if r:=doJSON(t,h,http.MethodPatch,route,hr,map[string]string{"status":status});r.Code!=200{t.Fatalf("decision %d %s",r.Code,r.Body.String())}
 }
 records:=st.MyApplications(u.Email,u.ID)
 if len(records)!=1||records[0].Status!="Hired"||len(records[0].Events)!=3||records[0].InterviewedAt!=""{t.Fatalf("incorrect decision history %+v",records)}
 if _,err:=st.ScheduleInterview(app.ID,models.InterviewSchedule{StartsAt:time.Now().Add(time.Hour).Format(time.RFC3339),DurationMinutes:35},owner.ID);err==nil{t.Fatal("hired application still schedulable")}
}

func TestMultipleInterviewRoundsPreserveHistory(t *testing.T){
 st,err:=store.New(filepath.Join(t.TempDir(),"rounds.json"),"round-secret");if err!=nil{t.Fatal(err)}
 hr,owner,err:=st.RegisterUser("HR","round-hr@example.test","ExamplePassword!","recruiter","Company",false);if err!=nil{t.Fatal(err)}
 token,u,err:=st.RegisterUser("Applicant","round-user@example.test","ExamplePassword!","candidate","",false);if err!=nil{t.Fatal(err)}
 job,_,err:=st.UpsertTemplate(models.InterviewTemplate{HiringOwnerID:owner.ID,RoleTitle:"Engineer",OpenPositions:1,Questions:[]models.InterviewQuestion{{Prompt:"Describe your work",Competency:"technical"}}});if err!=nil{t.Fatal(err)}
 app,_,err:=st.ApplyForJob(u,job.ID);if err!=nil{t.Fatal(err)}
 schedule:=models.InterviewSchedule{StartsAt:time.Now().Add(time.Hour).UTC().Format(time.RFC3339),DurationMinutes:35}
 if _,err=st.ScheduleInterview(app.ID,schedule,owner.ID);err!=nil{t.Fatal(err)}
 first,_,err:=st.CreateInterview(u.ID,u.Name,u.Email,job.ID,true);if err!=nil{t.Fatal(err)}
 if _,err=st.RespondInterview(first.ID,"I built and tested an API.","tts",20);err!=nil{t.Fatal(err)}
 _,completed,_,_,err:=st.CompleteInterview(first.ID,"private integrity note",nil,true);if err!=nil{t.Fatal(err)}
 h:=NewServer(st,Config{StrictAuth:true}).Handler()
 route:="/api/recruiter/candidates/"+app.ID+"/schedule"
 request:=map[string]any{"startsAt":schedule.StartsAt,"durationMinutes":35,"nextRound":true}
 if r:=doJSON(t,h,http.MethodPut,route,hr,request);r.Code!=200{t.Fatalf("next round %d %s",r.Code,r.Body.String())}
 if r:=doJSON(t,h,http.MethodPut,route,hr,request);r.Code!=404{t.Fatalf("duplicate next round %d",r.Code)}
 next,_,err:=st.CreateInterview(u.ID,u.Name,u.Email,job.ID,true);if err!=nil||next.Round!=2||next.ID==first.ID||len(next.Turns)!=0{t.Fatalf("new round %+v %v",next,err)}
 _,_,_,_,err=st.CompleteInterview(first.ID,"",nil,true);if err!=nil{t.Fatal(err)}
 records:=st.MyApplications(u.Email,u.ID)
 if len(records)!=1||records[0].InterviewedAt!=""||len(records[0].PreviousRounds)!=1||records[0].PreviousRounds[0].OverallScore!=completed.OverallScore||len(records[0].PreviousRounds[0].Transcript)!=1{t.Fatalf("history not retained %+v",records)}
 r:=doJSON(t,h,http.MethodGet,"/api/candidate/applications",token,nil)
 if r.Code!=200||strings.Contains(r.Body.String(),"private integrity note")||strings.Contains(r.Body.String(),"I built and tested an API.")||!strings.Contains(r.Body.String(),"\"previousRounds\""){t.Fatalf("unsafe candidate history %d %s",r.Code,r.Body.String())}
 if _,err=st.RespondInterview(next.ID,"Round two response.","tts",20);err!=nil{t.Fatal(err)}
 _,final,_,_,err:=st.CompleteInterview(next.ID,"",nil,true);if err!=nil||final.ID!=app.ID||len(final.PreviousRounds)!=1||final.InterviewRound!=2{t.Fatalf("second round failed %+v %v",final,err)}
}
