package challenge

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// Set CHALLENGE_CHROME to a Chrome, Chromium or Edge binary when none is on PATH.
func chrome(t *testing.T) string {
	bin := os.Getenv("CHALLENGE_CHROME")
	for _, name := range []string{"google-chrome", "chromium", "chromium-browser"} {
		if bin != "" {
			break
		}
		bin, _ = exec.LookPath(name)
	}
	if bin == "" {
		t.Skip("no Chrome; set CHALLENGE_CHROME")
	}
	return bin
}

// Runs a renamed, minified build in a real browser and reads what it sends.
func TestBuildInChrome(t *testing.T) {
	bin := chrome(t)
	b, err := New([]byte("browser-test"))
	if err != nil {
		t.Fatal(err)
	}
	claims, _ := json.Marshal(map[string]any{"n": "nonce123", "d": 4})
	tok := base64.RawURLEncoding.EncodeToString(claims) + ".sig"
	page := `<!doctype html><html><head><meta name="ab-token" content="` + tok + `"><meta name="ab-diff" content="4"></head>` +
		`<body><div id="box"><p id="msg"></p></div><script>` + b.JS + `</script></body></html>`

	got := make(chan []byte, 1)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/.bebbanburg/verify" {
			body, _ := io.ReadAll(r.Body)
			got <- body
			w.Header().Set("Content-Type", "application/json")
			io.WriteString(w, `{"ok":false,"ref":"done"}`)
			return
		}
		w.Header().Set("Content-Type", "text/html")
		io.WriteString(w, page)
	}))
	defer srv.Close()

	// --dump-dom returns before the worker finishes, so keep Chrome open until the POST arrives.
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	cmd := exec.CommandContext(ctx, bin, "--headless", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0",
		"--user-data-dir="+filepath.Join(t.TempDir(), "profile"), srv.URL)
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer cmd.Wait()

	var body []byte
	select {
	case body = <-got:
	case <-time.After(30 * time.Second):
		t.Fatal("the script never posted a submission")
	}
	cancel()
	if !b.Accepts(body) {
		t.Fatalf("build does not accept its own submission: %s", body)
	}
	plain, err := b.Decode(body)
	if err != nil {
		t.Fatal(err)
	}
	var sub struct {
		T string `json:"t"`
		C string `json:"c"`
		S struct {
			UA   string   `json:"ua"`
			Eng  string   `json:"eng"`
			Tamp []string `json:"tamp"`
			W    *struct {
				HWC int    `json:"hwc"`
				UA  string `json:"ua"`
			} `json:"w"`
			Brands []struct {
				Brand string `json:"brand"`
			} `json:"brands"`
		} `json:"s"`
	}
	if err := json.Unmarshal(plain, &sub); err != nil {
		t.Fatal(err)
	}
	if sub.T != tok || sub.C == "" {
		t.Errorf("token or proof of work missing: %s", plain)
	}
	if sub.S.UA == "" || sub.S.Eng != "v8" || len(sub.S.Brands) == 0 {
		t.Errorf("main-thread signals missing: %s", plain)
	}
	if sub.S.W == nil || sub.S.W.UA != sub.S.UA || sub.S.W.HWC == 0 {
		t.Errorf("worker signals missing: %s", plain)
	}
	for _, l := range sub.S.Tamp {
		if !strings.HasPrefix(l, "webdriver:") {
			t.Errorf("an unpatched browser reported a lie: %s", l)
		}
	}
}
