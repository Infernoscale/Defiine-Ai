package store

import (
 "testing"
 "time"
)
func TestEmailVerificationSingleUse(t *testing.T){
 s,err:=New("","verification-test-secret")
 if err!=nil{t.Fatal(err)}
 _,u,err:=s.RegisterUser("New Candidate","verify-test@example.test","ExamplePassword!", "candidate","",true)
 if err!=nil||!u.VerificationPending{t.Fatalf("pending registration failed: %v",err)}
 code,link,err:=s.IssueVerification(u.ID);if err!=nil||len(code)!=6||len(link)!=64{t.Fatal("challenge issue failed",err)}
 if err=s.ConsumeVerification("",link,true);err!=nil{t.Fatal(err)}
 if err=s.ConsumeVerification("",link,true);err==nil{t.Fatal("reused link")}
 _,u,err=s.LoginUser(u.Email,"ExamplePassword!");if err!=nil||u.VerificationPending{t.Fatal("expected verified account",err)}
}
func TestExpiredPendingRemoved(t *testing.T){
 s,err:=New("","verification-test-secret");if err!=nil{t.Fatal(err)}
 _,u,err:=s.RegisterUser("New Candidate","expired-test@example.test","ExamplePassword!","candidate","",true);if err!=nil{t.Fatal(err)}
 for i:=range s.users{if s.users[i].ID==u.ID{s.users[i].VerificationDeadline=time.Now().Add(-time.Hour).Unix()}}
 if err=s.PurgeExpiredPending();err!=nil{t.Fatal(err)}
 if _,_,err=s.LoginUser(u.Email,"ExamplePassword!");err==nil{t.Fatal("expired account survived")}
}
