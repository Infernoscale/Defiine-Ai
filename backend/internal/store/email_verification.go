package store

import (
 "crypto/hmac"
 "crypto/rand"
 "crypto/sha256"
 "encoding/hex"
 "errors"
 "fmt"
 "math/big"
 "time"

 "defineai-backend/internal/auth"
 "defineai-backend/internal/models"
)

var ErrVerificationInvalid=errors.New("verification invalid or expired")
var ErrVerificationRate=errors.New("please wait before requesting another verification email")
func otpDigest(secret,id,code string) string {
 mac:=hmac.New(sha256.New,[]byte(secret));mac.Write([]byte(id+":"+code));return hex.EncodeToString(mac.Sum(nil))
}
func(s *Store) IssueVerification(id string)(string,string,error){
 s.mu.Lock();defer s.mu.Unlock()
 now:=time.Now().Unix()
 for i:=range s.users{
  u:=&s.users[i]
  if u.ID!=id{continue}
  if !u.VerificationPending{return "","",nil}
  if u.VerificationDeadline<=now{return "","",ErrVerificationInvalid}
  if u.VerificationSentAt>0 && now-u.VerificationSentAt<60{return "","",ErrVerificationRate}
  n,err:=rand.Int(rand.Reader,big.NewInt(1000000));if err!=nil{return "","",err}
  code:=fmt.Sprintf("%06d",n.Int64());token,err:=auth.GenerateSecret();if err!=nil{return "","",err}
  old:=*u
  u.VerificationOTPHash=otpDigest(s.authSecret,u.ID,code);u.VerificationLinkHash=resetHash(token);u.VerificationSentAt=now;u.VerificationAttempts=0
  if err=s.persistLocked();err!=nil{*u=old;return "","",err}
  return code,token,nil
 }
 return "","",ErrVerificationInvalid
}
func(s *Store) ConsumeVerification(id,code string,link bool)error {
 s.mu.Lock();defer s.mu.Unlock()
 now:=time.Now().Unix()
 for i:=range s.users{
  u:=&s.users[i]
  if !u.VerificationPending || u.VerificationDeadline<=now{continue}
  if link{
   if len(code)!=64 || !hmac.Equal([]byte(u.VerificationLinkHash),[]byte(resetHash(code))){continue}
  }else{
   if u.ID!=id{continue}
   if len(code)!=6 || u.VerificationAttempts>=6{return ErrVerificationInvalid}
   if !hmac.Equal([]byte(u.VerificationOTPHash),[]byte(otpDigest(s.authSecret,id,code))){
    u.VerificationAttempts++;if err:=s.persistLocked();err!=nil{return err};return ErrVerificationInvalid
   }
  }
  old:=*u;u.VerificationPending=false;u.VerificationDeadline=0;u.VerificationOTPHash="";u.VerificationLinkHash="";u.VerificationAttempts=0
  if err:=s.persistLocked();err!=nil{*u=old;return err}
  return nil
 }
 return ErrVerificationInvalid
}

func(s *Store) PurgeExpiredPending()error{
 s.mu.Lock();defer s.mu.Unlock()
 now:=time.Now().Unix();expired:=map[string]bool{};remaining:=make([]models.StoredUser,0,len(s.users))
 for _,u:=range s.users{if u.VerificationPending&&u.VerificationDeadline>0&&u.VerificationDeadline<=now{expired[u.ID]=true}else{remaining=append(remaining,u)}}
 if len(expired)==0{return nil}
 old:=s.users;revoked:=map[string]models.AuthSession{}
 for id,sess:=range s.sessions{if expired[sess.UserID]{revoked[id]=sess;delete(s.sessions,id)}}
 s.users=remaining
 if err:=s.persistLocked();err!=nil{s.users=old;for id,sess:=range revoked{s.sessions[id]=sess};return err}
 return nil
}
