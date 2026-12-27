package notify

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestOnlyPushServicesAreTaken(t *testing.T) {
	for _, host := range []string{"fcm.googleapis.com", "jmt17.google.com", "updates.push.services.mozilla.com", "wns2-by3p.notify.windows.com", "web.push.apple.com"} {
		if !isPushService(host) {
			t.Errorf("%s refused", host)
		}
	}
	for _, host := range []string{"", "push.example", "fcm.googleapis.com.evil.example", "evilgoogle.com", "google.com:8443", "127.0.0.1", "localhost", "169.254.169.254"} {
		if isPushService(host) {
			t.Errorf("%s taken", host)
		}
	}
}

func TestPushNeverFollowsARedirect(t *testing.T) {
	reached := false
	inside := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { reached = true }))
	defer inside.Close()
	service := httptest.NewServer(http.RedirectHandler(inside.URL, http.StatusTemporaryRedirect))
	defer service.Close()
	req, _ := http.NewRequestWithContext(context.Background(), http.MethodPost, service.URL, nil)
	res, err := pushClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = res.Body.Close() }()
	if reached || res.StatusCode != http.StatusTemporaryRedirect {
		t.Errorf("status %d, reached the other server: %v", res.StatusCode, reached)
	}
}
