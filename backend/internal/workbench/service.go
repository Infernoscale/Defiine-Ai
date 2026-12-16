// Package workbench defines the integration boundary for independently deployed AI services.
package workbench

import (
 "bytes"
 "context"
 "encoding/json"
 "errors"
 "io"
 "mime/multipart"
 "net/http"
 "net/url"
 "os"
 "strings"
 "time"
)
var ErrUnavailable=errors.New("service not configured")
var ErrUpstream=errors.New("analysis service unavailable")
type ResumeResult struct {
 Name string `json:"name,omitempty"`
 Summary string `json:"summary,omitempty"`
 Skills []string `json:"skills"`
 Education []string `json:"education,omitempty"`
 Experience []string `json:"experience,omitempty"`
 Score *float64 `json:"score,omitempty"`
 MatchedSkills []string `json:"matchedSkills,omitempty"`
 MissingSkills []string `json:"missingSkills,omitempty"`
 Recommendations []string `json:"recommendations,omitempty"`
}
type Turn struct { Speaker string `json:"speaker"`; Text string `json:"text"` }
type AgentRequest struct { Role string `json:"role"`; Turns []Turn `json:"turns"` }
type AgentResult struct { Reply string `json:"reply"`; Completed bool `json:"completed"` }
type Service struct { endpoint map[string]string; secret string; client *http.Client }
func FromEnvironment()*Service{
 return &Service{endpoint:map[string]string{"extract":os.Getenv("RESUME_EXTRACTOR_URL"),"ats":os.Getenv("ATS_SERVICE_URL"),"agent":os.Getenv("INTERVIEW_AGENT_URL")},secret:os.Getenv("AI_SERVICE_TOKEN"),client:&http.Client{Timeout:25*time.Second,CheckRedirect:func(*http.Request,[]*http.Request)error{return http.ErrUseLastResponse}}}
}
func(s *Service) request(ctx context.Context,kind,contentType string,body io.Reader,out any)error{
 if s==nil{return ErrUnavailable}
 raw:=strings.TrimSpace(s.endpoint[kind]);u,err:=url.Parse(raw)
 if err!=nil||u.Host==""||u.User!=nil||u.Fragment!=""||(u.Scheme!="https" && !(u.Scheme=="http"&&(u.Hostname()=="localhost"||u.Hostname()=="127.0.0.1"))){return ErrUnavailable}
 req,err:=http.NewRequestWithContext(ctx,http.MethodPost,u.String(),body);if err!=nil{return ErrUpstream}
 req.Header.Set("Content-Type",contentType);req.Header.Set("Accept","application/json")
 if s.secret!=""{req.Header.Set("Authorization","Bearer "+s.secret)}
 res,err:=s.client.Do(req);if err!=nil{return ErrUpstream};defer res.Body.Close()
 if res.StatusCode<200||res.StatusCode>=300{return ErrUpstream}
 b,err:=io.ReadAll(io.LimitReader(res.Body,(1<<20)+1));if err!=nil||len(b)>1<<20{return ErrUpstream}
 if json.Unmarshal(b,out)!=nil{return ErrUpstream};return nil
}
func(s *Service) Analyze(ctx context.Context,kind string,file io.Reader,description string)(ResumeResult,error){
 var out ResumeResult
 var body bytes.Buffer
 writer:=multipart.NewWriter(&body)
 part,err:=writer.CreateFormFile("file","resume.pdf");if err!=nil{return out,err}
 if _,err=io.Copy(part,io.LimitReader(file,10<<20));err!=nil{return out,err}
 if err=writer.WriteField("description",description);err!=nil{return out,err}
 if err=writer.Close();err!=nil{return out,err}
 err=s.request(ctx,kind,writer.FormDataContentType(),&body,&out)
 if err==nil && kind=="ats" && (out.Score==nil||*out.Score<0||*out.Score>100){err=ErrUpstream}
 if err==nil && kind=="extract" && out.Name==""&&out.Summary==""&&len(out.Skills)==0&&len(out.Education)==0&&len(out.Experience)==0{err=ErrUpstream}
 return out,err
}
func(s *Service) Agent(ctx context.Context,req AgentRequest)(AgentResult,error){
 var out AgentResult
 b,err:=json.Marshal(req);if err!=nil{return out,err}
 err=s.request(ctx,"agent","application/json",bytes.NewReader(b),&out)
 if err==nil&&(strings.TrimSpace(out.Reply)==""||len(out.Reply)>16000){err=ErrUpstream}
 return out,err
}
