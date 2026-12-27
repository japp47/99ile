package account

import "testing"

// The sign-in ticket travels in the return address, so an address a browser would read as another site must never pass.
func TestSafeNextStaysOnThisSite(t *testing.T) {
	for _, ok := range []string{"/settings", "/signin?then=%2Fpractice%2Frc%2Farts-1", "/you", "/", "/practice/library?q=a+b"} {
		if got := safeNext(ok); got != ok {
			t.Errorf("safeNext(%q) = %q, want it unchanged", ok, got)
		}
	}
	if got := safeNext("/you#sync"); got != "/you" {
		t.Errorf("the fragment stayed: %q", got)
	}
	for _, bad := range []string{
		"", "settings", "https://evil.example", "//evil.example", "///evil.example", "/\\evil.example", "\\\\evil.example",
		"/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "\t//evil.example", "/\x00/evil.example", "/ /evil.example", "/\x7f/evil.example",
		"javascript:alert(1)", "/%zz",
	} {
		if got := safeNext(bad); got != "/settings" {
			t.Errorf("safeNext(%q) = %q, want /settings", bad, got)
		}
	}
}
