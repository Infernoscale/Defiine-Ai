package store

import (
	"bytes"
	"context"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb/types"
)

const (
	defaultDynamoTable          = "defineai_companies"
	defaultDynamoUsersTable     = "defineai_users"
	defaultDynamoCompaniesTable = "defineai_companies"
	defaultDynamoRegion         = "ap-south-1"
)

// DynamoConfig configures optional AWS DynamoDB persistence for Store.
type DynamoConfig struct {
	TableName          string
	UsersTableName     string
	CompaniesTableName string
	Region             string
	AccessKeyID        string
	SecretAccessKey    string
	SessionToken       string
}

// Enabled reports whether DynamoDB persistence is configured.
func (c DynamoConfig) Enabled() bool {
	return (strings.TrimSpace(c.TableName) != "" || (strings.TrimSpace(c.UsersTableName) != "" && strings.TrimSpace(c.CompaniesTableName) != "")) &&
		strings.TrimSpace(c.Region) != "" &&
		strings.TrimSpace(c.AccessKeyID) != "" &&
		strings.TrimSpace(c.SecretAccessKey) != ""
}

// LoadDynamoConfig loads DynamoDB settings from env vars or an auto-discovered
// AWS credentials CSV in ../env or env.
func LoadDynamoConfig() DynamoConfig {
	disabled := strings.TrimSpace(os.Getenv("DISABLE_DYNAMODB"))
	if disabled == "1" || strings.EqualFold(disabled, "true") {
		return DynamoConfig{}
	}

	usersTable := strings.TrimSpace(os.Getenv("DYNAMODB_USERS_TABLE"))
	if usersTable == "" {
		usersTable = defaultDynamoUsersTable
	}
	companiesTable := strings.TrimSpace(os.Getenv("DYNAMODB_COMPANIES_TABLE"))
	if companiesTable == "" {
		companiesTable = strings.TrimSpace(os.Getenv("DYNAMODB_TABLE"))
	}
	if companiesTable == "" {
		companiesTable = defaultDynamoCompaniesTable
	}
	table := strings.TrimSpace(os.Getenv("DYNAMODB_TABLE"))
	if table == "" {
		table = companiesTable
	}
	region := strings.TrimSpace(os.Getenv("AWS_REGION"))
	if region == "" {
		region = strings.TrimSpace(os.Getenv("AWS_DEFAULT_REGION"))
	}
	if region == "" {
		region = defaultDynamoRegion
	}

	keyID := strings.TrimSpace(os.Getenv("AWS_ACCESS_KEY_ID"))
	secret := strings.TrimSpace(os.Getenv("AWS_SECRET_ACCESS_KEY"))
	if keyID != "" && secret != "" {
		return DynamoConfig{
			TableName:          table,
			UsersTableName:     usersTable,
			CompaniesTableName: companiesTable,
			Region:             region,
			AccessKeyID:        keyID,
			SecretAccessKey:    secret,
			SessionToken:       strings.TrimSpace(os.Getenv("AWS_SESSION_TOKEN")),
		}
	}

	candidates := []string{}
	if explicit := strings.TrimSpace(os.Getenv("AWS_CREDENTIALS_CSV")); explicit != "" {
		candidates = append(candidates, explicit)
	}
	for _, pattern := range []string{
		filepath.Join("..", "env", "AWS*.csv"),
		filepath.Join("env", "AWS*.csv"),
	} {
		if matches, err := filepath.Glob(pattern); err == nil {
			candidates = append(candidates, matches...)
		}
	}

	for _, path := range candidates {
		f, err := os.Open(path)
		if err != nil {
			continue
		}
		rows, err := csv.NewReader(f).ReadAll()
		_ = f.Close()
		if err != nil || len(rows) < 2 {
			continue
		}
		header := rows[0]
		data := rows[1]
		var csvKey, csvSecret string
		for i, col := range header {
			if i >= len(data) {
				break
			}
			cleanCol := strings.ToLower(strings.TrimSpace(strings.TrimPrefix(col, "\ufeff")))
			switch cleanCol {
			case "access key id":
				csvKey = strings.TrimSpace(data[i])
			case "secret access key":
				csvSecret = strings.TrimSpace(data[i])
			}
		}
		if csvKey != "" && csvSecret != "" {
			return DynamoConfig{
				TableName:          table,
				UsersTableName:     usersTable,
				CompaniesTableName: companiesTable,
				Region:             region,
				AccessKeyID:        csvKey,
				SecretAccessKey:    csvSecret,
			}
		}
	}

	return DynamoConfig{}
}

