// Package dbtest is for the integration tests that share one database. Only tests import it.
package dbtest

import (
	"context"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
)

// ReminderQueue names the lock for tests that plan or send reminders. A plan takes in every student there is, and a
// drain sends whatever is waiting, so two such tests at once count, send and switch off each other's students.
const ReminderQueue = "reminder queue"

// Alone waits until no other test holds the lock of this name, then holds it until the test ends. `go test ./...` runs
// packages at the same time against one database, so the lock is kept in the database (url), where they all see it.
// Call it first, before the test makes or clears anything, and once in a test: a second call would wait for the first.
func Alone(t testing.TB, url, name string) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()
	conn, err := pgx.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = conn.Close(context.Background()) }) // the lock goes with its connection
	if _, err := conn.Exec(ctx, `select pg_advisory_lock(hashtextextended($1, 0))`, name); err != nil {
		t.Fatalf("waiting for the %s: %v", name, err)
	}
}
