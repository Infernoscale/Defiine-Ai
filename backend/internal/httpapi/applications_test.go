package httpapi

import (
 "encoding/json"
 "net/http"
 "path/filepath"
 "testing"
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
 job:=st.ListTemplates()[0]
 body:=map[string]string{"roleId":job.ID}
 response:=doJSON(t,server,http.MethodPost,"/api/candidate/applications",candidate,body)
 if response.Code!=http.StatusCreated{t.Fatalf("application: %d %s",response.Code,response.Body.String())}
 var applied struct{Candidate models.CandidateRecord `json:"candidate"`};if err:=json.Unmarshal(response.Body.Bytes(),&applied);err!=nil{t.Fatal(err)}
 if applied.Candidate.Email!="applicant@example.test"{t.Fatal("wrong candidate identity")}
 if r:=doJSON(t,server,http.MethodPost,"/api/candidate/applications",candidate,body);r.Code!=http.StatusOK{t.Fatalf("duplicate application: %d",r.Code)}
 schedule:=models.InterviewSchedule{StartsAt:time.Now().Add(24*time.Hour).UTC().Format(time.RFC3339),DurationMinutes:35}
 route:="/api/recruiter/candidates/"+applied.Candidate.ID+"/schedule"
 if r:=doJSON(t,server,http.MethodPut,route,candidate,schedule);r.Code!=http.StatusForbidden{t.Fatalf("candidate scheduled interview: %d",r.Code)}
 if r:=doJSON(t,server,http.MethodPut,route,hr,schedule);r.Code!=http.StatusOK{t.Fatalf("schedule: %d %s",r.Code,r.Body.String())}
 response=doJSON(t,server,http.MethodGet,"/api/candidate/applications",candidate,nil)
 var mine struct{Candidates []models.CandidateRecord `json:"candidates"`};if err:=json.Unmarshal(response.Body.Bytes(),&mine);err!=nil{t.Fatal(err)}
 if len(mine.Candidates)!=1||mine.Candidates[0].InterviewSchedule==nil||mine.Candidates[0].InterviewSchedule.DurationMinutes!=35{t.Fatal("shared schedule not returned")}
 response=doJSON(t,server,http.MethodGet,"/api/candidate/applications",other,nil)
 mine.Candidates=nil;if err:=json.Unmarshal(response.Body.Bytes(),&mine);err!=nil{t.Fatal(err)};if len(mine.Candidates)!=0{t.Fatal("other applicant accessed record")}
}