func loadCustomCABundlePEM() []byte {
	for _, envName := range []string{"SSL_CERT_FILE", "CURL_CA_BUNDLE", "AWS_CA_BUNDLE"} {
		if certPath := strings.TrimSpace(os.Getenv(envName)); certPath != "" {
			if pemData, readErr := os.ReadFile(certPath); readErr == nil && len(pemData) > 0 {
				return pemData
			}
		}
	}
	return nil
}

// DynamoBackend persists Store snapshots and per-role user/company records in AWS DynamoDB.
type DynamoBackend struct {
	client         *dynamodb.Client
	tableName      string
	usersTable     string
	companiesTable string
	region         string
}

// LoadAWSConfig shares the existing AWS credentials, region and custom CA
// configuration with both DynamoDB and private S3 storage.
func LoadAWSConfig(ctx context.Context, cfg DynamoConfig) (aws.Config, error) {
	if !cfg.Enabled() {
		return aws.Config{}, errors.New("AWS configuration is incomplete")
	}
	opts := []func(*config.LoadOptions) error{
		config.WithRegion(cfg.Region),
		config.WithCredentialsProvider(
			credentials.NewStaticCredentialsProvider(cfg.AccessKeyID, cfg.SecretAccessKey, cfg.SessionToken),
		),
	}
	if pemData := loadCustomCABundlePEM(); len(pemData) > 0 {
		opts = append(opts, config.WithCustomCABundle(bytes.NewReader(pemData)))
	}
	return config.LoadDefaultConfig(ctx, opts...)
}

// NewDynamoBackend constructs a DynamoDB persistence backend from cfg.
func NewDynamoBackend(ctx context.Context, cfg DynamoConfig) (*DynamoBackend, error) {
	awsCfg, err := LoadAWSConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("load aws config: %w", err)
	}
	usersTbl := cfg.UsersTableName
	if usersTbl == "" {
		usersTbl = cfg.TableName
	}
	companiesTbl := cfg.CompaniesTableName
	if companiesTbl == "" {
		companiesTbl = cfg.TableName
	}
	snapshotTable := strings.TrimSpace(cfg.TableName)
	if snapshotTable == "" {
		snapshotTable = companiesTbl
	}
	return &DynamoBackend{
		client:         dynamodb.NewFromConfig(awsCfg),
		tableName:      snapshotTable,
		usersTable:     usersTbl,
		companiesTable: companiesTbl,
		region:         cfg.Region,
	}, nil
}

// LoadSnapshot reads the persisted snapshot from DynamoDB, returning ErrNotFound if absent.
func (d *DynamoBackend) LoadSnapshot(ctx context.Context) (snapshot, error) {
	out, err := d.client.GetItem(ctx, &dynamodb.GetItemInput{
		TableName: aws.String(d.tableName),
		Key: map[string]types.AttributeValue{
			"pk": &types.AttributeValueMemberS{Value: "SNAPSHOT"},
			"sk": &types.AttributeValueMemberS{Value: "v1"},
		},
		ConsistentRead: aws.Bool(true),
	})
	if err != nil {
		return snapshot{}, err
	}
	if len(out.Item) == 0 {
		return snapshot{}, ErrNotFound
	}
	rawAttr, ok := out.Item["payload"].(*types.AttributeValueMemberS)
	if !ok || strings.TrimSpace(rawAttr.Value) == "" {
		return snapshot{}, ErrNotFound
	}
	var snap snapshot
	if err := json.Unmarshal([]byte(rawAttr.Value), &snap); err != nil {
		return snapshot{}, err
	}
	return snap, nil
}

