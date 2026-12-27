package main

import (
	"os"
	"regexp"
	"strings"
	"testing"
)

// Limits written down on both sides, with nothing else to keep them equal. When they drift a student meets it: the site
// calls something ready and the server refuses it (an article of 18 short paragraphs, Dec 2026). Each pattern's first
// group is the value.
func TestLimitsMatchTheBrowser(t *testing.T) {
	const web, srv = "../../../src/", "../../internal/"
	number := func(s string) string { return strings.ReplaceAll(s, "_", "") }
	find := func(t *testing.T, file, pattern string) string {
		t.Helper()
		src, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		m := regexp.MustCompile(pattern).FindSubmatch(src)
		if m == nil {
			t.Fatalf("%s not found in %s", pattern, file)
		}
		return number(string(m[1]))
	}
	for name, v := range map[string][4]string{
		"fewest words in an article":   {web + "practice/articleText.ts", `MIN_WORDS = ([\d_]+)`, srv + "ai/article.go", `articleMinWords = ([\d_]+)`},
		"most words in an article":     {web + "practice/articleText.ts", `MAX_WORDS = ([\d_]+)`, srv + "ai/article.go", `articleMaxWords = ([\d_]+)`},
		"paragraphs in an article":     {web + "practice/articleText.ts", `MAX_PARAS = ([\d_]+)`, srv + "ai/article.go", `articleMaxParas = ([\d_]+)`},
		"words in a summary":           {web + "practice/types.ts", `SUMMARY_MAX_WORDS = ([\d_]+)`, srv + "ai/summary.go", `summaryMaxWords = ([\d_]+)`},
		"characters in a report":       {web + "components/ReportForm.tsx", `NOTE_MAX = ([\d_]+)`, srv + "feedback/feedback.go", `NoteMax = ([\d_]+)`},
		"names in a usage batch":       {web + "lib/usage.ts", `MAX_NAMES = ([\d_]+)`, srv + "usage/usage.go", `MaxNames\s+= ([\d_]+)`},
		"sets in a usage batch":        {web + "lib/usage.ts", `MAX_SETS = ([\d_]+)`, srv + "usage/usage.go", `MaxSets\s+= ([\d_]+)`},
		"days a usage batch may wait":  {web + "lib/usage.ts", `KEEP_DAYS = ([\d_]+)`, srv + "usage/usage.go", `KeepDays\s+= ([\d_]+)`},
		"the alphabet of codes":        {web + "lib/sync/codes.ts", `ALPHABET = "(\w+)"`, srv + "codes/codes.go", `alphabet = "(\w+)"`},
		"characters in a link code":    {web + "lib/sync/codes.ts", `LINK_LEN = (\d+)`, srv + "codes/codes.go", `LinkLen\s+= (\d+)`},
		"characters in a recovery one": {web + "lib/sync/codes.ts", `RECOVERY_LEN = (\d+)`, srv + "codes/codes.go", `RecoveryLen = (\d+)`},
		"bytes in a request":           {"../../../functions/api/[[path]].ts", `MAX_BODY = ([\d_]+)`, "main.go", `maxBody = ([\d_]+)`},
		"records in a push":            {web + "lib/sync/client.ts", `PUSH_ROWS = ([\d_]+)`, srv + "syncapi/syncapi.go", `MaxChanges = ([\d_]+)`},
	} {
		t.Run(name, func(t *testing.T) {
			if site, server := find(t, v[0], v[1]), find(t, v[2], v[3]); site != server {
				t.Errorf("the site has %s (%s), the server %s (%s)", site, v[0], server, v[2])
			}
		})
	}
}
