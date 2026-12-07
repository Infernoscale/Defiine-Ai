package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"defineai-backend/internal/httpapi"
	"defineai-backend/internal/store"
)

func main() {
	addr := strings.TrimSpace(os.Getenv("ADDR"))
	if addr == "" {
		port := strings.TrimSpace(os.Getenv("PORT"))
		if port == "" {
			port = "8080"
		}
		addr = "127.0.0.1:" + port
	}

	dataFile := strings.TrimSpace(os.Getenv("DATA_FILE"))
	if dataFile == "" {
		dataFile = "data/store.json"
	}

	authSecret := os.Getenv("AUTH_SECRET")
	strictAuth := strings.EqualFold(strings.TrimSpace(os.Getenv("STRICT_AUTH")), "true")
	corsOrigin := strings.TrimSpace(os.Getenv("CORS_ORIGIN"))

	dynamoCfg := store.LoadDynamoConfig()
	st, err := store.NewWithDynamo(dataFile, authSecret, dynamoCfg)
	if err != nil {
		log.Fatalf("failed to initialize store (%s): %v", dataFile, err)
	}

	googleOAuth := httpapi.LoadGoogleOAuthConfig()
	githubOAuth := httpapi.LoadGitHubOAuthConfig()

	srv := httpapi.NewServer(st, httpapi.Config{
		StrictAuth:       strictAuth,
		CORSOrigin:       corsOrigin,
		GoogleOAuth:      googleOAuth,
		GitHubOAuth:      githubOAuth,
		OAuthStateSecret: authSecret,
	})

	httpServer := &http.Server{
		Addr:              addr,
		Handler:           srv.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		log.Printf("Define.ai Go backend listening on http://%s (dataFile=%s, dynamoDB=%v, table=%s, strictAuth=%v, googleOAuth=%v, githubOAuth=%v)", addr, dataFile, st.DynamoEnabled(), dynamoCfg.TableName, strictAuth, googleOAuth.Enabled(), githubOAuth.Enabled())
		if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("http server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := httpServer.Shutdown(ctx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
	log.Println("Define.ai Go backend stopped cleanly.")
}