// SaveSnapshot writes the Store snapshot atomically to DynamoDB.
func (d *DynamoBackend) SaveSnapshot(ctx context.Context, snap snapshot) error {
	payload, err := json.Marshal(snap)
	if err != nil {
		return err
	}
	_, err = d.client.PutItem(ctx, &dynamodb.PutItemInput{
		TableName: aws.String(d.tableName),
		Item: map[string]types.AttributeValue{
			"pk":        &types.AttributeValueMemberS{Value: "SNAPSHOT"},
			"sk":        &types.AttributeValueMemberS{Value: "v1"},
			"payload":   &types.AttributeValueMemberS{Value: string(payload)},
			"updatedAt": &types.AttributeValueMemberS{Value: time.Now().UTC().Format(time.RFC3339)},
			"users":     &types.AttributeValueMemberN{Value: fmt.Sprintf("%d", len(snap.Users))},
			"templates": &types.AttributeValueMemberN{Value: fmt.Sprintf("%d", len(snap.Templates))},
		},
	})
	if err != nil {
		return err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	batches := map[string][]types.WriteRequest{}
	for _, u := range snap.Users {
		provider := strings.TrimSpace(u.AuthProvider)
		if provider == "" {
			provider = "define"
		}
		tbl := d.usersTable
		pkVal := "USER#" + u.ID
		if u.Role == "recruiter" {
			tbl = d.companiesTable
			pkVal = "COMPANY#" + u.ID
		}
		item := map[string]types.AttributeValue{
			"pk":                  &types.AttributeValueMemberS{Value: pkVal},
			"sk":                  &types.AttributeValueMemberS{Value: "ACCOUNT"},
			"id":                  &types.AttributeValueMemberS{Value: u.ID},
			"name":                &types.AttributeValueMemberS{Value: u.Name},
			"email":               &types.AttributeValueMemberS{Value: strings.ToLower(strings.TrimSpace(u.Email))},
			"role":                &types.AttributeValueMemberS{Value: u.Role},
			"authProvider":        &types.AttributeValueMemberS{Value: provider},
			"verificationPending": &types.AttributeValueMemberBOOL{Value: u.VerificationPending},
			"createdAt":           &types.AttributeValueMemberS{Value: u.CreatedAt},
			"updatedAt":           &types.AttributeValueMemberS{Value: now},
		}
		if strings.TrimSpace(u.Company) != "" {
			item["companyName"] = &types.AttributeValueMemberS{Value: u.Company}
		}
		batches[tbl] = append(batches[tbl], types.WriteRequest{
			PutRequest: &types.PutRequest{Item: item},
		})
	}
	for tbl, reqs := range batches {
		for start := 0; start < len(reqs); start += 25 {
			end := start + 25
			if end > len(reqs) {
				end = len(reqs)
			}
			pending := map[string][]types.WriteRequest{tbl: reqs[start:end]}
			for attempt := 0; len(pending[tbl]) > 0; attempt++ {
				if attempt == 6 {
					return fmt.Errorf("DynamoDB still has %d unprocessed account writes", len(pending[tbl]))
				}
				if attempt > 0 {
					select {
					case <-ctx.Done():
						return ctx.Err()
					case <-time.After(25 * time.Millisecond << (attempt - 1)):
					}
				}
				out, batchErr := d.client.BatchWriteItem(ctx, &dynamodb.BatchWriteItemInput{RequestItems: pending})
				if batchErr != nil {
					return batchErr
				}
				pending = out.UnprocessedItems
			}
		}
	}
	return nil
}
