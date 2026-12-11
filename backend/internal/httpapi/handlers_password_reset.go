package httpapi

import (
	"context"
	"errors"
	"log"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"defineai-backend/internal/store"
)

type resetLimiter struct{ mu sync.Mutex; last map[string][]time.Time }
func (l *resetLimiter) allow(ip string)bool {
	l.mu.Lock();defer l.mu.Unlock()
	now:=time.Now()
	if l.last==nil{l.last=map[string][]time.Time{}}
	for key,times:=range l.last{
		j:=0;for _,v:=range times{if now.Sub(v)<10*time.Minute{times[j]=v;j++}}
		if j==0{delete(l.last,key)}else{l.last[key]=times[:j]}
	}
	if len(l.last)>=10000 && len(l.last[ip])==0{return false}
	if len(l.last[ip])>=10{return false}
	l.last[ip]=append(l.last[ip],now);return true
}

func(s *Server)handlePasswordResetRequest(w http.ResponseWriter,r *http.Request) {
	w.Header().Set("Cache-Control","no-store")
	if s.resetMailer==nil{writeError(w,http.StatusServiceUnavailable,"reset_email_unavailable","Password-reset email delivery is not configured.");return}
	var req struct{ Email string `json:"email"` }
	if err:=decodeJSON(r,&req);err!=nil || !isValidEmail(req.Email) || len(req.Email)>254 || strings.ContainsAny(req.Email,"\r\n"){
		writeError(w,http.StatusBadRequest,"invalid_email","Enter a valid email address.");return
	}
	ip,_,err:=net.SplitHostPort(r.RemoteAddr);if err!=nil{ip=r.RemoteAddr}
	if !s.resetRequests.allow(ip){writeError(w,http.StatusTooManyRequests,"rate_limited","Please wait before requesting another reset.");return}
	email:=strings.TrimSpace(req.Email)
	token,err:=s.store.IssuePasswordReset(email)
	if err!=nil{log.Print("password reset could not be recorded")}
	if token!="" && err==nil{
		ctx,cancel:=context.WithTimeout(r.Context(),13*time.Second)
		if s.resetMailer.SendPasswordReset(ctx,email,token)!=nil {log.Print("password reset email delivery failed")}
		cancel()
	}
	// Identical response regardless of whether the account exists or uses OAuth.
	writeJSON(w,http.StatusAccepted,map[string]any{"ok":true,"message":"If the account supports password sign-in, a reset link will be sent."})
}

func(s *Server)handlePasswordResetConfirm(w http.ResponseWriter,r *http.Request) {
	w.Header().Set("Cache-Control","no-store")
	var req struct{Token string `json:"token"`; Password string `json:"password"`}
	if err:=decodeJSON(r,&req);err!=nil || len(req.Password)<8 || len(req.Password)>128{
		writeError(w,http.StatusBadRequest,"invalid_password","Use a password of 8–128 characters.");return
	}
	err:=s.store.ConsumePasswordReset(req.Token,req.Password)
	if errors.Is(err,store.ErrInvalidReset){writeError(w,http.StatusBadRequest,"invalid_reset","This reset link is invalid or expired.");return}
	if err!=nil {writeError(w,http.StatusInternalServerError,"reset_failed","Unable to reset the password.");return}
	writeJSON(w,http.StatusOK,map[string]any{"ok":true})
}
