package mailer

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/mail"
	"net/smtp"
	"net/url"
	"os"
	"strings"
	"time"
)

type ResetSender interface { SendPasswordReset(context.Context,string,string) error }
type VerificationSender interface { SendVerification(context.Context,string,string,string) error }

type SMTP struct { host,port,username,password,from string; base *url.URL }

// FromEnvironment deliberately does not deliver mail unless every transport
// setting is configured; never reveals reset tokens to the frontend.
func FromEnvironment() (ResetSender,error) {
	host:=strings.TrimSpace(os.Getenv("SMTP_HOST"))
	if host=="" { return nil,nil }
	port:=strings.TrimSpace(os.Getenv("SMTP_PORT"));if port==""{port="587"}
	from:=strings.TrimSpace(os.Getenv("SMTP_FROM"))
	address,err:=mail.ParseAddress(from);if err!=nil{return nil,errors.New("SMTP_FROM is invalid")}
	raw:=strings.TrimSpace(os.Getenv("PUBLIC_APP_URL"))
	base,err:=url.Parse(raw)
	if err!=nil || base.Host=="" || base.User!=nil || (base.Scheme!="https" && !(base.Scheme=="http" && (base.Hostname()=="localhost" || base.Hostname()=="127.0.0.1"))){return nil,errors.New("PUBLIC_APP_URL must be an HTTPS application origin")}
	return &SMTP{host:host,port:port,username:os.Getenv("SMTP_USERNAME"),password:os.Getenv("SMTP_PASSWORD"),from:address.Address,base:base},nil
}

func(s *SMTP)SendPasswordReset(ctx context.Context,email,token string)error {
 link:=*s.base;link.Path="/reset-password";link.RawPath="";link.Fragment="";q:=url.Values{};q.Set("token",token);link.RawQuery=q.Encode()
 return s.send(ctx,email,"Reset your Define.ai password",fmt.Sprintf("A password reset was requested for your Define.ai account.\r\n\r\n%s\r\n\r\nThis single-use link expires in 30 minutes. If you did not request it, ignore this message.",link.String()))
}
func(s *SMTP)SendVerification(ctx context.Context,email,code,token string)error {
 link:=*s.base;link.Path="/verify-email-link";link.RawPath="";link.Fragment="";q:=url.Values{};q.Set("token",token);link.RawQuery=q.Encode()
 return s.send(ctx,email,"Verify your Define.ai email",fmt.Sprintf("Your verification code is %s.\r\n\r\nOr verify using this link: %s\r\n\r\nComplete verification within two hours of registration.",code,link.String()))
}
func(s *SMTP)send(ctx context.Context,email,subject,body string)error {
	to,err:=mail.ParseAddress(email)
	if err!=nil || strings.ContainsAny(email,"\r\n"){return errors.New("invalid recipient")}
	addr:=net.JoinHostPort(s.host,s.port)
	dialer:=net.Dialer{Timeout:8*time.Second}
	conn,err:=dialer.DialContext(ctx,"tcp",addr);if err!=nil{return err}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(12*time.Second))
	tlsCfg:=&tls.Config{ServerName:s.host,MinVersion:tls.VersionTLS12}
	if s.port=="465"{
		secured:=tls.Client(conn,tlsCfg);if err=secured.HandshakeContext(ctx);err!=nil{return err};conn=secured
	}
	client,err:=smtp.NewClient(conn,s.host);if err!=nil{return err}
	defer client.Close()
	if s.port!="465"{
		if ok,_:=client.Extension("STARTTLS");!ok{return errors.New("SMTP does not support required TLS")}
		if err=client.StartTLS(tlsCfg);err!=nil{return err}
	}
	if s.username!=""{if err=client.Auth(smtp.PlainAuth("",s.username,s.password,s.host));err!=nil{return err}}
	if err=client.Mail(s.from);err!=nil{return err}
	if err=client.Rcpt(to.Address);err!=nil{return err}
	w,err:=client.Data();if err!=nil{return err}
	msg:=fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s\r\n",s.from,to.Address,subject,body)
 if _,err=w.Write([]byte(msg));err!=nil{_ = w.Close();return err}
	if err=w.Close();err!=nil{return err}
	return client.Quit()
}
